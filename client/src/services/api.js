import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/api"
});

export const getMemories = async () => {
  const response = await api.get("/memories");

  return response.data;
};

export default api;