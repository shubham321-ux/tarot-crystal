import { useState } from 'react';
import { Link } from 'react-router-dom';
import { IndianRupee, ShoppingBag, Truck, AlertTriangle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api, idOf } from '#lib/api';
import { useAuth } from '#context/AuthContext';
import { useList } from '#lib/hooks';
import { money, dateTime } from '#lib/format';
import { STATUS_TONE } from '#lib/constants';
import { Badge, Card, Empty, ErrorBox, Loading, PageHeader, Select, Stat } from '#components/ui';

function RevenueChart({ daily }) {
  if (!daily.length) return <Empty text="No paid orders in this period" />;
  const W = 600, H = 190, pad = 24;
  const max = Math.max(...daily.map((d) => d.revenue), 1);
  const bw = Math.max(4, (W - pad * 2) / daily.length - 4);
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Revenue per day">
      {daily.map((d, i) => {
        const h = Math.max(2, (d.revenue / max) * (H - pad * 2));
        const x = pad + i * ((W - pad * 2) / daily.length);
        return <rect key={d.date} x={x} y={H - pad - h} width={bw} height={h} rx="3"><title>{`${d.date}: ${money(d.revenue)} (${d.orders} orders)`}</title></rect>;
      })}
      <text x={pad} y={H - 6}>{daily[0].date}</text>
      <text x={W - pad} y={H - 6} textAnchor="end">{daily.at(-1).date}</text>
      <text x={pad} y={12}>{money(max)}</text>
    </svg>
  );
}

export default function Dashboard() {
  const { can, user } = useAuth();
  const [days, setDays] = useState(30);
  const allowed = can('order:read');
  const stats = useQuery({ queryKey: ['stats', days], queryFn: () => api.get('/orders/stats', { days }), enabled: allowed });
  const recent = useList('orders', '/orders', { page: 1, limit: 6 }, { enabled: allowed });

  if (!allowed) {
    return <><PageHeader title={`Hello, ${user.name.split(' ')[0]} 👋`} subtitle="Use the menu to open the areas you have access to." /></>;
  }
  const s = stats.data?.data;
  const totalByStatus = s ? Object.values(s.byStatus).reduce((a, b) => a + b, 0) || 1 : 1;

  return (
    <>
      <PageHeader
        title={`Hello, ${user.name.split(' ')[0]} 👋`} subtitle="Here is what's happening in your shop."
        actions={<Select value={days} onChange={(e) => setDays(Number(e.target.value))} style={{ width: 160 }} aria-label="Period">
          {[7, 30, 90, 365].map((d) => <option key={d} value={d}>Last {d} days</option>)}</Select>}
      />
      {stats.isPending ? <Card><Loading /></Card> : stats.isError ? <Card><ErrorBox error={stats.error} onRetry={stats.refetch} /></Card> : (
        <div className="stack" style={{ gap: 16 }}>
          <div className="grid g4">
            <Stat icon={IndianRupee} tone="success" label="Revenue (paid)" value={money(s.revenue)} />
            <Stat icon={ShoppingBag} label="Paid orders" value={s.paidOrders} />
            <Stat icon={Truck} tone="info" label="Awaiting shipment" value={s.awaitingShipment} />
            <Stat icon={AlertTriangle} tone={s.lowStockProducts ? 'warning' : 'success'} label="Low-stock products" value={s.lowStockProducts} />
          </div>

          <div className="split">
            <Card title="Revenue per day"><RevenueChart daily={s.daily} /></Card>
            <Card title="Orders by status">
              {Object.keys(s.byStatus).length === 0 ? <Empty text="No orders yet" /> : Object.entries(s.byStatus).map(([k, v]) => (
                <div className="bar-row" key={k}>
                  <span style={{ width: 120 }}><Badge tone={STATUS_TONE[k]}>{k}</Badge></span>
                  <div className="bar"><i style={{ width: `${(v / totalByStatus) * 100}%` }} /></div>
                  <b>{v}</b>
                </div>
              ))}
            </Card>
          </div>

          <div className="split">
            <Card title="Recent orders" actions={<Link to="/orders">View all</Link>} flush>
              {recent.isPending ? <Loading /> : !recent.data?.data.length ? <Empty text="No orders yet" /> : (
                <div className="table-wrap"><table><tbody>
                  {recent.data.data.map((o) => (
                    <tr key={idOf(o)}>
                      <td><Link to={`/orders/${idOf(o)}`}>{o.orderNumber}</Link><div className="muted small">{dateTime(o.createdAt)}</div></td>
                      <td>{o.user?.name ?? '—'}</td><td className="right"><b>{money(o.pricing.total)}</b></td>
                      <td><Badge tone={STATUS_TONE[o.status]}>{o.status}</Badge></td>
                    </tr>
                  ))}
                </tbody></table></div>
              )}
            </Card>
            <Card title="Top products" flush>
              {!s.topProducts.length ? <Empty text="No sales yet" /> : (
                <div className="table-wrap"><table><tbody>
                  {s.topProducts.map((p) => (
                    <tr key={p.productId}><td>{p.name}</td><td className="right muted">{p.units} sold</td><td className="right"><b>{money(p.revenue)}</b></td></tr>
                  ))}
                </tbody></table></div>
              )}
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
