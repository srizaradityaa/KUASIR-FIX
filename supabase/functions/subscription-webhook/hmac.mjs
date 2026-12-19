// Verifikasi tanda tangan webhook: hex HMAC-SHA256(rahasia, isi body). Tanpa dependensi (diuji di CI).
export async function hmacHex(secret, body) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body)));
  return [...sig].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Perbandingan waktu-konstan. */
export async function verifySignature(secret, body, signature) {
  const want = await hmacHex(secret, body);
  const got = String(signature ?? '').toLowerCase();
  if (got.length !== want.length) return false;
  let d = 0;
  for (let i = 0; i < want.length; i++) d |= want.charCodeAt(i) ^ got.charCodeAt(i);
  return d === 0;
}
