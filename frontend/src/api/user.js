// User API (for fetching other users' profiles)
import { api } from './client';

export const userModel = {
  getById: (id) => api.get(`/users/${id}`),
};