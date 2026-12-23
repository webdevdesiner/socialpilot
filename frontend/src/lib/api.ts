async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((err as { error?: string }).error ?? 'Erro na requisição');
  }
  return res.json() as Promise<T>;
}

export const api = {
  login: (username: string, password: string) =>
    request<{ ok: boolean }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  me: () => request<{ username: string }>('/api/auth/me'),
  dashboard: () => request('/api/dashboard'),
  automations: () => request('/api/automations'),
  toggleAutomation: (id: string, active: boolean) =>
    request(`/api/automations/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: active ? 'ACTIVE' : 'INACTIVE' }),
    }),
  saveAutomation: (id: string | null, data: unknown) =>
    request(id ? `/api/automations/${id}` : '/api/automations', {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify(data),
    }),
  deleteAutomation: (id: string) =>
    request(`/api/automations/${id}`, { method: 'DELETE' }),
  conversations: () => request('/api/messages/conversations'),
  conversationMessages: (id: string) => request(`/api/messages/conversations/${id}`),
  history: (params?: URLSearchParams) =>
    request(`/api/history${params?.toString() ? `?${params}` : ''}`),
  media: () => request('/api/media'),
  mediaComments: (id: string) => request(`/api/media/${id}/comments`),
  settings: () => request('/api/settings'),
  patchSettings: (data: unknown) =>
    request('/api/settings', { method: 'PATCH', body: JSON.stringify(data) }),
  testConnection: () => request('/api/connection/test'),
  simulateWebhook: (data: unknown) =>
    request('/api/simulator/webhook', { method: 'POST', body: JSON.stringify(data) }),
};