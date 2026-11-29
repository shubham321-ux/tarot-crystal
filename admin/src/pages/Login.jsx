import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '#context/AuthContext';
import { errMsg } from '#lib/api';
import { Button, Field, Input } from '#components/ui';
import { ThemeSwitch } from '#components/Layout';

export default function Login() {
  const { me, login, loading } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!loading && me) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(form.email.trim(), form.password);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="center-screen">
      <div style={{ position: 'fixed', top: 16, right: 16 }}><ThemeSwitch /></div>
      <form className="card login-card stack" onSubmit={submit}>
        <div className="row"><div className="brand-logo">🔮</div><div><h2>Welcome back</h2><div className="muted">Sign in to the admin panel</div></div></div>
        {error && <div className="badge badge-danger" style={{ borderRadius: 10, padding: '10px 12px', whiteSpace: 'normal', textTransform: 'none' }}>{error}</div>}
        <Field label="Email" required><Input type="email" autoComplete="username" autoFocus required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
        <Field label="Password" required><Input type="password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
        <Button type="submit" variant="primary" loading={busy}>Sign in</Button>
        <div className="muted small">Protected by session cookies, CSRF tokens and rate limiting.</div>
      </form>
    </div>
  );
}
