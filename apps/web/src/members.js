// Kelola anggota + log aktivitas (MS-1.5 / FR-USR-01, FR-USR-04) -- lewat langkah PIN server.
import { supabase } from './supabase.js';

export async function listMembersRemote(actorMemberId, pin) {
  const { data, error } = await supabase.rpc('members_list', { actor_member_id: actorMemberId, pin });
  if (error) throw error;
  return data; // [{id,nama,role,permissions,drawer_mode,default_drawer_id,view_mode,is_minor,active}]
}

export async function saveMember(actorMemberId, pin, target) {
  const { data, error } = await supabase.rpc('member_upsert', { actor_member_id: actorMemberId, pin, target });
  if (error) throw error;
  return data; // {id, default_drawer_id}
}

export async function listActivityLog(actorMemberId, pin, limit = 100) {
  const { data, error } = await supabase.rpc('activity_log_list', { actor_member_id: actorMemberId, pin, p_limit: limit });
  if (error) throw error;
  return data;
}
