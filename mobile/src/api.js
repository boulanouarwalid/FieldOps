import { Platform } from 'react-native';

export function defaultServer() {
  return process.env.EXPO_PUBLIC_API_URL || (Platform.OS === 'web' ? (globalThis.location?.origin || 'http://127.0.0.1:8080') : '');
}

export function serverAddress(value) {
  const address = new URL(value.trim());
  if (!['http:', 'https:'].includes(address.protocol) || address.username || address.password ||
      address.search || address.hash) throw new Error('Enter an HTTP or HTTPS server address.');
  return address.href.replace(/\/+$/, '');
}

export async function request(server, path, { token, method = 'GET', body } = {}) {
  const isForm = body instanceof FormData;
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body && !isForm) headers['Content-Type'] = 'application/json';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(server + path, {
      method, headers, body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
      signal: controller.signal,
    });
    if (!response.ok) {
      const error = new Error(response.status === 401 ? 'Your sign-in was rejected. Check your credentials or sign in again.'
        : ({ 400: 'Check the submitted fields.', 403: 'Your role cannot perform this action.',
            404: 'This record is no longer available.', 409: 'This action conflicts with the current record.',
            413: 'The attachment is too large.', 415: 'The attachment format is unsupported.' })[response.status]
          || 'The server could not complete the request.');
      error.status = response.status;
      throw error;
    }
    return response.status === 204 ? null : await response.json();
  } catch (error) {
    if (error.status) throw error;
    throw new Error('Unable to reach FieldOps. Check your network and server address.');
  } finally {
    clearTimeout(timer);
  }
}
