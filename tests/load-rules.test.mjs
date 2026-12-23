import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SOURCE = fileURLToPath(new URL('..', import.meta.url));
let root;
before(() => {
  root = mkdtempSync(join(tmpdir(), 'rules test-'));
  for (const dir of ['hooks', 'rules']) cpSync(join(SOURCE, dir), join(root, dir), { recursive: true });
});
after(() => rmSync(root, { recursive: true, force: true }));

function load(event) {
  const result = spawnSync('node', [join(root, 'hooks/load-rules.mjs')], { input: JSON.stringify({ hook_event_name: event }), encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  const output = JSON.parse(result.stdout).hookSpecificOutput;
  assert.equal(output.hookEventName, event);
  return output.additionalContext;
}

test('ส่งกฎครบทุกไฟล์ โดย team.md มาก่อน', () => {
  for (const event of ['SubagentStart', 'SessionStart']) {
    const text = load(event);
    for (const name of readdirSync(join(root, 'rules'))) assert.ok(text.includes(readFileSync(join(root, 'rules', name), 'utf8').trim()), name);
    assert.ok(text.indexOf('rules/team.md') < text.indexOf('rules/bruno.md'));
  }
});

test('กฎที่เพิ่มทีหลังถูกส่งด้วย', () => {
  writeFileSync(join(root, 'rules/a-new.md'), 'กฎใหม่ 123');
  const text = load('SubagentStart');
  assert.ok(text.includes('กฎใหม่ 123'));
  assert.ok(text.indexOf('rules/team.md') < text.indexOf('rules/a-new.md'));
});

test('กฎยาวเกิน: ไม่เกินเพดาน และบอกให้เปิดอ่านไฟล์ที่เหลือ', () => {
  writeFileSync(join(root, 'rules/long.md'), 'ก'.repeat(12000));
  const text = load('SubagentStart');
  assert.ok(text.length < 10000);
  assert.match(text, /ต้องเปิดอ่านให้ครบ[^]*rules\/long\.md/);
  assert.ok(text.includes('ห้าม push'));
});
