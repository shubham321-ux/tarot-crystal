import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { api, idOf } from '#lib/api';
import { useAuth } from '#context/AuthContext';
import { useFeedback } from '#context/Feedback';
import { useAction, useList } from '#lib/hooks';
import { dateOnly, money, toLocalInput, toPaise, toRupees } from '#lib/format';
import { Badge, Button, Card, Field, Input, Modal, PageHeader, Pagination, QueryState, Select, Switch, Textarea } from '#components/ui';

const EMPTY = { code: '', description: '', type: 'percent', value: '', minOrder: '', maxDiscount: '', usageLimit: '', perUserLimit: '1', startsAt: '', expiresAt: '', isActive: true };

export default function Coupons() {
  const { can } = useAuth();
  const { confirm } = useFeedback();
  const [page, setPage] = useState(1);
  const q = useList('coupons', '/coupons', { page, limit: 20 });
  const [editing, setEditing] = useState(null);
  const [f, setF] = useState(EMPTY);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const isNew = editing === 'new';
  const close = () => setEditing(null);

  const open = (c) => {
    setEditing(c);
    setF(c === 'new' ? EMPTY : {
      code: c.code, description: c.description ?? '', type: c.type, value: c.type === 'flat' ? toRupees(c.value) : String(c.value),
      minOrder: c.minOrder ? toRupees(c.minOrder) : '', maxDiscount: toRupees(c.maxDiscount), usageLimit: c.usageLimit ?? '', perUserLimit: String(c.perUserLimit),
      startsAt: toLocalInput(c.startsAt), expiresAt: toLocalInput(c.expiresAt), isActive: c.isActive,
    });
  };

  const save = useAction((b) => (isNew ? api.post('/coupons', b) : api.patch(`/coupons/${idOf(editing)}`, b)), { success: 'Coupon saved', invalidate: ['coupons'], onDone: close });
  const del = useAction((id) => api.del(`/coupons/${id}`), { success: 'Coupon deleted', invalidate: ['coupons'] });
  const toggle = useAction(({ id, isActive }) => api.patch(`/coupons/${id}`, { isActive }), { invalidate: ['coupons'] });

  const submit = () => {
    const body = {
      type: f.type, value: f.type === 'flat' ? toPaise(f.value) : Number(f.value), perUserLimit: Number(f.perUserLimit || 1), isActive: f.isActive,
      minOrder: toPaise(f.minOrder) ?? 0,
    };
    if (isNew) body.code = f.code.trim().toUpperCase();
    if (f.description.trim() || !isNew) body.description = f.description.trim();
    if (f.maxDiscount !== '' && f.type === 'percent') body.maxDiscount = toPaise(f.maxDiscount);
    if (f.usageLimit !== '') body.usageLimit = Number(f.usageLimit);
    if (f.startsAt) body.startsAt = new Date(f.startsAt).toISOString();
    if (f.expiresAt) body.expiresAt = new Date(f.expiresAt).toISOString();
    save.mutate(body);
  };

  return (
    <>
      <PageHeader title="Coupons" subtitle="Discount codes for your customers." actions={can('coupon:create') && <Button variant="primary" icon={Plus} onClick={() => open('new')}>New coupon</Button>} />
      <Card flush>
        <QueryState q={q} empty="No coupons yet">
          {(rows) => (
            <div className="table-wrap"><table>
              <thead><tr><th>Code</th><th>Discount</th><th>Min order</th><th>Used</th><th>Valid</th><th>Active</th><th /></tr></thead>
              <tbody>{rows.map((c) => {
                const expired = c.expiresAt && new Date(c.expiresAt) < new Date();
                return (
                  <tr key={idOf(c)}>
                    <td><b>{c.code}</b><div className="muted small">{c.description}</div></td>
                    <td>{c.type === 'percent' ? `${c.value}%${c.maxDiscount ? ` (max ${money(c.maxDiscount)})` : ''}` : money(c.value)}</td>
                    <td>{c.minOrder ? money(c.minOrder) : '—'}</td>
                    <td>{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ''}<div className="muted small">{c.perUserLimit}× per user</div></td>
                    <td className="small">{c.startsAt ? dateOnly(c.startsAt) : 'Now'} → {c.expiresAt ? dateOnly(c.expiresAt) : 'No end'} {expired && <Badge tone="danger">expired</Badge>}</td>
                    <td>{can('coupon:update') ? <Switch checked={c.isActive} onChange={(v) => toggle.mutate({ id: idOf(c), isActive: v })} /> : <Badge>{c.isActive ? 'on' : 'off'}</Badge>}</td>
                    <td className="right nowrap">
                      {can('coupon:update') && <Button size="sm" icon={Pencil} aria-label="Edit" onClick={() => open(c)} />} {can('coupon:delete') && <Button size="sm" variant="danger" icon={Trash2} aria-label="Delete" onClick={async () => { if (await confirm({ title: 'Delete coupon?', message: `${c.code} will stop working. Past orders keep their discount.`, danger: true, confirmText: 'Delete' })) del.mutate(idOf(c)); }} />}
                    </td>
                  </tr>
                );
              })}</tbody>
            </table></div>
          )}
        </QueryState>
        <Pagination meta={q.data?.meta} onPage={setPage} />
      </Card>

      <Modal open={!!editing} onClose={close} wide title={isNew ? 'New coupon' : `Edit ${f.code}`}
        footer={<><Button onClick={close}>Cancel</Button><Button variant="primary" loading={save.isPending} disabled={(isNew && f.code.trim().length < 3) || !f.value} onClick={submit}>Save</Button></>}>
        <div className="grid g2">
          <Field label="Code" required hint="3-30 letters, numbers, - or _"><Input disabled={!isNew} value={f.code} onChange={(e) => set('code', e.target.value.toUpperCase())} maxLength={30} /></Field>
          <Field label="Type"><Select value={f.type} onChange={(e) => set('type', e.target.value)}><option value="percent">Percentage off</option><option value="flat">Flat amount off</option></Select></Field>
          <Field label={f.type === 'percent' ? 'Percent (1-100)' : 'Amount (₹)'} required><Input type="number" min="1" max={f.type === 'percent' ? 100 : undefined} step={f.type === 'percent' ? 1 : 0.01} value={f.value} onChange={(e) => set('value', e.target.value)} /></Field>
          <Field label="Max discount (₹)" hint="Only for percentage coupons"><Input type="number" min="0" step="0.01" disabled={f.type !== 'percent'} value={f.maxDiscount} onChange={(e) => set('maxDiscount', e.target.value)} /></Field>
          <Field label="Minimum order (₹)"><Input type="number" min="0" step="0.01" value={f.minOrder} onChange={(e) => set('minOrder', e.target.value)} /></Field>
          <Field label="Uses per customer"><Input type="number" min="1" value={f.perUserLimit} onChange={(e) => set('perUserLimit', e.target.value)} /></Field>
          <Field label="Total usage limit" hint="Empty = unlimited"><Input type="number" min="1" value={f.usageLimit} onChange={(e) => set('usageLimit', e.target.value)} /></Field>
          <div />
          <Field label="Starts"><Input type="datetime-local" value={f.startsAt} onChange={(e) => set('startsAt', e.target.value)} /></Field>
          <Field label="Expires"><Input type="datetime-local" value={f.expiresAt} onChange={(e) => set('expiresAt', e.target.value)} /></Field>
          <Field label="Description" className="span2"><Textarea rows={2} maxLength={200} value={f.description} onChange={(e) => set('description', e.target.value)} /></Field>
          <Switch checked={f.isActive} onChange={(v) => set('isActive', v)} label="Active" />
        </div>
      </Modal>
    </>
  );
}
