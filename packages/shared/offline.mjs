// BR-OFF-10 / FR-LOG-05: offline maks 7 hari. Hari ke-5..6 peringatan sisa hari, hari ke-7+ terkunci.
export function offlineStatus(lastServerContactIso, now = Date.now()) {
  if (!lastServerContactIso) return { days: 0, level: 'none' };
  const days = Math.floor((now - new Date(lastServerContactIso).getTime()) / (24 * 60 * 60 * 1000));
  if (days >= 7) return { days, level: 'locked' };
  if (days >= 5) return { days, level: 'warn', daysLeft: 7 - days };
  return { days, level: 'none' };
}
