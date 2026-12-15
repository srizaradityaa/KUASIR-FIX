// MS-5.8: foto/berkas lewat URL bertanda tangan (function media-sign). Antrean offline media_pending: shortcut, unggah langsung (perlu online).
import { supabase } from './supabase.js';
import { uuid7 } from '../../../packages/shared/uuid7.mjs';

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
