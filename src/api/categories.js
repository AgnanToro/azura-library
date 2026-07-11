import apiClient from './client';
import { unwrapList } from '../utils/data';

export async function getCategories() {
  const response = await apiClient.get('/categories');
  return unwrapList(response.data, 'categories');
}

export async function createCategory(payload) {
  const response = await apiClient.post('/categories', payload);
  return response.data;
}

export async function updateCategory(id, payload) {
  const response = await apiClient.put(`/categories/${id}`, payload);
  return response.data;
}

export async function deleteCategory(id) {
  const response = await apiClient.delete(`/categories/${id}`);
  return response.data;
}
