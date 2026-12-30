// Requests API
import { api } from './client';

export const requestsApi = {
  getAll: (params) => api.get('/requests', { params }),
  create: (data) => api.post('/requests', data),
  getById: (id) => api.get(`/requests/${id}`),
  vote: (id) => api.put(`/requests/${id}/vote`),
  unvote: (id) => api.delete(`/requests/${id}/vote`),
  getMyRequests: (params) => api.get('/requests/user/me', { params }),
};