import api from './api';

function buildParams(params = {}) {
  return Object.entries(params).reduce((acc, [key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      acc[key] = value;
    }
    return acc;
  }, {});
}

export const taskService = {
  async getTasks(params) {
    const { data } = await api.get('/tasks', { params: buildParams(params) });
    return data;
  },

  async getSummary() {
    const { data } = await api.get('/tasks/summary');
    return data;
  },

  async getTaskById(id) {
    const { data } = await api.get(`/tasks/${id}`);
    return data;
  },

  async createTask(payload) {
    const { data } = await api.post('/tasks', payload);
    return data;
  },

  async updateTask(id, payload) {
    const { data } = await api.put(`/tasks/${id}`, payload);
    return data;
  },

  async updateTaskStatus(id, status) {
    const { data } = await api.patch(`/tasks/${id}/status`, { status });
    return data;
  },

  async deleteTask(id) {
    await api.delete(`/tasks/${id}`);
  },
};
