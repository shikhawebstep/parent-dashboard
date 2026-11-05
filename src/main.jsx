import { createRoot } from 'react-dom/client'
import './index.css'
import './App.css'
import App from './App.jsx'
import { setupAuthInterceptors } from '../utils/authInterceptor'

// Initialize global token expiration interceptors (Axios + Fetch)
setupAuthInterceptors()

createRoot(document.getElementById('root')).render(
    <App />
)
