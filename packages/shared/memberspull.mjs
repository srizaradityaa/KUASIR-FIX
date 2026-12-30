// Temuan #80: hasil rpc members_pull -> apa yang harus disimpan/dihapus di toko `members` lokal.
// shortcut: daftar kosong dari server dianggap "tak ada info" (anggota lokal dibiarkan), bukan "hapus semua"; ubah bila toko boleh tanpa anggota.
export function membersDiff(localIds = [], remote = []) {
  if (!remote.length) return { put: [], del: [] };
  const keep = new Set(remote.map((m) => m.id));
  return { put: remote, del: localIds.filter((id) => !keep.has(id)) };
}
