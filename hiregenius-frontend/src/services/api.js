import axios from 'axios';
import store from '../store/store';
import { logout } from '../features/auth/authSlice';

/**
 * Configured Axios instance.
 * Base URL comes from env var — never hardcoded.
 * Interceptor attaches "Authorization: Bearer <token>" to every request.
 * 401 responses auto-logout the user.
 */
const rawBaseURL = import.meta.env.VITE_API_BASE_URL || '/api';
const authBaseURL = rawBaseURL.endsWith('/api')
  ? rawBaseURL
  : `${rawBaseURL.replace(/\/+$/, '')}/api`;

const rawCoreURL = import.meta.env.VITE_CORE_API_URL || '/api';
const coreBaseURL = rawCoreURL.endsWith('/api')
  ? rawCoreURL
  : `${rawCoreURL.replace(/\/+$/, '')}/api`;

const api = axios.create({
  baseURL: authBaseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 120000, // 120s timeout to accommodate Render free-tier cold starts (~50s)
});

// Request interceptor — attach JWT, route Core API endpoints, and ensure 120s timeout for cold starts
api.interceptors.request.use(
  (config) => {
    // Ensure timeout is at least 120000ms for Render free tier spin-up
    if (!config.timeout || config.timeout < 120000) {
      config.timeout = 120000;
    }
    // Route jobs, candidates, applications, interviews, notifications, analytics, and ats endpoints to Core API
    const isCoreRequest = config.url && (
      config.url.startsWith('/ats') || config.url.startsWith('ats') ||
      config.url.startsWith('/profiles') || config.url.startsWith('profiles') ||
      config.url.startsWith('/jobs') || config.url.startsWith('jobs') ||
      config.url.startsWith('/candidates') || config.url.startsWith('candidates') ||
      config.url.startsWith('/applications') || config.url.startsWith('applications') ||
      config.url.startsWith('/interviews') || config.url.startsWith('interviews') ||
      config.url.startsWith('/ai-interviews') || config.url.startsWith('ai-interviews') ||
      config.url.startsWith('/notifications') || config.url.startsWith('notifications') ||
      config.url.startsWith('/recruiters') || config.url.startsWith('recruiters') ||
      config.url.startsWith('/analytics') || config.url.startsWith('analytics') ||
      config.url.startsWith('/admin/settings') || config.url.startsWith('admin/settings') ||
      config.url.startsWith('/admin/health') || config.url.startsWith('admin/health') ||
      config.url.startsWith('/admin/step-up') || config.url.startsWith('admin/step-up') ||
      config.url.startsWith('/admin/ai-config') || config.url.startsWith('admin/ai-config') ||
      ((['get', 'delete'].includes(config.method?.toLowerCase())) && /^\/?admin\/users\/\d+/.test(config.url))
    );
    if (isCoreRequest) {
      config.baseURL = coreBaseURL;
    } else {
      config.baseURL = authBaseURL;
    }

    // Ensure all auth-related requests have at least 120000ms timeout
    const isAuthRequest = config.url && (
      config.url.includes('/auth/login') ||
      config.url.includes('/auth/register') ||
      config.url.includes('/auth/google-login') ||
      config.url.includes('/auth/forgot-password') ||
      config.url.includes('/auth/reset-password') ||
      config.url.includes('/auth/verify-email') ||
      config.url.includes('/auth/verify-email-otp') ||
      config.url.includes('/auth/resend-otp') ||
      config.url.includes('/auth/resend-verification')
    );
    if (isAuthRequest && (!config.timeout || config.timeout < 120000)) {
      config.timeout = 120000;
    }

    const state = store.getState();
    const token = state.auth.token;
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor — handle 401 globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const reqUrl = error.config?.url || '';
      const isNonSession401 =
        reqUrl.includes('/auth/login') ||
        reqUrl.includes('/admin/step-up') ||
        reqUrl.includes('/admin/ai-config');

      if (!isNonSession401) {
        store.dispatch(logout());
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  },
);

export default api;
