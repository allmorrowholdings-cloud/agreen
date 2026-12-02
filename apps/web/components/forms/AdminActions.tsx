'use client';
import { appPath } from '@/lib/app-path';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { updateOrganizationVerification } from '@/app/admin/actions';

async function readApiResponse(response: Response) {
  const contentType = response.headers.get('content-type') || '';
  const raw = await response.text();

  if (contentType.includes('application/json')) {
    try {
      return raw ? JSON.parse(raw) : {};
    } catch {
      throw new Error(`aGreen admin API returned invalid JSON (HTTP ${response.status}).`);
    }
  }

  if (!response.ok) {
    const titleMatch = raw.match(/<title[^>]*>(.*?)<\/title>/i);
    const title = titleMatch?.[1]?.replace(/\s+/g, ' ').trim();
    throw new Error(
      `aGreen admin API failed (HTTP ${response.status})${title ? `: ${title}` : ''}. Restart the dev server and retry.`
    );
  }

  return { ok: true };
}

function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  async function run(url: string, payload: unknown) {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(appPath(url), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
        cache: 'no-store'
      });
      const body = await readApiResponse(response);
      if (!response.ok) throw new Error(body?.error || `Action failed (HTTP ${response.status}).`);
      router.refresh();
      return body;
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Action failed.';
      setError(message);
      throw e;
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, run };
}

export function VerifyOrganization({ id, status }: { id: string; status: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [value, setValue] = useState(status);
  const router = useRouter();

  async function change(next: string) {
    const previous = value;
    setValue(next);
    setBusy(true);
    setError('');
    try {
      const result = await updateOrganizationVerification({ organizationId: id, verificationStatus: next });
      if (!result.ok) throw new Error(result.error);
      setValue(result.status || next);
      router.refresh();
    } catch (e) {
      setValue(previous);
      setError(e instanceof Error ? e.message : 'Could not update verification status.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-control-stack">
      <select className="cq-select cq-select-sm" value={value} disabled={busy} onChange={(e) => change(e.target.value)} aria-label="Organization verification status">
        <option value="pending">Pending</option>
        <option value="verified">Verified</option>
        <option value="rejected">Rejected</option>
        <option value="suspended">Suspended</option>
      </select>
      {busy && <small className="text-muted">Saving…</small>}
      {error && <small className="form-error admin-inline-error">{error}</small>}
    </div>
  );
}

export function ModerateListing({ id, status }: { id: string; status: string }) {
  const { busy, error, run } = useAction();
  const [value, setValue] = useState(['active', 'suspended', 'cancelled'].includes(status) ? status : 'active');

  async function change(next: string) {
    const previous = value;
    setValue(next);
    try {
      await run('/api/admin/listings', { listingId: id, status: next });
    } catch {
      setValue(previous);
    }
  }

  return (
    <div className="admin-control-stack">
      <select className="cq-select cq-select-sm" value={value} disabled={busy} onChange={(e) => change(e.target.value)}>
        <option value="active">Active</option>
        <option value="suspended">Suspend</option>
        <option value="cancelled">Cancel</option>
      </select>
      {busy && <small className="text-muted">Saving…</small>}
      {error && <small className="form-error admin-inline-error">{error}</small>}
    </div>
  );
}

export function ResolveDispute({ id, status }: { id: string; status: string }) {
  const { busy, error, run } = useAction();
  const [value, setValue] = useState(status);

  async function change(next: string) {
    const previous = value;
    setValue(next);
    try {
      await run('/api/admin/disputes', { disputeId: id, status: next, resolution: '' });
    } catch {
      setValue(previous);
    }
  }

  return (
    <div className="admin-control-stack">
      <select className="cq-select cq-select-sm" value={value} disabled={busy} onChange={(e) => change(e.target.value)}>
        <option value="open" disabled>Open</option>
        <option value="under_review">Under review</option>
        <option value="resolved">Resolved</option>
        <option value="rejected">Rejected</option>
      </select>
      {busy && <small className="text-muted">Saving…</small>}
      {error && <small className="form-error admin-inline-error">{error}</small>}
    </div>
  );
}
