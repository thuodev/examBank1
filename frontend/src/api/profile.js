// Profile API
import { api } from './client';

export const profileApi = {
  get: () => api.get('/profile'),
  update: (data) => api.patch('/profile', data),
  getMyPapers: (params) => api.get('/profile/papers', { params }),
  getMyRequests: (params) => api.get('/profile/requests', { params }),
  getMyReports: () => api.get('/profile/reports'),
};