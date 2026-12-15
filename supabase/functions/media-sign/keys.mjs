// MS-5.8 (NFR-SEC-07, TS-SEC-05): kunci media selalu diawali toko_id pemanggil; akses lintas toko ditolak.
export function uploadPath(tokoId, name) {
  if (typeof name !== 'string' || !/^[A-Za-z0-9._-]{1,120}$/.test(name) || name.includes('..')) throw new Error('nama berkas tidak valid');
  return `${tokoId}/${name}`;
}
export function downloadPath(tokoId, key) {
  if (typeof key !== 'string' || key.includes('..') || !key.startsWith(`${tokoId}/`) || key.length <= tokoId.length + 1) throw new Error('akses ditolak');
  return key;
}
