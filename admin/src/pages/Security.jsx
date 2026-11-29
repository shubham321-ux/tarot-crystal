import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { LogOut, Monitor, Trash2 } from 'lucide-react';
import { api, setCsrf } from '#lib/api';
import { useAuth } from '#context/AuthContext';
import { useFeedback } from '#context/Feedback';
import { useAction } from '#lib/hooks';
import { dateTime } from '#lib/format';
import { Badge, Button, Card, ErrorBox, Field, Input, Loading, PageHeader } from '#components/ui';

function PasswordForm({ onChanged }) {
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const { reload } = useAuth();
  const m = useAction(() => api.post('/auth/change-password', { currentPassword: f.currentPassword, newPassword: f.newPassword }), {
    success: 'Password changed. Other devices were signed out.',
    onDone: async (res) => { setCsrf(res.data.csrfToken); setF({ currentPassword: '', newPassword: '', confirm: '' }); await reload(); onChanged?.(); },
  });
  const mismatch = f.confirm && f.confirm !== f.newPassword;
  const ok = f.currentPassword && f.newPassword.length >= 10 && /[A-Za-z]/.test(f.newPassword) && /\d/.test(f.newPassword) && !mismatch && f.confirm;
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
      <Field label="Current password"><Input type="password" autoComplete="current-password" value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} /></Field>
      <Field label="New password" hint="At least 10 characters, with a letter and a number"><Input type="password" autoComplete="new-password" value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} /></Field>
      <Field label="Confirm new password" error={mismatch ? 'Passwords do not match' : undefined}><Input type="password" autoComplete="new-password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} /></Field>
      <div><Button type="submit" variant="primary" disabled={!ok} loading={m.isPending}>Change password</Button></div>
    </form>
  );
}

/** Shown instead of the whole panel when the account has a temporary password. */
export function ForcePasswordChange() {
  const { user, logout } = useAuth();
  return (
    <div className="center-screen">
      <Card title="Set a new password" className="login-card">
        <p className="muted" style={{ marginTop: 0 }}>Hi {user.name}, you are using a temporary password. Choose a new one to continue.</p>
        <PasswordForm />
        <div style={{ marginTop: 14 }}><Button size="sm" icon={LogOut} onClick={logout}>Sign out</Button></div>
      </Card>
    </div>
  );
}

export default function Security() {
  const { user, logout } = useAuth();
  const { confirm } = useFeedback();
  const sessions = useQuery({ queryKey: ['sessions'], queryFn: () => api.get('/auth/sessions') });
  const revoke = useAction((id) => api.del(`/auth/sessions/${id}`), { success: 'Session ended', onDone: () => sessions.refetch() });

  return (
    <>
      <PageHeader title="Security" subtitle="Your account, password and signed-in devices." />
      <div className="split">
        <div className="stack">
          <Card title="Signed-in devices" actions={<Button size="sm" variant="danger" icon={LogOut} onClick={async () => { if (await confirm({ title: 'Sign out everywhere?', message: 'You will be signed out on all devices, including this one.', danger: true, confirmText: 'Sign out all' })) { await api.post('/auth/logout-all'); await logout(); } }}>Sign out all devices</Button>} flush>
            {sessions.isPending ? <Loading /> : sessions.isError ? <ErrorBox error={sessions.error} onRetry={sessions.refetch} /> : (
              <div className="table-wrap"><table>
                <thead><tr><th>Device</th><th>Signed in</th><th>Expires</th><th /></tr></thead>
                <tbody>{sessions.data.data.map((s) => (
                  <tr key={s.id}>
                    <td><div className="row"><Monitor size={18} /><div style={{ maxWidth: 320 }}><div className="small" style={{ wordBreak: 'break-word' }}>{s.userAgent || 'Unknown device'}</div><div className="muted small">{s.ip}</div></div></div></td>
                    <td className="small">{dateTime(s.createdAt)} {s.current && <Badge tone="success">this device</Badge>}</td><td className="small">{dateTime(s.expiresAt)}</td>
                    <td className="right">{!s.current && <Button size="sm" variant="danger" icon={Trash2} aria-label="End session" loading={revoke.isPending} onClick={() => revoke.mutate(s.id)} />}</td>
                  </tr>))}
                </tbody>
              </table></div>
            )}
          </Card>
        </div>
        <div className="stack">
          <Card title="Account">
            <dl className="kv"><dt>Name</dt><dd>{user.name}</dd><dt>Email</dt><dd>{user.email}</dd><dt>Role</dt><dd><Badge tone="primary">{user.role?.name}</Badge></dd></dl>
          </Card>
          <Card title="Change password"><PasswordForm /></Card>
        </div>
      </div>
    </>
  );
}
