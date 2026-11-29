import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, RotateCcw, Truck } from 'lucide-react';
import { api, idOf } from '#lib/api';
import { useAuth } from '#context/AuthContext';
import { useFeedback } from '#context/Feedback';
import { useAction } from '#lib/hooks';
import { money, dateTime, label } from '#lib/format';
import { STATUS_TONE, TRANSITIONS } from '#lib/constants';
import { Badge, Button, Card, ErrorBox, Field, Input, Loading, Modal, PageHeader, Switch, Textarea } from '#components/ui';

export default function OrderDetail() {
  const { id } = useParams();
  const { can } = useAuth();
  const { confirm } = useFeedback();
  const q = useQuery({ queryKey: ['order', id], queryFn: () => api.get(`/orders/${id}`) });
  const [next, setNext] = useState(null); // status being applied
  const [form, setForm] = useState({ note: '', carrier: '', trackingNumber: '', trackingUrl: '', restock: false });

  const done = () => { setNext(null); };
  const update = useAction((body) => api.patch(`/orders/${id}/status`, body), { success: 'Order updated', invalidate: ['order', 'orders', 'stats', 'products'], onDone: done });
  const refund = useAction((reason) => api.post(`/orders/${id}/refund`, { reason }), { success: 'Refund requested', invalidate: ['order', 'orders', 'stats'] });

  if (q.isPending) return <Card><Loading /></Card>;
  if (q.isError) return <Card><ErrorBox error={q.error} onRetry={q.refetch} /></Card>;
  const o = q.data.data;
  const nextStatuses = can('order:update') ? TRANSITIONS[o.status] ?? [] : [];
  const canRefund = can('order:refund') && o.payment.method === 'razorpay' && ['paid', 'refund_pending'].includes(o.payment.status) && !o.payment.refundId;

  const start = async (status) => {
    if (status === 'cancelled') {
      const msg = o.payment.status === 'paid' ? 'The customer has paid online, so a refund will be issued automatically.' : 'Stock will be released back to the shop.';
      if (!(await confirm({ title: 'Cancel this order?', message: msg, danger: true, confirmText: 'Cancel order' }))) return;
    }
    setForm({ note: '', carrier: '', trackingNumber: '', trackingUrl: '', restock: false });
    setNext(status);
  };

  const submit = () => {
    const body = { status: next };
    if (form.note.trim()) body.note = form.note.trim();
    if (next === 'shipped' && form.carrier && form.trackingNumber) {
      body.shipment = { carrier: form.carrier.trim(), trackingNumber: form.trackingNumber.trim(), ...(form.trackingUrl && { trackingUrl: form.trackingUrl.trim() }) };
    }
    if (next === 'returned') body.restock = form.restock;
    update.mutate(body);
  };

  const a = o.shippingAddress;
  return (
    <>
      <PageHeader
        title={<span className="row wrap">{o.orderNumber} <Badge tone={STATUS_TONE[o.status]}>{o.status}</Badge></span>}
        subtitle={`Placed ${dateTime(o.createdAt)}`}
        actions={<Link to="/orders" className="btn"><ArrowLeft size={16} />Back to orders</Link>}
      />
      <div className="split">
        <div className="stack">
          <Card title="Items" flush>
            <div className="table-wrap"><table>
              <thead><tr><th>Product</th><th className="right">Price</th><th className="right">Qty</th><th className="right">Total</th></tr></thead>
              <tbody>{o.items.map((i, n) => (
                <tr key={n}>
                  <td><div className="row">{i.image && <img className="thumb" src={i.image} alt="" />}<div><b>{i.name}</b><div className="muted small">{i.sku}</div></div></div></td>
                  <td className="right">{money(i.unitPrice)}</td><td className="right">{i.quantity}</td><td className="right"><b>{money(i.lineTotal)}</b></td>
                </tr>))}
              </tbody>
            </table></div>
          </Card>
          <Card title="Timeline">
            <ul className="timeline">
              {[...o.statusHistory].reverse().map((h, n) => (
                <li key={n}><div className="row"><Badge tone={STATUS_TONE[h.status]}>{h.status}</Badge><span className="muted small">{dateTime(h.at)}</span></div>{h.note && <div className="small" style={{ marginTop: 4 }}>{h.note}</div>}</li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="stack">
          {(nextStatuses.length > 0 || canRefund) && (
            <Card title="Actions">
              <div className="stack" style={{ gap: 10 }}>
                {nextStatuses.map((s) => <Button key={s} variant={s === 'cancelled' ? 'danger' : 'primary'} icon={s === 'shipped' ? Truck : undefined} onClick={() => start(s)}>Mark as {label(s)}</Button>)}
                {canRefund && <Button icon={RotateCcw} loading={refund.isPending} onClick={async () => { if (await confirm({ title: 'Refund payment?', message: `${money(o.pricing.total)} will be refunded to the customer via Razorpay.`, danger: true, confirmText: 'Refund' })) refund.mutate(); }}>Refund {money(o.pricing.total)}</Button>}
              </div>
            </Card>
          )}
          <Card title="Customer">
            <dl className="kv">
              <dt>Name</dt><dd>{o.user?.name}</dd><dt>Email</dt><dd>{o.user?.email}</dd><dt>Phone</dt><dd>{a.phone}</dd>
              {o.customerNote && <><dt>Note</dt><dd>{o.customerNote}</dd></>}
            </dl>
          </Card>
          <Card title="Shipping address">
            <div>{a.fullName}<br />{a.line1}{a.line2 && <>, {a.line2}</>}{a.landmark && <><br />Landmark: {a.landmark}</>}<br />{a.city}, {a.state} {a.postalCode}<br />{a.country}</div>
            {o.shipment?.trackingNumber && <dl className="kv" style={{ marginTop: 12 }}><dt>Carrier</dt><dd>{o.shipment.carrier}</dd><dt>Tracking</dt><dd>{o.shipment.trackingUrl ? <a href={o.shipment.trackingUrl} target="_blank" rel="noreferrer noopener">{o.shipment.trackingNumber}</a> : o.shipment.trackingNumber}</dd></dl>}
          </Card>
          <Card title="Payment">
            <dl className="kv">
              <dt>Method</dt><dd style={{ textTransform: 'uppercase' }}>{o.payment.method}</dd>
              <dt>Status</dt><dd><Badge tone={STATUS_TONE[o.payment.status]}>{o.payment.status}</Badge></dd>
              {o.payment.paidAt && <><dt>Paid at</dt><dd>{dateTime(o.payment.paidAt)}</dd></>}
              {o.payment.providerPaymentId && <><dt>Payment ID</dt><dd><code>{o.payment.providerPaymentId}</code></dd></>}
              {o.payment.refundId && <><dt>Refund</dt><dd><code>{o.payment.refundId}</code> {money(o.payment.refundedAmount)}</dd></>}
              {o.payment.lastError && <><dt>Issue</dt><dd style={{ color: 'var(--danger)' }}>{o.payment.lastError}</dd></>}
            </dl>
            <hr style={{ border: 0, borderTop: '1px solid var(--border)', margin: '14px 0' }} />
            <dl className="kv" style={{ gridTemplateColumns: '1fr auto' }}>
              <dt>Subtotal</dt><dd className="right">{money(o.pricing.subtotal)}</dd>
              {o.pricing.discount > 0 && <><dt>Discount {o.coupon?.code && <code>{o.coupon.code}</code>}</dt><dd className="right">−{money(o.pricing.discount)}</dd></>}
              <dt>Shipping</dt><dd className="right">{money(o.pricing.shipping)}</dd>
              {o.pricing.tax > 0 && <><dt>Tax</dt><dd className="right">{money(o.pricing.tax)}</dd></>}
              <dt><b>Total</b></dt><dd className="right"><b>{money(o.pricing.total)}</b></dd>
            </dl>
          </Card>
        </div>
      </div>

      <Modal open={!!next} onClose={done} title={`Mark as ${label(next ?? '')}`}
        footer={<><Button onClick={done}>Close</Button><Button variant={next === 'cancelled' ? 'danger' : 'primary'} loading={update.isPending} onClick={submit}>Confirm</Button></>}>
        <div className="stack">
          {next === 'shipped' && (
            <div className="grid g2">
              <Field label="Courier"><Input value={form.carrier} onChange={(e) => setForm({ ...form, carrier: e.target.value })} placeholder="Delhivery" /></Field>
              <Field label="Tracking number"><Input value={form.trackingNumber} onChange={(e) => setForm({ ...form, trackingNumber: e.target.value })} /></Field>
              <Field label="Tracking link" className="span2" hint="Optional, must start with https://"><Input value={form.trackingUrl} onChange={(e) => setForm({ ...form, trackingUrl: e.target.value })} placeholder="https://…" /></Field>
            </div>
          )}
          {next === 'delivered' && o.payment.method === 'cod' && <div className="muted">Cash on delivery: the payment will be marked as collected.</div>}
          {next === 'returned' && <Switch checked={form.restock} onChange={(v) => setForm({ ...form, restock: v })} label="Put the items back in stock" />}
          <Field label="Note (visible in timeline)"><Textarea value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} maxLength={300} /></Field>
        </div>
      </Modal>
    </>
  );
}
