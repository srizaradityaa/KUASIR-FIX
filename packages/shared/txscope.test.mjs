// Regresi: tabel Dexie dipakai di dalam db.transaction() tapi tak terdaftar di scope -> NotFoundError saat runtime
// (sale dgn unit_id gagal tersimpan sejak MS-2.6). shortcut: hanya akses langsung `db.<tabel>.` di badan lexical; panggilan helper tak terdeteksi.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const dir = new URL('../../apps/web/src/', import.meta.url);

test('semua tabel yang dipakai dalam db.transaction terdaftar di scope', () => {
  const bad = [];
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.js'))) {
    const s = readFileSync(new URL(f, dir), 'utf8');
    for (const m of s.matchAll(/db\.transaction\('rw?',([^{]*?)async \(\) => \{/g)) {
      if (m[1].includes('db.tables')) continue;
      const scope = new Set([...m[1].matchAll(/db\.(\w+)/g)].map((x) => x[1]));
      let i = m.index + m[0].length; let d = 1; const start = i;
      while (d && i < s.length) { d += (s[i] === '{') - (s[i] === '}'); i++; }
      for (const u of s.slice(start, i).matchAll(/db\.(\w+)\./g)) if (!scope.has(u[1])) bad.push(`${f}: ${u[1]}`);
    }
  }
  assert.deepEqual([...new Set(bad)], []);
});
