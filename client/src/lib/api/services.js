import api from "./client";

export const authApi = {
  register: (data) => api.post("/auth/register", data),
  login: (data) => api.post("/auth/login", data),
  refresh: () => api.post("/auth/refresh"),
  logout: () => api.post("/auth/logout"),
  me: () => api.get("/auth/me"),
};

export const spacesApi = {
  list: (params) => api.get("/spaces", { params }),
  getById: (id) => api.get(`/spaces/${id}`),
  availability: (id, date) => api.get(`/spaces/${id}/availability`, { params: { date } }),
};

export const bookingsApi = {
  create: (data) => api.post("/bookings", data),
  my: (params) => api.get("/bookings/my", { params }),
  getById: (id) => api.get(`/bookings/${id}`),
  cancel: (id) => api.patch(`/bookings/${id}/cancel`),
};

export const adminApi = {
  spaces: {
    list: (params) => api.get("/spaces", { params: { ...params, includeAll: true } }),
    create: (data) => api.post("/spaces", data),
    update: (id, data) => api.patch(`/spaces/${id}`, data),
    deactivate: (id) => api.delete(`/spaces/${id}`),
  },
  bookings: {
    list: (params) => api.get("/admin/bookings", { params }),
    approve: (id) => api.patch(`/admin/bookings/${id}/approve`),
    reject: (id) => api.patch(`/admin/bookings/${id}/reject`),
  },
  maintenance: {
    list: (params) => api.get("/admin/maintenance", { params }),
    create: (data) => api.post("/admin/maintenance", data),
    update: (id, data) => api.patch(`/admin/maintenance/${id}`, data),
    delete: (id) => api.delete(`/admin/maintenance/${id}`),
  },
};
