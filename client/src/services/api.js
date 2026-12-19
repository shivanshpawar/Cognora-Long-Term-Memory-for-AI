import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

export const getMemories = async () => {
  const response = await api.get("/memories");
  return response.data;
};

export const getMemoryById = async (id) => {
  const response = await api.get(`/memories/${id}`);
  return response.data;
};

export const getMemoryHistory = async (id) => {
  const response = await api.get(`/memories/${id}/history`);
  return response.data;
};

export const createSourceMessage = async (payload) => {
  const response = await api.post("/source-messages", payload);
  return response.data;
};

export const createMemory = async (payload) => {
  const response = await api.post("/memories", payload);
  return response.data;
};

export const correctMemory = async (id, payload) => {
  const response = await api.post(`/memories/${id}/correct`, payload);
  return response.data;
};

export const markMemoryUncertain = async (id, payload) => {
  const response = await api.post(`/memories/${id}/mark-uncertain`, payload);
  return response.data;
};

export const deleteMemory = async (id, reason) => {
  const response = await api.delete(`/memories/${id}`, {
    data: reason ? { reason } : {},
  });
  return response.data;
};

export const retrieveMemories = async (payload) => {
  const response = await api.post("/retrieve", payload);
  return response.data;
};

export const healthCheck = async () => {
  const response = await api.get("/health");
  return response.data;
};

export default api;