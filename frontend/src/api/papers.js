// Papers API
import { api } from './client';

export const papersApi = {
  getAll: (params) => api.get('/papers', { params }),
  getById: (id) => api.get(`/papers/${id}`),
  view: (id) => api.get(`/papers/${id}/view`),
  getUploadUrl: (data) => api.post('/papers/upload-url', data),
  create: (data) => api.post('/papers', data),
  download: (id) => api.post(`/papers/${id}/download`),
  view: (id) => api.post(`/papers/${id}/view`),
  vote: (id) => api.put(`/papers/${id}/vote`),
  unvote: (id) => api.delete(`/papers/${id}/vote`),
  report: (id, data) => api.post(`/papers/${id}/reports`, data),
  delete: (id) => api.delete(`/papers/${id}`),
  getYears: () => api.get('/papers/meta/years'),
  getExamTypes: () => api.get('/papers/meta/exam-types'),
  getMyPapers: (params) => api.get('/papers/user/me', { params }),
};