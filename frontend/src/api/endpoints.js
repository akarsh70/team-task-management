import { client } from './client.js';

// Thin wrappers around the REST API, grouped by resource.

export const authApi = {
  register: (data) => client.post('/auth/register', data).then((r) => r.data),
  login: (data) => client.post('/auth/login', data).then((r) => r.data),
  me: () => client.get('/auth/me').then((r) => r.data.user),
  logout: (refreshToken) => client.post('/auth/logout', { refreshToken }),
};

export const projectsApi = {
  list: () => client.get('/projects').then((r) => r.data),
  get: (id) => client.get(`/projects/${id}`).then((r) => r.data.data),
  create: (data) => client.post('/projects', data).then((r) => r.data.data),
  update: (id, data) => client.patch(`/projects/${id}`, data).then((r) => r.data.data),
  remove: (id) => client.delete(`/projects/${id}`),
};

export const membersApi = {
  list: (projectId) => client.get(`/projects/${projectId}/members`).then((r) => r.data.data),
  invite: (projectId, data) =>
    client.post(`/projects/${projectId}/members`, data).then((r) => r.data.data),
  updateRole: (projectId, userId, role) =>
    client.patch(`/projects/${projectId}/members/${userId}`, { role }).then((r) => r.data.data),
  remove: (projectId, userId) => client.delete(`/projects/${projectId}/members/${userId}`),
};

export const tasksApi = {
  list: (projectId, params) =>
    client.get(`/projects/${projectId}/tasks`, { params }).then((r) => r.data),
  get: (projectId, taskId) =>
    client.get(`/projects/${projectId}/tasks/${taskId}`).then((r) => r.data.data),
  create: (projectId, data) =>
    client.post(`/projects/${projectId}/tasks`, data).then((r) => r.data.data),
  update: (projectId, taskId, data) =>
    client.patch(`/projects/${projectId}/tasks/${taskId}`, data).then((r) => r.data.data),
  move: (projectId, taskId, data) =>
    client.patch(`/projects/${projectId}/tasks/${taskId}/move`, data).then((r) => r.data.data),
  assign: (projectId, taskId, assigneeId) =>
    client.patch(`/projects/${projectId}/tasks/${taskId}/assign`, { assigneeId }).then((r) => r.data.data),
  remove: (projectId, taskId) => client.delete(`/projects/${projectId}/tasks/${taskId}`),
};

export const commentsApi = {
  list: (projectId, taskId) =>
    client.get(`/projects/${projectId}/tasks/${taskId}/comments`).then((r) => r.data),
  create: (projectId, taskId, body) =>
    client.post(`/projects/${projectId}/tasks/${taskId}/comments`, { body }).then((r) => r.data.data),
};

export const activityApi = {
  list: (projectId) => client.get(`/projects/${projectId}/activity`).then((r) => r.data),
};

export const dashboardApi = {
  get: (projectId) => client.get(`/projects/${projectId}/dashboard`).then((r) => r.data.data),
};
