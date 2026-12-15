-- Audit Fase 4: fungsi trigger notifikasi tak boleh jadi RPC publik (advisor 0028/0029).
revoke execute on function trg_notify_selisih_laci(), trg_notify_catatan_tertunda(), trg_notify_qris() from public, anon, authenticated;
revoke execute on function notify_owners(uuid, text, jsonb) from anon, authenticated;
revoke execute on function push_subscribe(uuid, jsonb) from anon;
revoke execute on function notification_list(uuid, text) from anon;
