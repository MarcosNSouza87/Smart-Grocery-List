import { tokenStorage } from './storage';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';

// Called when the server rejects our token (e.g. it expired), so the app can go back to login
let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = await tokenStorage.get();
  const headers: Record<string, string> = { ...(options.headers as Record<string, string>) };

  // Fastify rejects an empty body declared as JSON (e.g. on DELETE)
  if (options.body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_URL}${endpoint}`, { ...options, headers });

  // Only a rejected *token* means the session is over; a wrong password also returns 401
  if (response.status === 401 && token) {
    await tokenStorage.remove();
    onUnauthorized?.();
  }

  if (response.status === 429) {
    throw new ApiError('Muitas tentativas. Aguarde um instante e tente de novo.', 429);
  }

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    // Controllers send `error`; Fastify validation errors also carry `message`
    throw new ApiError(data.message || data.error || `HTTP error ${response.status}`, response.status);
  }

  if (response.status === 204) return undefined as T;

  return response.json();
}
