import apiClient from './client';

export async function getSettings(userId) {
  const response = await apiClient.get(`/settings/${userId}`);
  return response.data;
}

export async function saveSettings(userId, settings) {
  const response = await apiClient.put(`/settings/${userId}`, settings);
  return response.data;
}