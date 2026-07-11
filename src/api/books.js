import apiClient from './client';
import { cleanParams, unwrapList } from '../utils/data';

export async function getBooks(params = {}) {
  const response = await apiClient.get('/books', {
    params: cleanParams(params),
  });
  return unwrapList(response.data, 'books');
}

export async function getBook(id) {
  const response = await apiClient.get(`/books/${id}`);
  return response.data;
}

export async function createBook(payload) {
  const response = await apiClient.post('/books', payload);
  return response.data;
}

export async function updateBook(id, payload) {
  const response = await apiClient.put(`/books/${id}`, payload);
  return response.data;
}

export async function deleteBook(id) {
  const response = await apiClient.delete(`/books/${id}`);
  return response.data;
}
