// TS-SEC-06 / NFR-SEC-06: kode klien tidak memuat service role / kunci R2 / kunci privat.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? (f === 'node_modules' || f === 'dist' ? [] : walk(p)) : [p]; });
const files = [...walk('apps/web/src'), ...walk('apps/web/public'), ...walk('packages/shared')].filter((p) => /\.(js|mjs|json|html|css)$/.test(p) && !p.endsWith('secrets.test.mjs'));
const BAD = [/service_role/i, /SERVICE_ROLE/, /R2_(SECRET|ACCESS)/i, /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /\bsb_secret_[A-Za-z0-9_-]{10,}/, /VAPID_PRIVATE/i];
test('tidak ada rahasia di kode klien', () => {
  const hits = [];
  for (const f of files) {
    const s = readFileSync(f, 'utf8');
    for (const re of BAD) if (re.test(s)) hits.push(`${f}: ${re}`);
    for (const m of s.matchAll(/eyJ[A-Za-z0-9_-]{10,}\.([A-Za-z0-9_-]{10,})\.[A-Za-z0-9_-]{10,}/g)) {
      try { if (JSON.parse(Buffer.from(m[1], 'base64url').toString()).role === 'service_role') hits.push(`${f}: JWT service_role`); } catch { /* bukan JWT */ }
    }
  }
  assert.deepEqual(hits, []);
});
