// Kelola perangkat (sisi pemilik/kerabat) -- semua lewat langkah PIN server (KP-15),
// dipanggil dgn sesi PERANGKAT yang sedang aktif (supabase.functions.invoke mengirim
// Authorization dari sesi tersimpan otomatis).
import { supabase } from './supabase.js';

export async function createInvite(actorMemberId, pin) {
  const { data, error } = await supabase.functions.invoke('device-invite-create', { body: { actor_member_id: actorMemberId, pin } });
  if (error) throw error;
  return data; // {invite_id, code, url, qr_payload, wa_url, expires_at}
}

export async function listRequested(actorMemberId, pin) {
  const { data, error } = await supabase.rpc('device_invites_list_requested', { actor_member_id: actorMemberId, pin });
  if (error) throw error;
  return data; // [{id, requested_device_name, requested_at}]
}

export async function approveInvite(actorMemberId, pin, inviteId, decision) {
  const { data, error } = await supabase.functions.invoke('device-invite-approve', {
    body: { actor_member_id: actorMemberId, pin, invite_id: inviteId, decision },
  });
  if (error) throw error;
  return data;
}

/** Temuan #2: daftar perangkat utk UI cabut/pulihkan (FR-LOG-04). */
export async function listDevices(actorMemberId, pin) {
  const { data, error } = await supabase.rpc('device_list', { actor_member_id: actorMemberId, pin });
  if (error) throw error;
  return data; // [{id, code, nama, revoked_at, last_seen_at}]
}

export async function revokeDevice(actorMemberId, pin, deviceId) {
  const { data, error } = await supabase.rpc('device_revoke', { actor_member_id: actorMemberId, pin, device_id: deviceId });
  if (error) throw error;
  return data;
}
