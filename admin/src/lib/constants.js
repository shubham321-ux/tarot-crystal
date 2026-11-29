export const ORDER_STATUSES = ['pending_payment', 'placed', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'expired', 'returned'];
export const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'cod_pending', 'refund_pending', 'refunded'];
export const TRANSITIONS = {
  pending_payment: ['cancelled'], placed: ['confirmed', 'cancelled'], confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'], shipped: ['delivered'], delivered: ['returned'], cancelled: [], expired: [], returned: [],
};
export const STATUS_TONE = {
  pending_payment: 'warning', placed: 'info', confirmed: 'info', processing: 'primary', shipped: 'primary', delivered: 'success',
  cancelled: 'danger', expired: 'neutral', returned: 'warning',
  pending: 'warning', paid: 'success', failed: 'danger', cod_pending: 'warning', refund_pending: 'warning', refunded: 'info',
};
export const CHAKRAS = ['root', 'sacral', 'solar_plexus', 'heart', 'throat', 'third_eye', 'crown'];
export const ZODIAC = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'];
export const ELEMENTS = ['earth', 'water', 'fire', 'air', 'spirit'];
export const FOLDERS = ['general', 'products', 'blogs', 'announcements', 'avatars'];
