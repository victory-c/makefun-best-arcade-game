// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { buildDossier, htmlFacts, sourceImports } from '../vendor/makefun-game.ts';
const repo = fileURLToPath(new URL('..', import.meta.url));
const caps = { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993, game_max_bytes: 50331648, game_path_max_bytes: 1000 };
const sha = buffer => createHash('sha256').update(buffer).digest('hex');
function tree(directory) {
  return readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)).flatMap(e => {
    const path = join(directory, e.name);
    assert.ok(!e.isSymbolicLink()); return e.isDirectory() ? tree(path) : [path];
  });
}
test('artifact runs from / with empty environment and produces identical bytes', () => {
  const scratch = mkdtempSync(join(tmpdir(), 'kiln-artifact-'));
  const outputs = ['first', 'second'].map(name => join(scratch, name));
  for (const output of outputs) execFileSync(process.execPath, [join(repo, 'main.ts')], {
    cwd: '/', env: { MAKEFUN_OUTPUT_DIR: output }, timeout: 10000,
  });
  const a = tree(outputs[0]), b = tree(outputs[1]);
  assert.deepEqual(a.map(p => p.slice(outputs[0].length)), b.map(p => p.slice(outputs[1].length)));
  a.forEach((path, i) => assert.equal(sha(readFileSync(path)), sha(readFileSync(b[i]))));
  const dossier = readFileSync(join(outputs[0], 'dossier.json'));
  assert.equal(sha(dossier), sha(buildDossier(outputs[0], caps)), 'Dossier matches the unchanged kit builder byte for byte');
  assert.ok(dossier.length <= 1572864);
  const parsed = JSON.parse(dossier);
  assert.equal(parsed.schema, 'makefun/dossier/v1'); assert.equal(parsed.cover, 0);
  assert.equal(parsed.images.length, 4);
  for (const image of parsed.images) {
    const data = readFileSync(join(repo, 'screenshots', image.name));
    assert.equal(image.sha256, sha(data)); assert.equal(image.base64, data.toString('base64'));
    assert.ok(data.length <= 262144);
  }
});
test('all HTML and module references are local and exist, every script parses', () => {
  const game = join(repo, 'game');
  const facts = htmlFacts(readFileSync(join(game, 'index.html'), 'utf8'));
  const refs = [...facts.scripts.map(s => s.src), ...facts.links.map(l => l.href)].filter(Boolean);
  for (const ref of refs) {
    if (ref.startsWith('data:')) continue;
    assert.ok(!/^\w+:|^\/|\.\./.test(ref), ref); assert.ok(statSync(join(game, ref)).isFile());
  }
  for (const path of tree(game).filter(p => p.endsWith('.js'))) {
    execFileSync(process.execPath, ['--check', path], { timeout: 10000 });
    for (const ref of sourceImports(readFileSync(path, 'utf8'))) {
      assert.ok(ref.startsWith('./'), ref);
      const target = resolve(dirname(path), ref);
      assert.ok(target.startsWith(game + '/')); assert.ok(statSync(target).isFile());
    }
  }
  assert.equal(facts.resources.length, 0);
});
test('screenshots are original browser JPEGs with valid names and byte caps', () => {
  const names = readdirSync(join(repo, 'screenshots')).sort(); assert.equal(names.length, 4);
  for (const name of names) {
    assert.match(name, /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/);
    const bytes = readFileSync(join(repo, 'screenshots', name));
    assert.ok(bytes.length <= 262144); assert.equal(bytes.readUInt16BE(0), 0xffd8);
    assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9);
  }
});
