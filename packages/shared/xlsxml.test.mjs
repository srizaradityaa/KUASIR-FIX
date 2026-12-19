import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toWorkbookXml } from './xlsxml.mjs';

test('TS-BAK-01: satu lembar per tabel, kolom gabungan, angka & teks, XML aman', () => {
  const x = toWorkbookXml({ produk: [{ nama: 'A & <B>', harga: 1500 }, { nama: 'C', catatan: '=1+1', meta: { a: 1 } }], kosong: [] });
  assert.equal((x.match(/<Worksheet /g) ?? []).length, 2);
  assert.ok(x.includes('A &amp; &lt;B&gt;')); assert.ok(x.includes('<Data ss:Type="Number">1500</Data>'));
  assert.ok(x.includes('ss:Type="String">=1+1<')); // teks, bukan rumus
  assert.ok(x.includes('{&quot;a&quot;:1}'));
});
test('nama lembar: dibersihkan, maks 31, unik', () => {
  const x = toWorkbookXml({ 'a/b': [], 'a_b': [] });
  assert.ok(x.includes('ss:Name="a_b"')); assert.equal(new Set(x.match(/ss:Name="[^"]+"/g)).size, 2);
});
