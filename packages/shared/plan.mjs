// FR-ADM-02 / BR-TOK-03..04: status paket dari masa aktif. Sama dengan _toko_refresh_status di server.
const DAY = 86400000;
export const GRACE_DAYS = 7;

/** {status:'aktif'|'tenggang'|'terkunci', daysLeft} -- daysLeft = sisa hari sebelum terkunci (hanya tenggang). */
export function planStatus({ plan, active_until } = {}, now = Date.now()) {
  if (plan === 'gratis' || !active_until) return { status: 'aktif', daysLeft: null };
  const end = new Date(active_until).getTime();
  if (now <= end) return { status: 'aktif', daysLeft: null };
  const lock = end + GRACE_DAYS * DAY;
  if (now <= lock) return { status: 'tenggang', daysLeft: Math.ceil((lock - now) / DAY) };
  return { status: 'terkunci', daysLeft: 0 };
}

export const ribbonText = (daysLeft) => `Masa aktif habis. Toko terkunci dalam ${daysLeft} hari.`;
