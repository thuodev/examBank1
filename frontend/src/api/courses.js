// Courses API
import { api } from './client';

export const coursesApi = {
  getAll: (params) => api.get('/courses', { params }),
  getByCode: (code) => api.get(`/courses/${encodeURIComponent(code)}`),
  create: (data) => api.post('/courses', data),
};