import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

// Every backend route expects `Authorization: Bearer <token>`.
// This interceptor attaches it automatically on every request.
const axiosClient = axios.create({
  baseURL: API_BASE_URL
});

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('lumina_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/**
 * Resolve relative backend upload paths (e.g. "/uploads/lessons/foo.mp4")
 * against the API server origin so media renders across any frontend port/domain.
 */
export function resolveMediaUrl(url) {
  if (!url || typeof url !== 'string') return '';
  if (/^(https?:)?\/\//i.test(url) || url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }
  if (url.startsWith('/uploads/')) {
    return `${API_ORIGIN}${url}`;
  }
  return url;
}

/**
 * Upload a File to /api/upload/<category> with optional upload progress callback (0-100).
 */
export async function uploadMediaFile(category, file, onProgress) {
  const formData = new FormData();
  formData.append('file', file);

  const { data } = await axiosClient.post(`/upload/${category}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (progressEvent) => {
      if (onProgress && progressEvent.total) {
        const pct = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onProgress(pct);
      }
    }
  });
  return data;
}

export default axiosClient;
