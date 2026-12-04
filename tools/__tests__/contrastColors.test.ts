import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseColor } from '../../src/lib/contrastColors.ts';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

test('primary hex colors and translucent section colors are both measured', () => {
  assert.deepEqual(parseColor('#F5F1EA'), { rgb: [245, 241, 234], alpha: 1 });
  assert.deepEqual(parseColor('#abc'), { rgb: [170, 187, 204], alpha: 1 });
  assert.deepEqual(parseColor('rgba(43,43,43,0.8)'), { rgb: [43, 43, 43], alpha: 0.8 });
  assert.equal(parseColor('rgba(300,0,0,1)'), null);
  assert.equal(parseColor('unknown'), null);
});
test('contrast checker covers all thirty values and fails for missing primary text', () => {
  const script = new URL('../verify-contrast.mjs', import.meta.url);
  const output = execFileSync(process.execPath, [fileURLToPath(script)], { encoding: 'utf8' });
  assert.equal((output.match(/✓ PASS/g) ?? []).length, 30);
  assert.equal(output.includes('MISSING'), false);
  const dir = mkdtempSync(join(tmpdir(), 'nh-contrast-'));
  assert.ok(resolve(dir).startsWith(resolve(join(tmpdir(), 'nh-contrast-'))));
  try {
    const source = readFileSync(new URL('../../src/lib/timeOfDay.ts', import.meta.url), 'utf8');
    const fixture = join(dir, 'missing.ts');
    writeFileSync(fixture, source.replace(/\bsecText:\s*'[^']*',/, ''));
    const result = spawnSync(process.execPath, [fileURLToPath(script), fixture], { encoding: 'utf8' });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /MISSING/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
