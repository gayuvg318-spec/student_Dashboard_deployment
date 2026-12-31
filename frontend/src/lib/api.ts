export const API_BASE_URL = import.meta.env['VITE_API_URL'] || 'http://localhost:3000/api';

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

function readAccessToken(): string | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage?.getItem('studentHub.token') ?? null;
  } catch {
    return null;
  }
}

export async function apiRequest(path: string, init: RequestInit = {}): Promise<unknown> {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  const isFormData = typeof FormData !== 'undefined' && init.body instanceof FormData;
  if (init.body && !isFormData && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');

  const token = readAccessToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  const body: unknown = await response.json().catch(() => null);

  if (response.status === 401 && typeof window !== 'undefined') {
    window.dispatchEvent(new Event('studenthub:unauthorized'));
  }
  if (!response.ok) {
    const responseMessage = body && typeof body === 'object' && 'message' in body && typeof body.message === 'string'
      ? body.message
      : body && typeof body === 'object' && 'error' in body && body.error && typeof body.error === 'object' &&
          'message' in body.error && typeof body.error.message === 'string'
        ? body.error.message
        : null;
    const message = responseMessage ?? 'The request failed. Please try again.';
    throw new ApiError(message, response.status);
  }

  return body;
}
