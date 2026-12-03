export async function adminApiRequest(path, { method = 'GET', body, csrfToken } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (csrfToken) headers['X-CSRF-Token'] = csrfToken;

  const response = await fetch(path, {
    method,
    credentials: 'include',
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const payload = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload?.message || 'The request could not be completed. Please try again.');
    error.status = response.status;
    error.fields = Array.isArray(payload?.errors) ? payload.errors : [];
    throw error;
  }
  return payload;
}

