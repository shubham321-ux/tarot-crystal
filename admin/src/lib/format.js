const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
/** API money is integer paise. */
export const money = (paise = 0) => inr.format(paise / 100);
export const toPaise = (rupees) => (rupees === '' || rupees == null ? undefined : Math.round(Number(rupees) * 100));
export const toRupees = (paise) => (paise == null ? '' : String(paise / 100));
export const dateTime = (d) => (d ? new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—');
export const dateOnly = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : '—');
export const toLocalInput = (d) => (d ? new Date(new Date(d).getTime() - new Date(d).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');
export const fileSize = (b = 0) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
export const label = (s = '') => String(s).replace(/_/g, ' ');
