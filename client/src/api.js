async function request(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = isFormData
    ? options.headers || {}
    : { 'Content-Type': 'application/json', ...(options.headers || {}) };

  const res = await fetch(path, {
    credentials: 'include',
    ...options,
    headers,
  });

  if (res.status === 204) return null;

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await res.json()
    : await res.text();

  if (!res.ok) {
    const msg =
      (data && typeof data === 'object' && data.error) ||
      (typeof data === 'string' && data) ||
      `Request failed (${res.status})`;
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  authStatus: () => request('/api/auth/status'),
  login: (password) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  dashboard: () => request('/api/dashboard'),
  getPlans: (phase) =>
    request(phase ? `/api/plans?phase=${encodeURIComponent(phase)}` : '/api/plans'),
  getPlan: (day) => request(`/api/plans/${encodeURIComponent(day)}`),
  updatePlan: (dayNumber, body) =>
    request(`/api/plans/${dayNumber}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  updateTaskProgress: (taskId, body) =>
    request(`/api/tasks/${encodeURIComponent(taskId)}/progress`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  updateTaskMeta: (taskId, body) =>
    request(`/api/tasks/${encodeURIComponent(taskId)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  previewImport: (payload) =>
    request('/api/import/preview', {
      method: 'POST',
      body: JSON.stringify({ payload }),
    }),
  applyImport: (payload) =>
    request('/api/import/apply', {
      method: 'POST',
      body: JSON.stringify({ payload }),
    }),
  uploadXlsx: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return request('/api/import/xlsx', { method: 'POST', body: fd });
  },
  getTopics: ({ subject = 'all', q = '', status = 'all' } = {}) => {
    const params = new URLSearchParams();
    if (subject && subject !== 'all') params.set('subject', subject);
    if (q) params.set('q', q);
    if (status && status !== 'all') params.set('status', status);
    const qs = params.toString();
    return request(qs ? `/api/topics?${qs}` : '/api/topics');
  },
  updateTopic: (slug, body) =>
    request(`/api/topics/${encodeURIComponent(slug)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  getPracticeSets: (category = 'all') =>
    request(
      category && category !== 'all'
        ? `/api/practice-sets?category=${encodeURIComponent(category)}`
        : '/api/practice-sets'
    ),
  getProgress: () => request('/api/progress'),
};
