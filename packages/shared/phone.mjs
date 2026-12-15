// BR-PLG-03: normalkan telepon ke format internasional utk tautan WhatsApp (08xx -> 628xx).
export function normalizePhone(raw) {
  const d = String(raw ?? '').replace(/\D/g, '');
  if (!d) return null;
  if (d.startsWith('62')) return d;
  if (d.startsWith('0')) return '62' + d.slice(1);
  if (d.startsWith('8')) return '62' + d;
  return d;
}
export const waLink = (phone, text) => `https://wa.me/${phone}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
