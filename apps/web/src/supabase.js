import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { LATIHAN } from './db.js';

const real = () => createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true },
  // Temuan #90: jaringan putus tampil mentah sebagai "TypeError: Failed to fetch"; tetap TypeError agar cek instanceof pustaka jalan.
  global: { fetch: (...a) => fetch(...a).catch((e) => { throw e instanceof TypeError ? new TypeError('Tidak ada koneksi internet. Coba lagi saat online.') : e; }) },
});

// Mode latihan: tak ada satu pun panggilan ke server (BR-TUT-02: tak disinkron ke data nyata).
const off = () => Promise.resolve({ data: null, error: { message: 'Mode latihan: tidak terhubung ke server.' } });
const fake = { auth: { getSession: () => Promise.resolve({ data: { session: { user: { app_metadata: { toko_id: 'latihan', device_id: 'latihan-device' } } } } }), signOut: off, signInWithPassword: off }, rpc: off, functions: { invoke: off }, storage: { from: () => ({ upload: off, createSignedUrl: off }) } };
export const supabase = LATIHAN ? fake : real();
