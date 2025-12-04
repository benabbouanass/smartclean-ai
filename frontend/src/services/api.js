/**
 * Service API centralisé
 * Communication avec le backend FastAPI
 */

import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 secondes timeout
});

// Intercepteur pour gérer les erreurs
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === 'ECONNREFUSED' || error.message === 'Network Error') {
      console.error('❌ Backend non accessible. Vérifiez que le serveur FastAPI tourne sur', API_BASE_URL);
    } else {
      console.error('API Error:', error.response?.data || error.message);
    }
    return Promise.reject(error);
  }
);

console.log('🔗 API URL:', API_BASE_URL);

// =================== ZONES ===================

export const zonesAPI = {
  getAll: () => api.get('/api/zones'),
  getById: (id) => api.get(`/api/zones/${id}`),
  create: (data) => api.post('/api/zones', data),
  update: (id, data) => api.put(`/api/zones/${id}`, data),
  delete: (id) => api.delete(`/api/zones/${id}`),
  getCameras: (id) => api.get(`/api/zones/${id}/cameras`),
  getStats: (id) => api.get(`/api/zones/${id}/stats`),
};

// =================== CAMERAS ===================

export const camerasAPI = {
  getAll: (params) => api.get('/api/cameras', { params }),
  getById: (id) => api.get(`/api/cameras/${id}`),
  create: (data) => api.post('/api/cameras', data),
  update: (id, data) => api.put(`/api/cameras/${id}`, data),
  delete: (id) => api.delete(`/api/cameras/${id}`),
  activate: (id) => api.post(`/api/cameras/${id}/activate`),
  deactivate: (id) => api.post(`/api/cameras/${id}/deactivate`),
  getStats: (id) => api.get(`/api/cameras/${id}/stats`),
};

// =================== DETECTIONS ===================

export const detectionsAPI = {
  getAll: (params) => api.get('/api/detections', { params }),
  getById: (id) => api.get(`/api/detections/${id}`),
  getRecent: (limit = 50, hours = 24) => 
    api.get('/api/detections/recent/list', { params: { limit, hours } }),
  delete: (id) => api.delete(`/api/detections/${id}`),
  getSummary: (days = 7) => 
    api.get('/api/detections/stats/summary', { params: { days } }),
};

// =================== DASHBOARD ===================

export const dashboardAPI = {
  getStats: () => api.get('/api/dashboard/stats'),
  getTimeline: (days = 7) => api.get('/api/dashboard/timeline', { params: { days } }),
  getMapData: () => api.get('/api/dashboard/map-data'),
  getAlerts: () => api.get('/api/dashboard/alerts'),
  getZoneSummary: () => api.get('/api/dashboard/zone-summary'),
};

// =================== ANALYTICS ===================

export const analyticsAPI = {
  getTrends: (params) => api.get('/api/analytics/trends', { params }),
  getHeatmap: (params) => api.get('/api/analytics/heatmap', { params }),
  getClassDistribution: (params) => 
    api.get('/api/analytics/class-distribution', { params }),
  getCameraPerformance: (zoneId) => 
    api.get('/api/analytics/camera-performance', { params: { zone_id: zoneId } }),
  getSeverityAnalysis: (params) => 
    api.get('/api/analytics/severity-analysis', { params }),
  getComparison: () => api.get('/api/analytics/comparison'),
};

// =================== WEBSOCKET ===================

export const createWebSocket = (cameraId) => {
  const wsUrl = `ws://localhost:8000/ws/camera/${cameraId}`;
  return new WebSocket(wsUrl);
};

export const createZoneWebSocket = (zoneId) => {
  const wsUrl = `ws://localhost:8000/ws/live/${zoneId}`;
  return new WebSocket(wsUrl);
};

// =================== CONVENIENCE EXPORTS ===================
// Export individual functions for easier imports

// Zones
export const getZones = () => zonesAPI.getAll().then(res => res.data);
export const getZone = (id) => zonesAPI.getById(id).then(res => res.data);
export const createZone = (data) => zonesAPI.create(data).then(res => res.data);
export const updateZone = (id, data) => zonesAPI.update(id, data).then(res => res.data);
export const deleteZone = (id) => zonesAPI.delete(id).then(res => res.data);
export const getZoneCameras = (id) => zonesAPI.getCameras(id).then(res => res.data);
export const getZoneStats = (id) => zonesAPI.getStats(id).then(res => res.data);

// Cameras
export const getCameras = (params) => camerasAPI.getAll(params).then(res => res.data);
export const getCamera = (id) => camerasAPI.getById(id).then(res => res.data);
export const createCamera = (data) => camerasAPI.create(data).then(res => res.data);
export const updateCamera = (id, data) => camerasAPI.update(id, data).then(res => res.data);
export const deleteCamera = (id) => camerasAPI.delete(id).then(res => res.data);
export const startCamera = (id) => camerasAPI.activate(id).then(res => res.data);
export const stopCamera = (id) => camerasAPI.deactivate(id).then(res => res.data);
export const getCameraStats = (id) => camerasAPI.getStats(id).then(res => res.data);

// Detections
export const getDetections = (params) => detectionsAPI.getAll(params).then(res => res.data);
export const getDetection = (id) => detectionsAPI.getById(id).then(res => res.data);
export const getRecentDetections = (limit, hours) => detectionsAPI.getRecent(limit, hours).then(res => res.data);
export const deleteDetection = (id) => detectionsAPI.delete(id).then(res => res.data);
export const getDetectionsSummary = (days) => detectionsAPI.getSummary(days).then(res => res.data);

// Dashboard
export const getDashboardStats = () => dashboardAPI.getStats().then(res => res.data);
export const getDashboardTimeline = (days) => dashboardAPI.getTimeline(days).then(res => res.data);
export const getDashboardMapData = () => dashboardAPI.getMapData().then(res => res.data);
export const getDashboardAlerts = () => dashboardAPI.getAlerts().then(res => res.data);
export const getZoneSummary = () => dashboardAPI.getZoneSummary().then(res => res.data);

// Analytics
export const getAnalytics = (params) => analyticsAPI.getTrends(params).then(res => res.data);
export const getHeatmap = (params) => analyticsAPI.getHeatmap(params).then(res => res.data);
export const getClassDistribution = (params) => analyticsAPI.getClassDistribution(params).then(res => res.data);
export const getCameraPerformance = (zoneId) => analyticsAPI.getCameraPerformance(zoneId).then(res => res.data);
export const getSeverityAnalysis = (params) => analyticsAPI.getSeverityAnalysis(params).then(res => res.data);
export const getComparison = () => analyticsAPI.getComparison().then(res => res.data);

export default api;
