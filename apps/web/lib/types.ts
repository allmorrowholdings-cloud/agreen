export type WorkspaceContext = {
  user: { id: string; email?: string | null; email_confirmed_at?: string; user_metadata?: Record<string, unknown> };
  profile: Record<string, any> | null;
  membership: { role: string; organization: Record<string, any> } | null;
};
export type ApiResult<T = unknown> = { ok: true; data: T } | { ok: false; error: string };
