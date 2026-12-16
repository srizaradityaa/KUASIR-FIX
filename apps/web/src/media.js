// MS-5.8: foto/berkas lewat URL bertanda tangan (function media-sign). Antrean offline media_pending: shortcut, unggah langsung (perlu online).
import { supabase } from './supabase.js';
import { uuid7 } from '../../../packages/shared/uuid7.mjs';
import { db } from './db.js';
import { getTokoId } from './sales.js';

/** Unggah Blob/File; kembalikan key `toko_id/nama` utk disimpan di baris data (mis. photo_key). */
export async function uploadMedia(file, ext = 'jpg') {
  const { data, error } = await supabase.functions.invoke('media-sign', { body: { action: 'upload', name: `${uuid7()}.${ext}` } });
  if (error || !data?.url) throw new Error('Gagal meminta URL unggah (perlu online).');
  const res = await fetch(data.url, { method: 'PUT', headers: { 'Content-Type': file.type || 'application/octet-stream' }, body: file });
  if (!res.ok) throw new Error('Unggah gagal.');
  return data.key;
}

/** URL unduh berumur 60 detik; toko lain ditolak server (TS-SEC-05). */
export async function mediaUrl(key) {
  const { data, error } = await supabase.functions.invoke('media-sign', { body: { action: 'download', key } });
  if (error || !data?.url) throw new Error('Akses media ditolak.');
  return data.url;
}

/**
 * TS-SYN-11: simpan foto di IndexedDB dan kembalikan kunci final `toko_id/nama` SEKARANG (juga offline);
 * berkas diunggah oleh drainMedia() saat online. Kunci boleh dipakai di kejadian sebelum unggahan selesai.
 */
export async function queueMedia(file, ext = 'jpg') {
  const toko = await getTokoId();
  if (!toko) throw new Error('Perangkat belum terhubung ke toko.');
  const name = `${uuid7()}.${ext}`;
  await db.media_pending.put({ name, blob: file, type: file.type || 'image/jpeg' });
  return `${toko}/${name}`;
}

/** Unggah antrean foto; yang gagal tetap di antrean (dicoba lagi siklus berikut). */
export async function drainMedia() {
  for (const row of await db.media_pending.toArray()) {
    try {
      const { data, error } = await supabase.functions.invoke('media-sign', { body: { action: 'upload', name: row.name } });
      if (error || !data?.url) return;
      const res = await fetch(data.url, { method: 'PUT', headers: { 'Content-Type': row.type }, body: row.blob });
      if (!res.ok) return;
      await db.media_pending.delete(row.name);
    } catch { return; }
  }
}
