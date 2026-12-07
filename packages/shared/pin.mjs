// Verifikasi PIN offline (BR-LOG-02/03/05/07, Model_data pin_hash/pin_salt).
// PBKDF2-SHA256, 210.000 iterasi, via Web Crypto SubtleCrypto -- tersedia di browser (offline)
// dan di Node (untuk server/alat uji). HARUS identik dgn fungsi pbkdf2_sha256 di Postgres
// (migrasi 0022) supaya hash yang disinkronkan dari server bisa diverifikasi lokal.
export const PIN_PBKDF2_ITERATIONS = 210000;

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
  return out;
}
function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Hitung hash PBKDF2-SHA256 hex dari PIN + salt (hex). */
export async function pbkdf2Hex(pin, saltHex, iterations = PIN_PBKDF2_ITERATIONS) {
  const subtle = globalThis.crypto.subtle;
  const keyMaterial = await subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: hexToBytes(saltHex), iterations },
    keyMaterial,
    256,
  );
  return bytesToHex(new Uint8Array(bits));
}

/** Bandingkan PIN terhadap pin_hash/pin_salt yang disinkronkan dari server (offline). */
export async function verifyPinLocal(pin, hash, saltHex) {
  if (!hash || !saltHex) return false;
  const computed = await pbkdf2Hex(pin, saltHex);
  return timingSafeEqualHex(computed, hash);
}

/** Buat {hash, salt} baru. Dipakai untuk data latihan/contoh lokal; di produksi PIN
 *  anggota di-hash SERVER-SIDE lewat RPC member_upsert/member_change_pin (step-up PIN). */
export async function hashPinLocal(pin) {
  const saltHex = bytesToHex(globalThis.crypto.getRandomValues(new Uint8Array(16)));
  const hash = await pbkdf2Hex(pin, saltHex);
  return { hash, salt: saltHex };
}

function timingSafeEqualHex(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** PIN yang ditolak saat dibuat (BR-LOG-07/FR-LOG-02 AC5): berurutan/berulang trivial. */
export function isWeakPin(pin) {
  return ['0000', '1111', '2222', '3333', '4444', '5555', '6666', '7777', '8888', '9999', '1234', '0123'].includes(pin);
}
