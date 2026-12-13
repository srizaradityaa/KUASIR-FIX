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

// Temuan #10 (FR-USR-04 AC1): filter per anggota/jenis aksi/tanggal.
export async function listActivityLog(actorMemberId, pin, limit = 100, filters = {}) {
  const { memberId = null, action = null, since = null, until = null } = filters;
  const { data, error } = await supabase.rpc('activity_log_list', {
    actor_member_id: actorMemberId, pin, p_limit: limit,
    p_member_id: memberId, p_action: action, p_since: since, p_until: until,
  });
  if (error) throw error;
  return data;
}

// FR-USR-05: ganti PIN sendiri (old_pin) atau setel ulang oleh pemilik (actor_member_id+actor_pin).
export async function changePin({ memberId, newPin, oldPin, actorMemberId, actorPin }) {
  const { data, error } = await supabase.rpc('member_change_pin', {
    member_id: memberId, new_pin: newPin, old_pin: oldPin ?? null, actor_pin: actorPin ?? null, actor_member_id: actorMemberId ?? null,
  });
  if (error) throw error;
  return data;
}

// FR-USR-03: satu ketuk pindah mode sederhana/lengkap, tanpa langkah PIN (bukan aksi sensitif).
export async function setViewMode(memberId, viewMode) {
  const { data, error } = await supabase.rpc('member_set_view_mode', { member_id: memberId, view_mode: viewMode });
  if (error) throw error;
  return data;
}
