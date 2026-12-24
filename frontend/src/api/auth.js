import apiClient from "./client.js";

export async function loginUser(credentials) {
  const { data } = await apiClient.post("/auth/login/", credentials);
  return data;
}

export async function registerUser(payload) {
  const { data } = await apiClient.post("/auth/register/", payload);
  return data;
}

export async function logoutUser(refresh) {
  const { data } = await apiClient.post("/auth/logout/", { refresh });
  return data;
}

export async function fetchProfile() {
  const { data } = await apiClient.get("/auth/me/");
  return data;
}
