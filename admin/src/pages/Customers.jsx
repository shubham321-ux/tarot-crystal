import { useState } from 'react';
import { api, idOf } from '#lib/api';
import { useAuth } from '#context/AuthContext';
import { useFeedback } from '#context/Feedback';
import { useAction, useList } from '#lib/hooks';
import { dateOnly, dateTime } from '#lib/format';
import { Badge, Button, Card, PageHeader, Pagination, QueryState, Select } from '#components/ui';

export default function Customers() {
  const { can } = useAuth();
  const { confirm } = useFeedback();
  const [f, setF] = useState({ page: 1, limit: 20, isActive: '' });
  const q = useList('customers', '/users', f);
  const status = useAction(({ id, isActive }) => api.patch(`/users/${id}/status`, { isActive }), { success: 'Customer updated', invalidate: ['customers'] });

  return (
    <>
      <PageHeader title="Customers" subtitle="People who registered in your shop." />
      <Card flush>
        <div className="filters">
          <Select value={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.value, page: 1 })} aria-label="Status"><option value="">All customers</option><option value="true">Active</option><option value="false">Blocked</option></Select>
        </div>
        <QueryState q={q} empty="No customers yet">
          {(rows) => (
            <div className="table-wrap"><table>
              <thead><tr><th>Name</th><th>Phone</th><th>Joined</th><th>Last login</th><th>Status</th><th /></tr></thead>
              <tbody>{rows.map((u) => (
                <tr key={idOf(u)}>
                  <td><b>{u.name}</b><div className="muted small">{u.email}</div></td><td>{u.phone || '—'}</td><td>{dateOnly(u.createdAt)}</td><td>{dateTime(u.lastLoginAt)}</td>
                  <td>{u.isActive ? <Badge tone="success">active</Badge> : <Badge tone="danger">blocked</Badge>}</td>
                  <td className="right">{can('user:update') && (
                    <Button size="sm" variant={u.isActive ? 'danger' : undefined} onClick={async () => {
                      if (!u.isActive || await confirm({ title: 'Block this customer?', message: `${u.name} will be signed out and unable to log in.`, danger: true, confirmText: 'Block' })) status.mutate({ id: idOf(u), isActive: !u.isActive });
                    }}>{u.isActive ? 'Block' : 'Unblock'}</Button>)}</td>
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
