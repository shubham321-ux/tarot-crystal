import { useEffect } from 'react';
import { X, Loader2, ChevronLeft, ChevronRight, Inbox, AlertTriangle } from 'lucide-react';

export const cx = (...a) => a.filter(Boolean).join(' ');

export function Button({ variant, size, icon: Icon, loading, children, className, type = 'button', ...p }) {
  return (
    <button type={type} className={cx('btn', variant && `btn-${variant}`, size === 'sm' && 'btn-sm', !children && 'btn-icon', className)} disabled={loading || p.disabled} {...p}>
      {loading ? <Loader2 size={16} className="spin" /> : Icon && <Icon size={16} />}
      {children}
    </button>
  );
}

export const Card = ({ title, actions, children, flush, className }) => (
  <section className={cx('card', className)}>
    {(title || actions) && (
      <div className="card-head"><span>{title}</span><span className="spacer" />{actions}</div>
    )}
    <div className={cx('card-body', flush && 'flush')}>{children}</div>
  </section>
);

export const Badge = ({ tone = 'neutral', children }) => <span className={`badge badge-${tone}`}>{String(children).replace(/_/g, ' ')}</span>;

export const PageHeader = ({ title, subtitle, actions }) => (
  <div className="page-head">
    <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
    <span className="spacer" />
    <div className="row wrap">{actions}</div>
  </div>
);

export const Stat = ({ icon: Icon, label, value, tone }) => (
  <div className="card stat">
    <div className={cx('stat-icon', tone)}><Icon size={20} /></div>
    <div><div className="stat-label">{label}</div><div className="stat-value">{value}</div></div>
  </div>
);

export function Field({ label, hint, error, required, children, className }) {
  return (
    <div className={cx('field', className)}>
      {label && <label>{label}{required && <span className="req"> *</span>}</label>}
      {children}
      {hint && !error && <span className="hint">{hint}</span>}
      {error && <span className="err">{error}</span>}
    </div>
  );
}
export const Input = (p) => <input className="input" {...p} />;
export const Textarea = (p) => <textarea className="textarea" {...p} />;
export const Select = ({ children, ...p }) => <select className="select" {...p}>{children}</select>;

export const Switch = ({ checked, onChange, label }) => (
  <label className="switch">
    <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
    <span className="track" />{label && <span>{label}</span>}
  </label>
);

export function Chips({ options, value = [], onChange }) {
  const toggle = (o) => onChange(value.includes(o) ? value.filter((v) => v !== o) : [...value, o]);
  return (
    <div className="chips">
      {options.map((o) => (
        <button type="button" key={o} className={cx('chip', value.includes(o) && 'on')} onClick={() => toggle(o)}>{o.replace(/_/g, ' ')}</button>
      ))}
    </div>
  );
}

export function TagInput({ value = [], onChange, placeholder = 'Type and press Enter' }) {
  const add = (raw) => {
    const t = raw.trim();
    if (t && !value.includes(t)) onChange([...value, t]);
  };
  return (
    <div className="tags">
      {value.map((t) => (
        <span className="tag" key={t}>{t}<button type="button" onClick={() => onChange(value.filter((v) => v !== t))}><X size={12} /></button></span>
      ))}
      <input
        placeholder={placeholder}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(e.currentTarget.value); e.currentTarget.value = ''; }
          if (e.key === 'Backspace' && !e.currentTarget.value && value.length) onChange(value.slice(0, -1));
        }}
        onBlur={(e) => { add(e.currentTarget.value); e.currentTarget.value = ''; }}
      />
    </div>
  );
}

export function Modal({ open, title, onClose, children, footer, wide }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={cx('modal', wide && 'wide')} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head"><span>{title}</span><span className="spacer" /><Button variant="ghost" size="sm" icon={X} onClick={onClose} aria-label="Close" /></div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Pagination({ meta, onPage }) {
  if (!meta) return null;
  return (
    <div className="pager">
      <span className="muted small">{meta.total} result{meta.total === 1 ? '' : 's'}</span>
      <span className="spacer" />
      <Button size="sm" icon={ChevronLeft} disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)} aria-label="Previous page" />
      <span className="small">Page {meta.page} of {Math.max(meta.totalPages, 1)}</span>
      <Button size="sm" icon={ChevronRight} disabled={meta.page >= meta.totalPages} onClick={() => onPage(meta.page + 1)} aria-label="Next page" />
    </div>
  );
}

export const Empty = ({ text = 'Nothing here yet', icon: Icon = Inbox }) => <div className="empty"><Icon size={34} /><div>{text}</div></div>;
export const Loading = () => (
  <div className="card-body stack">{[80, 100, 60, 90].map((w, i) => <div key={i} className="skeleton" style={{ width: `${w}%` }} />)}</div>
);
export const ErrorBox = ({ error, onRetry }) => (
  <div className="empty"><AlertTriangle size={34} /><div>{error?.message || 'Failed to load'}</div>{onRetry && <Button size="sm" onClick={onRetry} className="" >Try again</Button>}</div>
);

/** Renders loading / error / empty for a react-query result whose data is {data: []}. */
export function QueryState({ q, empty, children }) {
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorBox error={q.error} onRetry={q.refetch} />;
  const rows = q.data?.data;
  if (Array.isArray(rows) && rows.length === 0) return <Empty text={empty} />;
  return children(rows);
}

export const Stars = ({ n }) => <span className="stars" title={`${n} / 5`}>{'★'.repeat(n)}{'☆'.repeat(5 - n)}</span>;
