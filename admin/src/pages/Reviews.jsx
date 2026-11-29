import { useState } from 'react';
import { Eye, EyeOff, Trash2 } from 'lucide-react';
import { api, idOf } from '#lib/api';
import { useAuth } from '#context/AuthContext';
import { useFeedback } from '#context/Feedback';
import { useAction, useList } from '#lib/hooks';
import { dateOnly } from '#lib/format';
import { Badge, Button, Card, PageHeader, Pagination, QueryState, Select, Stars } from '#components/ui';

export default function Reviews() {
  const { can } = useAuth();
  const { confirm } = useFeedback();
  const [f, setF] = useState({ page: 1, limit: 20, isVisible: '' });
  const q = useList('reviews', '/reviews', f);
  const vis = useAction(({ id, isVisible }) => api.patch(`/reviews/${id}/visibility`, { isVisible }), { success: 'Review updated', invalidate: ['reviews', 'products'] });
  const del = useAction((id) => api.del(`/reviews/${id}`), { success: 'Review deleted', invalidate: ['reviews', 'products'] });

  return (
    <>
      <PageHeader title="Reviews" subtitle="Verified-purchase reviews. Hide anything inappropriate." />
      <Card flush>
        <div className="filters">
          <Select value={f.isVisible} onChange={(e) => setF({ ...f, isVisible: e.target.value, page: 1 })} aria-label="Visibility">
            <option value="">All reviews</option><option value="true">Visible</option><option value="false">Hidden</option></Select>
        </div>
        <QueryState q={q} empty="No reviews yet">
          {(rows) => (
            <div className="table-wrap"><table>
              <thead><tr><th>Product</th><th>Customer</th><th>Review</th><th>Status</th><th /></tr></thead>
              <tbody>{rows.map((r) => (
                <tr key={idOf(r)}>
                  <td style={{ minWidth: 160 }}><b>{r.product?.name ?? '—'}</b></td>
                  <td>{r.user?.name}<div className="muted small">{r.user?.email}</div><div className="muted small">{dateOnly(r.createdAt)}</div></td>
                  <td style={{ minWidth: 260, maxWidth: 420 }}><Stars n={r.rating} />{r.title && <div><b>{r.title}</b></div>}<div className="muted" style={{ whiteSpace: 'pre-wrap' }}>{r.comment}</div></td>
                  <td>{r.isVisible ? <Badge tone="success">visible</Badge> : <Badge tone="danger">hidden</Badge>}</td>
                  <td className="right nowrap">
                    {can('review:update') && <Button size="sm" icon={r.isVisible ? EyeOff : Eye} onClick={() => vis.mutate({ id: idOf(r), isVisible: !r.isVisible })}>{r.isVisible ? 'Hide' : 'Show'}</Button>}{' '}
                    {can('review:delete') && <Button size="sm" variant="danger" icon={Trash2} aria-label="Delete" onClick={async () => { if (await confirm({ title: 'Delete review?', message: 'This cannot be undone.', danger: true, confirmText: 'Delete' })) del.mutate(idOf(r)); }} />}
                  </td>
                </tr>))}
              </tbody>
            </table></div>
          )}
        </QueryState>
        <Pagination meta={q.data?.meta} onPage={(p) => setF({ ...f, page: p })} />
      </Card>
    </>
  );
}
