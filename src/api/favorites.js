import apiClient from './client';

export async function getFavorites(userId) {
  const response = await apiClient.get(`/favorites/${userId}`);
  return response.data;
}

export async function setFavorite(userId, bookId, favorite) {
  const response = await apiClient.put(`/favorites/${userId}/${bookId}`, { favorite });
  return response.data;
}