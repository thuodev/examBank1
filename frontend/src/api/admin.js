// Admin API
import { api } from './client';

export const adminApi = {
  getFlagged: (params) => api.get('/admin/flagged', { params }),
  moderatePaper: (id, action) => api.patch(`/admin/papers/${id}`, { action }),
  getStats: () => api.get('/admin/stats'),
};