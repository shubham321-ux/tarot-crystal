import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { api, idOf } from '#lib/api';
import { useAuth } from '#context/AuthContext';
import { useFeedback } from '#context/Feedback';
import { useAction, useList } from '#lib/hooks';
import ImagePicker from '#components/ImagePicker';
import { Badge, Button, Card, Field, Input, Modal, PageHeader, QueryState, Select, Switch, Textarea } from '#components/ui';

const EMPTY = { name: '', description: '', parentId: '', sortOrder: '0', isActive: true, image: [] };

export default function Categories() {
  const { can } = useAuth();
  const { confirm } = useFeedback();
  const q = useList('categories', '/categories/admin/all');
  const [editing, setEditing] = useState(null); // null | 'new' | category
  const [f, setF] = useState(EMPTY);
  const [imageChanged, setImageChanged] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const close = () => setEditing(null);
  const isNew = editing === 'new';

  const open = (c) => {
    setImageChanged(false);
    setEditing(c);
    setF(c === 'new' ? EMPTY : { name: c.name, description: c.description ?? '', parentId: c.parent ?? '', sortOrder: String(c.sortOrder), isActive: c.isActive, image: c.image?.url ? [{ url: c.image.url, key: c.image.key }] : [] });
  };

  const save = useAction((body) => (isNew ? api.post('/categories', body) : api.patch(`/categories/${idOf(editing)}`, body)), { success: 'Category saved', invalidate: ['categories'], onDone: close });
  const del = useAction((id) => api.del(`/categories/${id}`), { success: 'Category deleted', invalidate: ['categories'] });

  const submit = () => {
    const body = { name: f.name.trim(), sortOrder: Number(f.sortOrder || 0), isActive: f.isActive };
    if (isNew || f.description.trim()) body.description = f.description.trim();
    if (!isNew && !f.description.trim()) body.description = '';
    if (f.parentId) body.parentId = f.parentId; else if (!isNew) body.parentId = null;
    if (isNew) { if (f.image[0]?.mediaId) body.imageId = f.image[0].mediaId; }
    else if (imageChanged) body.imageId = f.image[0]?.mediaId ?? null;
    save.mutate(body);
  };

  const all = q.data?.data ?? [];
  const nameOf = (id) => all.find((c) => idOf(c) === id)?.name;
  const parents = all.filter((c) => !c.parent && idOf(c) !== idOf(editing ?? {}));

  return (
    <>
      <PageHeader title="Categories" subtitle="Organise products. One level of sub-categories is supported." actions={can('category:create') && <Button variant="primary" icon={Plus} onClick={() => open('new')}>New category</Button>} />
      <Card flush>
        <QueryState q={q} empty="No categories yet">
          {(rows) => (
            <div className="table-wrap"><table>
              <thead><tr><th>Category</th><th>Parent</th><th>Order</th><th>Status</th><th /></tr></thead>
              <tbody>{rows.map((c) => (
                <tr key={idOf(c)}>
                  <td><div className="row">{c.image?.url ? <img className="thumb" src={c.image.url} alt="" /> : <div className="thumb" />}<div><b>{c.name}</b><div className="muted small">/{c.slug}</div></div></div></td>
                  <td>{c.parent ? nameOf(c.parent) ?? '—' : <span className="muted">—</span>}</td><td>{c.sortOrder}</td>
                  <td>{c.isActive ? <Badge tone="success">active</Badge> : <Badge>hidden</Badge>}</td>
                  <td className="right nowrap">
                    {can('category:update') && <Button size="sm" icon={Pencil} aria-label="Edit" onClick={() => open(c)} />} {can('category:delete') && <Button size="sm" variant="danger" icon={Trash2} aria-label="Delete" onClick={async () => { if (await confirm({ title: 'Delete category?', message: `"${c.name}" will be deleted. Categories that still contain products cannot be deleted.`, danger: true, confirmText: 'Delete' })) del.mutate(idOf(c)); }} />}
                  </td>
                </tr>))}
              </tbody>
            </table></div>
          )}
        </QueryState>
      </Card>

      <Modal open={!!editing} onClose={close} title={isNew ? 'New category' : 'Edit category'}
        footer={<><Button onClick={close}>Cancel</Button><Button variant="primary" disabled={f.name.trim().length < 2} loading={save.isPending} onClick={submit}>Save</Button></>}>
        <div className="stack">
          <Field label="Name" required><Input value={f.name} maxLength={80} onChange={(e) => set('name', e.target.value)} autoFocus /></Field>
          <Field label="Description"><Textarea rows={3} maxLength={500} value={f.description} onChange={(e) => set('description', e.target.value)} /></Field>
          <div className="grid g2">
            <Field label="Parent category"><Select value={f.parentId} onChange={(e) => set('parentId', e.target.value)}><option value="">None (top level)</option>{parents.map((c) => <option key={idOf(c)} value={idOf(c)}>{c.name}</option>)}</Select></Field>
            <Field label="Sort order"><Input type="number" min="0" value={f.sortOrder} onChange={(e) => set('sortOrder', e.target.value)} /></Field>
          </div>
          <Field label="Image"><ImagePicker value={f.image} max={1} withAlt={false} folder="general" onChange={(v) => { set('image', v); setImageChanged(true); }} /></Field>
          <Switch checked={f.isActive} onChange={(v) => set('isActive', v)} label="Visible in the shop" />
        </div>
      </Modal>
    </>
  );
}
