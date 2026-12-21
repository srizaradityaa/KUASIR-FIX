// Regresi: fungsi yang dipanggil browser harus menjawab preflight OPTIONS dan memberi header CORS (tanpa itu pairing/undangan/admin diblokir browser).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const FNS = ['admin-create-toko', 'admin-reset-owner-password', 'device-invite-approve', 'device-invite-create', 'device-invite-poll', 'device-invite-request', 'device-register-owner'];

test('semua fungsi browser memakai pembungkus cors', () => {
  for (const f of FNS) assert.match(readFileSync(new URL(`./${f}/index.ts`, import.meta.url), 'utf8'), /Deno\.serve\(cors\(/, f);
});

test('pembungkus cors: OPTIONS 204 + header; respons biasa diberi header', async () => {
  const src = readFileSync(new URL('./device-invite-poll/index.ts', import.meta.url), 'utf8');
  const block = src.slice(src.indexOf('const CORS'), src.indexOf('Deno.serve'));
  const { cors } = new Function(`${block.replace(/: \(r: Request\) => Promise<Response> \| Response/, '').replace(/: Request/g, '')}; return { cors };`)();
  const h = cors(() => new Response('{}', { status: 422 }));
  const pre = await h(new Request('https://x/', { method: 'OPTIONS' }));
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get('access-control-allow-origin'), '*');
  const res = await h(new Request('https://x/', { method: 'POST' }));
  assert.equal(res.status, 422);
  assert.match(res.headers.get('access-control-allow-headers'), /authorization/);
});
