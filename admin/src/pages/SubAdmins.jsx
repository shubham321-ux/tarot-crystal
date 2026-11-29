import { useState } from 'react';
import { KeyRound, Pencil, Plus, Trash2 } from 'lucide-react';
import { api, idOf } from '#lib/api';
import { useAuth } from '#context/AuthContext';
import { useFeedback } from '#context/Feedback';
import { useAction, useList } from '#lib/hooks';
import { dateTime } from '#lib/format';
import { Badge, Button, Card, Field, Input, Modal, PageHeader, Pagination, QueryState, Select, Switch } from '#components/ui';

const EMPTY = { name: '', email: '', phone: '', password: '', roleId: '', isActive: true };

export default function SubAdmins() {
  const { can, user } = useAuth();
  const { confirm } = useFeedback();
  const [page, setPage] = useState(1);
  const q = useList('subadmins', '/subadmins', { page, limit: 20 });
  const roles = useList('roles', '/roles', undefined, { enabled: can('role:read') });
  const staffRoles = (roles.data?.data ?? []).filter((r) => r.isStaff && r.slug !== 'super_admin');

  const [editing, setEditing] = useState(null); // 'new' | user
  const [f, setF] = useState(EMPTY);
  const [reset, setReset] = useState(null);
  const [newPw, setNewPw] = useState('');
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const isNew = editing === 'new';
  const close = () => setEditing(null);

  const open = (u) => { setEditing(u); setF(u === 'new' ? EMPTY : { name: u.name, email: u.email, phone: u.phone ?? '', password: '', roleId: idOf(u.role), isActive: u.isActive }); };
  const save = useAction((b) => (isNew ? api.post('/subadmins', b) : api.patch(`/subadmins/${idOf(editing)}`, b)), { success: 'Saved', invalidate: ['subadmins'], onDone: close });
  const del = useAction((id) => api.del(`/subadmins/${id}`), { success: 'Sub-admin deleted', invalidate: ['subadmins'] });
  const resetPw = useAction(() => api.post(`/subadmins/${idOf(reset)}/reset-password`, { newPassword: newPw }), { success: 'Password reset. They must change it at next login.', onDone: () => { setReset(null); setNewPw(''); } });

  const submit = () => {
    if (isNew) {
      save.mutate({ name: f.name.trim(), email: f.email.trim().toLowerCase(), password: f.password, roleId: f.roleId, ...(f.phone.trim() && { phone: f.phone.trim() }) });
    } else {
      save.mutate({ name: f.name.trim(), roleId: f.roleId, isActive: f.isActive, ...(f.phone.trim() && { phone: f.phone.trim() }) });
    }
  };
  const pwHint = 'At least 10 characters with a letter and a number. They must change it at first login.';

  return (
    <>
      <PageHeader title="Sub-admins" subtitle="Staff accounts with limited permissions." actions={can('subadmin:create') && <Button variant="primary" icon={Plus} onClick={() => open('new')}>Add sub-admin</Button>} />
      <Card flush>
        <QueryState q={q} empty="No sub-admins yet">
          {(rows) => (
            <div className="table-wrap"><table>
              <thead><tr><th>Name</th><th>Role</th><th>Last login</th><th>Status</th><th /></tr></thead>
              <tbody>{rows.map((u) => (
                <tr key={idOf(u)}>
                  <td><b>{u.name}</b><div className="muted small">{u.email}</div></td>
                  <td><Badge tone="primary">{u.role?.name}</Badge><div className="muted small">{u.role?.permissions?.length ?? 0} permissions</div></td>
                  <td>{dateTime(u.lastLoginAt)}{u.mustChangePassword && <div><Badge tone="warning">must change password</Badge></div>}</td>
                  <td>{u.isActive ? <Badge tone="success">active</Badge> : <Badge tone="danger">disabled</Badge>}</td>
                  <td className="right nowrap">
                    {can('subadmin:update') && <><Button size="sm" icon={Pencil} aria-label="Edit" onClick={() => open(u)} /> <Button size="sm" icon={KeyRound} aria-label="Reset password" onClick={() => setReset(u)} /> </>}
                    {can('subadmin:delete') && idOf(u) !== user.id && <Button size="sm" variant="danger" icon={Trash2} aria-label="Delete" onClick={async () => { if (await confirm({ title: 'Delete sub-admin?', message: `${u.name} will lose access immediately.`, danger: true, confirmText: 'Delete' })) del.mutate(idOf(u)); }} />}
                  </td>
                </tr>))}
              </tbody>
            </table></div>
          )}
        </QueryState>
        <Pagination meta={q.data?.meta} onPage={setPage} />
      </Card>

      <Modal open={!!editing} onClose={close} title={isNew ? 'Add sub-admin' : 'Edit sub-admin'}
        footer={<><Button onClick={close}>Cancel</Button><Button variant="primary" loading={save.isPending} disabled={!f.name.trim() || !f.roleId || (isNew && (!f.email || f.password.length < 10))} onClick={submit}>Save</Button></>}>
        <div className="stack">
          <Field label="Full name" required><Input value={f.name} onChange={(e) => set('name', e.target.value)} maxLength={80} autoFocus /></Field>
          <Field label="Email" required><Input type="email" disabled={!isNew} value={f.email} onChange={(e) => set('email', e.target.value)} /></Field>
          <Field label="Phone"><Input value={f.phone} onChange={(e) => set('phone', e.target.value)} placeholder="9876543210" /></Field>
          {isNew && <Field label="Temporary password" required hint={pwHint}><Input type="text" autoComplete="off" value={f.password} onChange={(e) => set('password', e.target.value)} /></Field>}
          <Field label="Role" required hint={!staffRoles.length ? 'Create a role first (Roles & permissions)' : undefined}>
            <Select value={f.roleId} onChange={(e) => set('roleId', e.target.value)}><option value="">Select a role…</option>{staffRoles.map((r) => <option key={idOf(r)} value={idOf(r)}>{r.name} ({r.permissions.length})</option>)}</Select>
          </Field>
          {!isNew && <Switch checked={f.isActive} onChange={(v) => set('isActive', v)} label="Account enabled" />}
        </div>
      </Modal>

      <Modal open={!!reset} onClose={() => setReset(null)} title={`Reset password · ${reset?.name ?? ''}`}
        footer={<><Button onClick={() => setReset(null)}>Cancel</Button><Button variant="primary" loading={resetPw.isPending} disabled={newPw.length < 10} onClick={() => resetPw.mutate()}>Reset</Button></>}>
        <Field label="New temporary password" hint={pwHint}><Input autoComplete="off" value={newPw} onChange={(e) => setNewPw(e.target.value)} /></Field>
        <p className="muted small">All their sessions are signed out.</p>
      </Modal>
    </>
  );
}
