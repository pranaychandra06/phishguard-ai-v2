import axios from "axios";


// Authentication Token

let accessToken = null;


export function setAccessToken(token) {

  accessToken = token || null;
}


// Axios Configuration

const api = axios.create({

  baseURL:
    import.meta.env.VITE_API_URL ||
    "http://127.0.0.1:8001",

  timeout: 30000,

  headers: {
    "Content-Type": "application/json",
  },

});


// Automatically Attach JWT Token

api.interceptors.request.use(

  (config) => {

    if (accessToken && !config.headers.Authorization) {

      config.headers.Authorization =
        `Bearer ${accessToken}`;
    }

    return config;
  },

  (error) => Promise.reject(error)

);


// URL Scanner

export async function scanURL(url) {

  const response = await api.post(
    "/api/scan",
    { url }
  );

  return response.data;
}


// Backend Health

export async function checkHealth() {

  const response = await api.get(
    "/api/health"
  );

  return response.data;
}


// Model Metrics

export async function getMetrics() {

  const response = await api.get(
    "/api/metrics"
  );

  return response.data;
}


// Feature Importance

export async function getFeatureImportance() {

  const response = await api.get(
    "/api/features"
  );

  return response.data;
}


// Threat Intelligence

export async function getThreatIntelligence(domain) {

  const response = await api.get(
    "/api/threat-intel",
    {
      params: { domain },
    }
  );

  return response.data;
}


// Model Comparison

export async function getModelComparison() {

  const response = await api.get(
    "/api/model-comparison"
  );

  return response.data;
}


// Permanent Scan History

export async function getScanHistory(limit = 500) {

  const response = await api.get(
    "/api/history",
    {
      params: { limit },
    }
  );

  return response.data;
}


// Dashboard Statistics

export async function getHistoryStatistics() {

  const response = await api.get(
    "/api/history/statistics"
  );

  return response.data;
}


// Delete Scan History

export async function deleteScanHistory() {

  const response = await api.delete(
    "/api/history"
  );

  return response.data;
}


// Get User Settings

export async function getSettings() {

  const response = await api.get(
    "/api/settings"
  );

  return response.data;
}


// Update User Settings

export async function updateSettings(settings) {

  const response = await api.put(
    "/api/settings",
    settings
  );

  return response.data;
}


// Secure Change Password

export async function changePassword(passwordData) {

  const response = await api.put(
    "/api/auth/change-password",
    passwordData
  );

  return response.data;
}


export default api;