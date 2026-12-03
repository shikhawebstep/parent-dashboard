import { BASE_URL, getParentAuth } from './venueService';

const cleanBaseUrl = () => String(BASE_URL || '').replace(/\/+$/, '');

async function parseJsonSafe(response) {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

export function getStoredParentToken() {
  if (typeof window === 'undefined') return '';
  const raw =
    localStorage.getItem('parentToken') ||
    localStorage.getItem('parent_token') ||
    localStorage.getItem('token') ||
    getParentAuth()?.token ||
    '';
  if (!raw || raw === 'null' || raw === 'undefined') return '';
  return String(raw).replace(/^"|"$/g, '').trim();
}

export function clearParentAuthSession() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('parentToken');
  localStorage.removeItem('parent_token');
  localStorage.removeItem('token');
  localStorage.removeItem('parentData');
  localStorage.removeItem('parentPassword');
}

export async function fetchParentOffer(offerToken) {
  if (!offerToken) {
    return { httpStatus: 404, ok: false, message: 'Offer link is invalid.', data: null };
  }

  const endpoint = `${cleanBaseUrl()}/api/parent/offers/${encodeURIComponent(offerToken)}`;
  const token = getStoredParentToken();
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response = await fetch(endpoint, {
    method: 'GET',
    headers,
  });

  // If stored parent token was expired/rejected (401), clear stale session and reload anonymous offer preview
  if (response.status === 401 && token) {
    clearParentAuthSession();
    response = await fetch(endpoint, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const json = await parseJsonSafe(response);
  return {
    httpStatus: response.status,
    ok: response.ok && json?.status !== false,
    status: json?.status,
    message: json?.message || json?.error || '',
    data: json?.data || (response.ok ? json : null),
  };
}

export async function loginParentAccount({ email, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPassword = String(password || '');
  if (!cleanEmail || !cleanPassword) {
    throw new Error('Please enter both your email address and password.');
  }

  const response = await fetch(`${cleanBaseUrl()}/api/parent/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: cleanEmail, password: cleanPassword }),
  });

  const result = await parseJsonSafe(response);
  if (!response.ok || result?.status === false) {
    throw new Error(result?.message || result?.error || 'Invalid email or password.');
  }

  const token = result?.data?.token || result?.token || result?.data?.accessToken;
  if (!token) {
    if (result?.data?.requires2FA || result?.requires2FA) {
      return result;
    }
    throw new Error('Login succeeded but session token was missing.');
  }

  if (typeof window !== 'undefined') {
    localStorage.setItem('parentToken', token);
    localStorage.setItem('parent_token', token);
    localStorage.setItem('token', token);
    localStorage.setItem(
      'parentData',
      JSON.stringify(result?.data?.admin || result?.admin || result?.data?.user || {})
    );
  }

  return result;
}

export async function resetParentPasswordWithToken({ token, newPassword }) {
  if (!token) {
    throw new Error('Password reset token is missing.');
  }
  if (!newPassword || String(newPassword).length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  const response = await fetch(`${cleanBaseUrl()}/api/parent/auth/password/reset`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token: String(token).trim(),
      newPassword: String(newPassword),
      confirmPassword: String(newPassword),
    }),
  });

  const result = await parseJsonSafe(response);
  if (!response.ok || result?.status === false) {
    throw new Error(result?.message || result?.error || 'Could not set password.');
  }
  return result;
}

export async function bookParentOffer(offerToken, payload) {
  const token = getStoredParentToken();
  if (!token) {
    throw new Error('Please log in to your Samba Connect account before completing payment.');
  }

  const response = await fetch(
    `${cleanBaseUrl()}/api/parent/offers/${encodeURIComponent(offerToken)}/book`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    }
  );

  const json = await parseJsonSafe(response);
  if (!response.ok || json?.status === false) {
    const err = new Error(
      json?.message || json?.error || `Booking payment failed (HTTP ${response.status}).`
    );
    err.httpStatus = response.status;
    err.paymentStatus = json?.paymentStatus || json?.data?.paymentStatus || null;
    err.payload = json;
    throw err;
  }

  return json;
}
