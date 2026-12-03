import axios from 'axios';
import Swal from 'sweetalert2';

let isRedirecting = false;

/**
 * Checks whether a title or error message indicates an expired/invalid token
 */
export const isTokenExpiredMessage = (msg, extra = '') => {
  const text = `${msg || ''} ${extra || ''}`.toLowerCase();
  if (!text.trim()) return false;

  return (
    text.includes('token is expired') ||
    text.includes('token expired') ||
    text.includes('token has expired') ||
    text.includes('jwt expired') ||
    text.includes('token is invalid') ||
    text.includes('invalid token') ||
    text.includes('jwt malformed') ||
    text.includes('session expired') ||
    (text.includes('token') && text.includes('expire')) ||
    (text.includes('unauthorized') && !text.includes('permission'))
  );
};

const isNonRedirectingOfferApi = (rawUrl = '') => {
  const url = String(rawUrl || '').toLowerCase();
  if (!url) return false;
  if (url.includes('/waiting-list/my-offers')) return true;
  if (url.includes('/waiting-list/offer-by-token')) return true;
  return false;
};

const getRequestMeta = (args) => {
  const first = args?.[0];
  const init = args?.[1];
  const url = typeof first === 'string' ? first : first?.url || '';
  const method = init?.method || (typeof first === 'object' ? first?.method : '') || 'GET';
  return { url, method };
};

/**
 * Handles clearing tokens and redirecting cleanly to /auth/login
 */
export const handleTokenExpiredRedirect = () => {
  if (isRedirecting) return;
  if (window.location.pathname.startsWith('/auth/login')) return;
  if (window.location.pathname.startsWith('/waiting-list-offer')) {
    try {
      localStorage.removeItem('parentToken');
      localStorage.removeItem('token');
      localStorage.removeItem('parent_token');
      localStorage.removeItem('parentData');
    } catch (_) {}
    window.dispatchEvent(new CustomEvent('parent-auth-cleared'));
    return;
  }
  try {
    if (new URLSearchParams(window.location.search).get('code')) return;
  } catch (_) {}

  isRedirecting = true;

  // Clear all parent authentication tokens from storage
  try {
    localStorage.removeItem('parentToken');
    localStorage.removeItem('token');
    localStorage.removeItem('parent_token');
    localStorage.removeItem('parentData');
  } catch (_) {}

  const currentPath = window.location.pathname + window.location.search;
  const redirectTarget = `/auth/login?redirect=${encodeURIComponent(currentPath)}`;

  // Show user friendly expiration notice
  Swal.fire({
    icon: 'warning',
    title: 'Session Expired',
    text: 'Your token has expired. Redirecting to login...',
    timer: 2000,
    timerProgressBar: true,
    showConfirmButton: true,
    confirmButtonText: 'Log In Now',
    customClass: {
      popup: 'swal-popup-custom',
      confirmButton: 'swal-confirm-btn',
    },
    buttonsStyling: false,
  }).then(() => {
    window.location.replace(redirectTarget);
  });

  // Fallback timer if user doesn't interact with the modal
  setTimeout(() => {
    window.location.replace(redirectTarget);
  }, 2200);
};

/**
 * Global interceptors for both Axios and Fetch
 */
export const setupAuthInterceptors = () => {
  // 1. Axios response interceptor
  try {
    axios.interceptors.response.use(
      (response) => {
        const reqUrl = response?.config?.url || '';
        const reqMethod = response?.config?.method || 'GET';
        if (isNonRedirectingOfferApi(reqUrl, reqMethod)) {
          return response;
        }
        const body = response?.data;
        if (body && isTokenExpiredMessage(body?.message || body?.error, '')) {
          handleTokenExpiredRedirect();
        }
        return response;
      },
      (error) => {
        const reqUrl = error?.config?.url || '';
        const reqMethod = error?.config?.method || 'GET';
        if (isNonRedirectingOfferApi(reqUrl, reqMethod)) {
          return Promise.reject(error);
        }
        const status = error?.response?.status;
        const msg =
          error?.response?.data?.message ||
          error?.response?.data?.error ||
          error?.message ||
          '';

        if (status === 401 || isTokenExpiredMessage(msg, '')) {
          handleTokenExpiredRedirect();
        }
        return Promise.reject(error);
      }
    );
  } catch (err) {
    console.warn('Axios interceptor setup warning:', err);
  }

  // 2. Global window.fetch interceptor
  try {
    if (typeof window !== 'undefined' && window.fetch && !window.__fetch_auth_intercepted__) {
      window.__fetch_auth_intercepted__ = true;
      const originalFetch = window.fetch;

      window.fetch = async (...args) => {
        const { url, method } = getRequestMeta(args);
        const response = await originalFetch(...args);

        if (isNonRedirectingOfferApi(url, method)) {
          return response;
        }

        if (response.status === 401) {
          handleTokenExpiredRedirect();
        } else {
          // Inspect JSON response for token expiration message
          try {
            const clone = response.clone();
            const contentType = clone.headers.get('content-type') || '';
            if (contentType.includes('application/json')) {
              clone
                .json()
                .then((data) => {
                  if (data && isTokenExpiredMessage(data?.message || data?.error, '')) {
                    handleTokenExpiredRedirect();
                  }
                })
                .catch(() => {});
            }
          } catch (_) {}
        }

        return response;
      };
    }
  } catch (err) {
    console.warn('Fetch interceptor setup warning:', err);
  }
};
