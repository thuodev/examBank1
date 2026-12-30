// Stats API
import { api } from './client';

export const statsApi = {
  getGlobal: () => api.get('/stats'),
  getLeaderboard: (params) => api.get('/leaderboard', { params }),
  getDepartment: (id) => api.get(`/stats/department/${id}`),
  getCourse: (id) => api.get(`/stats/course/${id}`),
};