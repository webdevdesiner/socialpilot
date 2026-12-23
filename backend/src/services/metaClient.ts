import type { AppEnv } from '../config/env.js';
import { getGraphBaseUrl } from '../config/env.js';

export type MetaError = {
  message?: string;
  type?: string;
  code?: number;
  error_subcode?: number;
};

export type GraphResponse<T> = {
  ok: boolean;
  status: number;
  data?: T;
  error?: MetaError;
};

async function graphRequest<T>(
  env: AppEnv,
  method: 'GET' | 'POST',
  path: string,
  params: Record<string, string> = {},
  body?: unknown,
): Promise<GraphResponse<T>> {
  const base = getGraphBaseUrl(env);
  const url = new URL(base + path);
  const token = env.META_ACCESS_TOKEN.trim();

  if (method === 'GET') {
    url.searchParams.set('access_token', token);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    const res = await fetch(url, { method: 'GET' });
    const json = (await res.json()) as T & { error?: MetaError };
    if ('error' in json && json.error) {
      return { ok: false, status: res.status, error: json.error };
    }
    return { ok: res.ok, status: res.status, data: json };
  }

  url.searchParams.set('access_token', token);
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  });
  const json = (await res.json()) as T & { error?: MetaError };
  if ('error' in json && json.error) {
    return { ok: false, status: res.status, error: json.error };
  }
  return { ok: res.ok, status: res.status, data: json };
}

export async function fetchAssignedAccounts(env: AppEnv) {
  return graphRequest<{ data: { id: string; username: string }[] }>(
    env,
    'GET',
    '/me/assigned_instagram_accounts',
    { fields: 'id,username' },
  );
}

export async function fetchInstagramProfile(env: AppEnv, igUserId: string) {
  return graphRequest<{
    id: string;
    username: string;
    name?: string;
    profile_picture_url?: string;
  }>(env, 'GET', `/${igUserId}`, {
    fields: 'id,username,name,profile_picture_url',
  });
}

export async function fetchSystemUser(env: AppEnv) {
  return graphRequest<{ id: string; client_business_id?: string; name?: string }>(
    env,
    'GET',
    '/me',
    { fields: 'id,name,client_business_id' },
  );
}

export async function testConnection(env: AppEnv) {
  const expectedId = env.INSTAGRAM_ACCOUNT_ID;
  const expectedUsername = env.INSTAGRAM_USERNAME;

  const [assigned, profile, systemUser] = await Promise.all([
    fetchAssignedAccounts(env),
    fetchInstagramProfile(env, expectedId),
    fetchSystemUser(env),
  ]);

  const accounts = assigned.data?.data ?? [];
  const match = accounts.find((a) => a.id === expectedId);

  const profileData = profile.data;
  const usernameMatch = profileData?.username === expectedUsername;
  const idMatch = profileData?.id === expectedId;

  return {
    connected: Boolean(match) && profile.ok && idMatch && usernameMatch,
    assignedAccounts: accounts.map((a) => ({ id: a.id, username: a.username })),
    profile: profile.ok
      ? {
          id: profileData?.id,
          username: profileData?.username,
          name: profileData?.name,
          profilePictureUrl: profileData?.profile_picture_url,
        }
      : null,
    systemUser: systemUser.ok
      ? { id: systemUser.data?.id, clientBusinessId: systemUser.data?.client_business_id }
      : null,
    errors: {
      assigned: assigned.error?.message,
      profile: profile.error?.message,
      systemUser: systemUser.error?.message,
    },
    codes: {
      assigned: assigned.error?.code,
      profile: profile.error?.code,
    },
    expected: { id: expectedId, username: expectedUsername },
  };
}

export async function listMedia(env: AppEnv, igUserId: string, limit = 25) {
  return graphRequest<{
    data: {
      id: string;
      caption?: string;
      media_type?: string;
      permalink?: string;
      timestamp?: string;
      thumbnail_url?: string;
      media_url?: string;
    }[];
  }>(env, 'GET', `/${igUserId}/media`, {
    fields: 'id,caption,media_type,permalink,timestamp,thumbnail_url,media_url',
    limit: String(limit),
  });
}

export async function listComments(env: AppEnv, mediaId: string) {
  return graphRequest<{
    data: { id: string; text?: string; username?: string; timestamp?: string }[];
  }>(env, 'GET', `/${mediaId}/comments`, { fields: 'id,text,username,timestamp' });
}

export async function listConversations(env: AppEnv, igUserId: string) {
  return graphRequest<{ data: { id: string; updated_time?: string }[] }>(
    env,
    'GET',
    `/${igUserId}/conversations`,
    { platform: 'instagram', fields: 'id,updated_time' },
  );
}

export async function getConversationMessages(env: AppEnv, conversationId: string) {
  return graphRequest<{
    messages?: { data: { id: string; message?: string; created_time?: string; from?: { id: string } }[] };
  }>(env, 'GET', `/${conversationId}`, { fields: 'messages{id,message,created_time,from}' });
}

export async function sendDm(env: AppEnv, igUserId: string, recipientIgsid: string, text: string) {
  return graphRequest<{ message_id?: string }>(env, 'POST', `/${igUserId}/messages`, {}, {
    recipient: { id: recipientIgsid },
    message: { text },
  });
}

export async function replyToComment(env: AppEnv, commentId: string, text: string) {
  return graphRequest<{ id?: string }>(env, 'POST', `/${commentId}/replies`, {}, { message: text });
}

/** Resposta privada oficial da Meta a um comentário (DM ao autor do comentário). */
export async function privateReplyToComment(env: AppEnv, commentId: string, text: string) {
  return graphRequest<{ id?: string }>(env, 'POST', `/${commentId}/private_replies`, {}, { message: text });
}

export async function subscribeWebhooks(env: AppEnv, igUserId: string, fields: string[]) {
  const base = getGraphBaseUrl(env);
  const url = new URL(`${base}/${igUserId}/subscribed_apps`);
  url.searchParams.set('access_token', env.META_ACCESS_TOKEN.trim());
  url.searchParams.set('subscribed_fields', fields.join(','));
  const res = await fetch(url, { method: 'POST' });
  const json = (await res.json()) as { success?: boolean; error?: MetaError };
  if (json.error) return { ok: false, error: json.error };
  return { ok: res.ok, success: json.success === true };
}

export async function getWebhookSubscriptionStatus(env: AppEnv, igUserId: string) {
  return graphRequest<{ data: { subscribed_fields?: string[] }[] }>(
    env,
    'GET',
    `/${igUserId}/subscribed_apps`,
  );
}