// MS-3.6 (BR-OFF-11, BR-OFF-14): "Perlu perhatian" -- catatan tertunda (ditolak server) yg
// belum diselesaikan pemilik. RPC sisi server sudah ada sejak MS-3.1 (0032); modul ini baru
// konsumen kliennya.
import { supabase } from './supabase.js';

export async function listOpenRejections(actorMemberId) {
  const { data, error } = await supabase.rpc('list_sync_rejections', { actor_member_id: actorMemberId, only_open: true });
  if (error) throw error;
  return data ?? [];
}

/** action: 'terima' | 'perbaiki' | 'buang'. BR-OFF-14: langkah PIN server, pemilik saja. */
export async function resolveRejection(actorMemberId, pin, rejectionId, action, reason = null) {
  const { data, error } = await supabase.rpc('resolve_sync_rejection', {
    actor_member_id: actorMemberId, pin, rejection_id: rejectionId, action, reason,
  });
  if (error) throw error;
  return data;
}
