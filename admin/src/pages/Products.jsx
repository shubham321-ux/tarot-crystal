import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, Search, Trash2, Boxes } from 'lucide-react';
import { api, idOf } from '#lib/api';
import { useAuth } from '#context/AuthContext';
import { useFeedback } from '#context/Feedback';
import { useAction, useList } from '#lib/hooks';
import { money } from '#lib/format';
import { Badge, Button, Card, Field, Input, Modal, PageHeader, Pagination, QueryState, Select, Switch } from '#components/ui';

function StockModal({ product, onClose }) {
  const [mode, setMode] = useState('delta');
  const [val, setVal] = useState('');
  const m = useAction((body) => api.patch(`/products/${idOf(product)}/stock`, body), { success: 'Stock updated', invalidate: ['products'], onDone: onClose });
  const n = Number(val);
  const valid = val !== '' && Number.isInteger(n) && (mode === 'delta' || n >= 0);
  return (
    <Modal open={!!product} onClose={onClose} title={`Stock · ${product?.name ?? ''}`}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!valid} loading={m.isPending} onClick={() => m.mutate(mode === 'set' ? { set: n } : { delta: n })}>Update</Button></>}>
      <div className="stack">
        <div className="muted">Current stock: <b>{product?.stock}</b></div>
        <Select value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="delta">Add / remove (e.g. 5 or -2)</option><option value="set">Set exact quantity</option>
        </Select>
        <Field label={mode === 'set' ? 'New quantity' : 'Change by'}><Input type="number" step="1" value={val} onChange={(e) => setVal(e.target.value)} autoFocus /></Field>
      </div>
    </Modal>
  );
}

export default function Products() {
  const { can } = useAuth();
  const { confirm } = useFeedback();
  const [f, setF] = useState({ page: 1, limit: 20, q: '', categoryId: '', isActive: '', lowStock: false });
  const [stockFor, setStockFor] = useState(null);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v, page: 1 }));
  const q = useList('products', '/products/admin/list', { ...f, lowStock: f.lowStock || undefined, q: f.q.trim() || undefined });
  const cats = useList('categories', '/categories');
  const del = useAction((id) => api.del(`/products/${id}`), { success: 'Product deleted', invalidate: ['products', 'stats'] });

  return (
    <>
      <PageHeader title="Products" subtitle="Your crystal catalog." actions={can('product:create') && <Link className="btn btn-primary" to="/products/new"><Plus size={16} />New product</Link>} />
      <Card flush>
        <div className="filters">
          <div className="search"><Search size={16} /><Input placeholder="Search name, tag…" value={f.q} onChange={(e) => set('q', e.target.value)} /></div>
          <Select value={f.categoryId} onChange={(e) => set('categoryId', e.target.value)} aria-label="Category">
            <option value="">All categories</option>{cats.data?.data.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
          <Select value={f.isActive} onChange={(e) => set('isActive', e.target.value)} aria-label="Visibility">
            <option value="">Any visibility</option><option value="true">Visible</option><option value="false">Hidden</option></Select>
          <div className="row"><Switch checked={f.lowStock} onChange={(v) => set('lowStock', v)} label="Low stock only" /></div>
        </div>
        <QueryState q={q} empty="No products found">
          {(rows) => (
            <div className="table-wrap"><table>
              <thead><tr><th>Product</th><th>Category</th><th className="right">Price</th><th className="right">Stock</th><th>Status</th><th /></tr></thead>
              <tbody>{rows.map((p) => {
                const low = p.stock <= p.lowStockThreshold;
                return (
                  <tr key={idOf(p)}>
                    <td><div className="row">{p.images?.[0] ? <img className="thumb" src={p.images[0].url} alt="" /> : <div className="thumb" />}<div><b>{p.name}</b><div className="muted small">{p.sku || '—'} · ★ {p.ratingAverage} ({p.ratingCount})</div></div></div></td>
                    <td>{p.category?.name ?? '—'}</td>
                    <td className="right"><b>{money(p.price)}</b>{p.compareAtPrice && <div className="muted small" style={{ textDecoration: 'line-through' }}>{money(p.compareAtPrice)}</div>}</td>
                    <td className="right"><Badge tone={p.stock === 0 ? 'danger' : low ? 'warning' : 'success'}>{p.stock}</Badge></td>
                    <td>{p.isActive ? <Badge tone="success">visible</Badge> : <Badge>hidden</Badge>} {p.isFeatured && <Badge tone="primary">featured</Badge>}</td>
                    <td className="right nowrap">
                      {can('product:update') && <><Button size="sm" icon={Boxes} title="Adjust stock" onClick={() => setStockFor(p)} aria-label="Adjust stock" /> <Link className="btn btn-sm btn-icon" to={`/products/${idOf(p)}`} aria-label="Edit"><Pencil size={15} /></Link> </>}
                      {can('product:delete') && <Button size="sm" variant="danger" icon={Trash2} aria-label="Delete" onClick={async () => { if (await confirm({ title: 'Delete product?', message: `"${p.name}" will be removed from the shop. Past orders are not affected.`, danger: true, confirmText: 'Delete' })) del.mutate(idOf(p)); }} />}
                    </td>
                  </tr>
                );
              })}</tbody>
            </table></div>
          )}
        </QueryState>
        <Pagination meta={q.data?.meta} onPage={(p) => setF((x) => ({ ...x, page: p }))} />
      </Card>
      {stockFor && <StockModal product={stockFor} onClose={() => setStockFor(null)} />}
    </>
  );
}
