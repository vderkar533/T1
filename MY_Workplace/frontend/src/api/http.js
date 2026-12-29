import axios from 'axios';

let pendingRequests = 0;
let overlayElement = null;
let showTimer = null;

function createOverlay() {
  if (typeof document === 'undefined' || !document.body || overlayElement) return;
  overlayElement = document.createElement('div');
  overlayElement.id = 'global-loading-overlay';
  overlayElement.innerHTML = `
    <div style="
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      background: rgba(15, 23, 42, 0.35);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      z-index: 999999;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    ">
      <div style="
        background: #ffffff;
        padding: 26px 42px;
        border-radius: 16px;
        box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 14px;
        border: 1px solid rgba(226, 232, 240, 0.8);
      ">
        <div style="
          width: 44px;
          height: 44px;
          border: 4px solid #f1f5f9;
          border-top: 4px solid #dc2626;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        "></div>
        <span style="
          color: #0f172a;
          font-weight: 700;
          font-size: 0.95rem;
          letter-spacing: 0.2px;
        ">Processing, please wait...</span>
      </div>
      <style>
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      </style>
    </div>
  `;
  document.body.appendChild(overlayElement);
}

function showLoader() {
  if (typeof document === 'undefined' || !document.body) return;
  pendingRequests++;
  if (pendingRequests === 1 && !overlayElement && !showTimer) {
    // Delay slightly so fast requests never cause a jarring screen flash.
    showTimer = window.setTimeout(() => {
      showTimer = null;
      if (pendingRequests > 0) createOverlay();
    }, 180);
  }
}

function hideLoader() {
  pendingRequests = Math.max(0, pendingRequests - 1);
  if (pendingRequests === 0) {
    if (showTimer) {
      window.clearTimeout(showTimer);
      showTimer = null;
    }
    if (overlayElement) {
      overlayElement.remove();
      overlayElement = null;
    }
  }
}

const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  timeout: 20000
});

http.interceptors.request.use((config) => {
  const token =
    localStorage.getItem('token') ||
    localStorage.getItem('accessToken') ||
    localStorage.getItem('hr_token');
  if (token && !config.headers.Authorization) config.headers.Authorization = `Bearer ${token}`;
  if (!config.skipLoader) {
    config._usesGlobalLoader = true;
    showLoader();
  }
  return config;
}, (error) => {
  if (error.config?._usesGlobalLoader) hideLoader();
  return Promise.reject(error);
});

http.interceptors.response.use(
  (response) => {
    if (response.config?._usesGlobalLoader) hideLoader();
    return response.data;
  },
  (error) => {
    if (error.config?._usesGlobalLoader) hideLoader();
    const message = error.response?.data?.message || error.message || 'Request failed';
    return Promise.reject({ ...error, message, details: error.response?.data?.details });
  }
);

export default http;
