import { useState } from 'react';
import { Lock, Pencil, Plus, Trash2 } from 'lucide-react';
import { api, idOf } from '#lib/api';
import { useAuth } from '#context/AuthContext';
import { useFeedback } from '#context/Feedback';
import { useAction, useList } from '#lib/hooks';
import { Badge, Button, Card, Field, Input, Modal, PageHeader, QueryState, Textarea } from '#components/ui';

export default function Roles() {
  const { can } = useAuth();
  const { confirm } = useFeedback();
  const q = useList('roles', '/roles');
  const perms = useList('permissions', '/roles/permissions'); // only what YOU may grant
  const groups = perms.data?.data ?? {};

  const [editing, setEditing] = useState(null);
  const [f, setF] = useState({ name: '', description: '', permissions: [] });
  const isNew = editing === 'new';
  const close = () => setEditing(null);
  const open = (r) => { setEditing(r); setF(r === 'new' ? { name: '', description: '', permissions: [] } : { name: r.name, description: r.description ?? '', permissions: r.permissions }); };

  const save = useAction((b) => (isNew ? api.post('/roles', b) : api.patch(`/roles/${idOf(editing)}`, b)), { success: 'Role saved', invalidate: ['roles', 'subadmins'], onDone: close });
  const del = useAction((id) => api.del(`/roles/${id}`), { success: 'Role deleted', invalidate: ['roles'] });

  const has = (p) => f.permissions.includes(p);
  const toggle = (p) => setF((s) => ({ ...s, permissions: has(p) ? s.permissions.filter((x) => x !== p) : [...s.permissions, p] }));
  const toggleGroup = (res, actions) => {
    const all = actions.map((a) => `${res}:${a}`);
    const every = all.every(has);
    setF((s) => ({ ...s, permissions: every ? s.permissions.filter((p) => !all.includes(p)) : [...new Set([...s.permissions, ...all])] }));
  };
  const submit = () => save.mutate({ name: f.name.trim(), description: f.description.trim() || undefined, permissions: f.permissions });

  return (
    <>
      <PageHeader title="Roles & permissions" subtitle="A role is a bundle of permissions. Give it to sub-admins." actions={can('role:create') && <Button variant="primary" icon={Plus} onClick={() => open('new')}>New role</Button>} />
      <Card flush>
        <QueryState q={q} empty="No roles">
          {(rows) => (
            <div className="table-wrap"><table>
              <thead><tr><th>Role</th><th>Permissions</th><th>Type</th><th /></tr></thead>
              <tbody>{rows.map((r) => (
                <tr key={idOf(r)}>
                  <td><b>{r.name}</b><div className="muted small">{r.description}</div></td>
                  <td style={{ maxWidth: 460 }}>{r.permissions.includes('*') ? <Badge tone="success">full access</Badge> : r.permissions.length === 0 ? <span className="muted">none</span> : <div className="row wrap" style={{ gap: 4 }}>{r.permissions.map((p) => <Badge key={p}>{p}</Badge>)}</div>}</td>
                  <td>{r.isSystem ? <Badge tone="info"><Lock size={11} /> system</Badge> : <Badge>custom</Badge>}</td>
                  <td className="right nowrap">{!r.isSystem && <>
                    {can('role:update') && <Button size="sm" icon={Pencil} aria-label="Edit" onClick={() => open(r)} />} {can('role:delete') && <Button size="sm" variant="danger" icon={Trash2} aria-label="Delete" onClick={async () => { if (await confirm({ title: 'Delete role?', message: 'Roles assigned to users cannot be deleted.', danger: true, confirmText: 'Delete' })) del.mutate(idOf(r)); }} />}</>}</td>
                </tr>))}
              </tbody>
            </table></div>
          )}
        </QueryState>
      </Card>

      <Modal open={!!editing} onClose={close} wide title={isNew ? 'New role' : `Edit role · ${editing?.name ?? ''}`}
        footer={<><span className="muted small spacer">{f.permissions.length} permission(s)</span><Button onClick={close}>Cancel</Button><Button variant="primary" loading={save.isPending} disabled={f.name.trim().length < 2} onClick={submit}>Save role</Button></>}>
        <div className="stack">
          <div className="grid g2">
            <Field label="Role name" required><Input value={f.name} maxLength={50} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Inventory Manager" autoFocus /></Field>
            <Field label="Description"><Textarea rows={1} maxLength={200} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
          </div>
          <div className="muted small">You can only grant permissions you hold yourself.</div>
          <div className="perm-grid">
            {Object.entries(groups).map(([res, actions]) => (
              <div className="perm-box" key={res}>
                <label style={{ fontWeight: 700 }}><input type="checkbox" checked={actions.every((a) => has(`${res}:${a}`))} onChange={() => toggleGroup(res, actions)} />{res}</label>
                {actions.map((a) => <label key={a}><input type="checkbox" checked={has(`${res}:${a}`)} onChange={() => toggle(`${res}:${a}`)} />{a}</label>)}
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </>
  );
}
