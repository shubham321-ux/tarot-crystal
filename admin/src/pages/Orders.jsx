import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { idOf } from '#lib/api';
import { useList } from '#lib/hooks';
import { money, dateTime, label } from '#lib/format';
import { ORDER_STATUSES, PAYMENT_STATUSES, STATUS_TONE } from '#lib/constants';
import { Badge, Card, Input, PageHeader, Pagination, QueryState, Select } from '#components/ui';

export default function Orders() {
  const [f, setF] = useState({ page: 1, limit: 20, status: '', paymentStatus: '', orderNumber: '', from: '', to: '' });
  const set = (k, v) => setF((p) => ({ ...p, [k]: v, page: 1 }));
  const q = useList('orders', '/orders', {
    ...f, orderNumber: f.orderNumber.trim().toUpperCase() || undefined,
    from: f.from ? new Date(f.from).toISOString() : undefined,
    to: f.to ? new Date(`${f.to}T23:59:59`).toISOString() : undefined,
  });

  return (
    <>
      <PageHeader title="Orders" subtitle="Track, confirm, ship and refund customer orders." />
      <Card flush>
        <div className="filters">
          <div className="search"><Search size={16} /><Input placeholder="Order number e.g. TC-2026…" value={f.orderNumber} onChange={(e) => set('orderNumber', e.target.value)} /></div>
          <Select value={f.status} onChange={(e) => set('status', e.target.value)} aria-label="Order status">
            <option value="">All statuses</option>{ORDER_STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}</Select>
          <Select value={f.paymentStatus} onChange={(e) => set('paymentStatus', e.target.value)} aria-label="Payment status">
            <option value="">All payments</option>{PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}</Select>
          <Input type="date" value={f.from} onChange={(e) => set('from', e.target.value)} aria-label="From date" />
          <Input type="date" value={f.to} onChange={(e) => set('to', e.target.value)} aria-label="To date" />
        </div>
        <QueryState q={q} empty="No orders match these filters">
          {(rows) => (
            <div className="table-wrap"><table>
              <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Payment</th><th>Status</th><th className="right">Total</th></tr></thead>
              <tbody>
                {rows.map((o) => (
                  <tr key={idOf(o)}>
                    <td><Link to={`/orders/${idOf(o)}`}><b>{o.orderNumber}</b></Link><div className="muted small">{dateTime(o.createdAt)}</div></td>
                    <td>{o.user?.name ?? '—'}<div className="muted small">{o.user?.email}</div></td>
                    <td>{o.items.reduce((n, i) => n + i.quantity, 0)}</td>
                    <td><div className="small" style={{ textTransform: 'uppercase' }}>{o.payment.method}</div><Badge tone={STATUS_TONE[o.payment.status]}>{o.payment.status}</Badge></td>
                    <td><Badge tone={STATUS_TONE[o.status]}>{o.status}</Badge></td>
                    <td className="right"><b>{money(o.pricing.total)}</b></td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
        </QueryState>
        <Pagination meta={q.data?.meta} onPage={(p) => setF((x) => ({ ...x, page: p }))} />
      </Card>
    </>
  );
}
