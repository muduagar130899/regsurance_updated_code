import axios from "axios";

// Create an Axios instance with default config
const getBaseURL = () => {
  const envUrl = import.meta.env.VITE_REACT_APP_API_BASE_URL;
  
  if (!envUrl) {
    console.error('VITE_REACT_APP_API_BASE_URL is not defined');
    return '/api/';
  }

  // Trim whitespace
  let normalized = String(envUrl).trim();
  
  // Remove trailing slashes
  normalized = normalized.replace(/\/+$/, '');
  
  // Fix malformed URLs with trailing colons (e.g., "https://example.com:" -> "https://example.com")
  // Handle cases like "https://example.com:" or "https://example.com:/"
  normalized = normalized.replace(/:\/+$/, '');
  normalized = normalized.replace(/:$/, '');
  
  // Ensure it ends with /api
  if (!normalized.endsWith('/api')) {
    normalized = normalized.endsWith('/') ? `${normalized}api` : `${normalized}/api`;
  }
  
  // Ensure trailing slash for baseURL
  return `${normalized}/`;
};

const baseURL = getBaseURL();

const axiosInstance = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

export default axiosInstance;
