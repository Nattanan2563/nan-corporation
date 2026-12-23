import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const GUARD = fileURLToPath(new URL('../hooks/guard.mjs', import.meta.url));
const call = (input) => spawnSync('node', [GUARD], { input: JSON.stringify(input), encoding: 'utf8' }).status;
const shell = (command, agent) => call({ tool_name: 'Bash', tool_input: { command }, agent_type: agent });
const AGENT = 'ai-dev-team:bee-developer';

for (const command of [
  'git push', 'git push origin main --force', 'cd app && git push', 'git -C ../app push', 'git -c user.name=x push',
  'GIT_TRACE=1 git push', '"C:\\Program Files\\Git\\bin\\git.exe" push', 'bash -c "git push"', 'pwsh -Command "git push"',
  'echo $(git push)', 'echo "$(git push)"', 'git \\\n push', 'git --no-pager push', 'git send-pack origin', 'git subtree push --prefix a b c',
  'git config alias.p push', 'git -c alias.p=push p', 'git add . ; git commit -m x ; git push', 'glab mr create --fill', 'gh repo create x --push', 'true|git push',
]) test(`บล็อก: ${command}`, () => assert.equal(shell(command), 2));

for (const command of [
  'git status', 'git stash push', 'git commit -m "add push notification"', 'git log --grep push', 'grep -rn "git push" docs',
  'npm test', 'git fetch origin', 'glab mr view', 'node push.js',
]) test(`ไม่บล็อก: ${command}`, () => assert.equal(shell(command, AGENT), 0));

test('PowerShell ก็ push ไม่ได้', () => assert.equal(call({ tool_name: 'PowerShell', tool_input: { command: 'git push' } }), 2));

test('agent ของทีมเรียก bru run ตรงๆ ไม่ได้ แต่ session ปกติเรียกได้', () => {
  assert.equal(shell('cd .bruno && bru run --env local', AGENT), 2);
  assert.equal(shell('cd api-tests/bruno && bru run --env local'), 0);
  assert.equal(shell('bru --version', AGENT), 0);
});

test('agent ของทีมเปิด .env ไม่ได้', () => {
  for (const path of ['.env', '/a/.bruno/.env', 'C:\\app\\.env.local']) assert.equal(call({ tool_name: 'Read', tool_input: { file_path: path }, agent_type: AGENT }), 2);
  assert.equal(shell('cat .env', AGENT), 2);
  assert.equal(shell('cat .bruno/.env'), 2);
});

test('เปิด .env.example และโค้ดที่อ้าง process.env ได้', () => {
  assert.equal(call({ tool_name: 'Read', tool_input: { file_path: '.bruno/.env.example' }, agent_type: AGENT }), 0);
  assert.equal(shell('node -e "console.log(process.env.PORT)"', AGENT), 0);
  assert.equal(call({ tool_name: 'Write', tool_input: { file_path: '.bruno/.gitignore', content: '.env' }, agent_type: AGENT }), 0);
});
