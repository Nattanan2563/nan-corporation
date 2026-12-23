import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('../skills/bruno-api/scripts/bruno.mjs', import.meta.url));
const hasBru = spawnSync('bru', ['--version'], { shell: process.platform === 'win32' }).status === 0;
const needsBru = { skip: hasBru ? false : 'ต้องติดตั้ง @usebruno/cli' };
const SECRET = 'my-super-secret-value';
const JWT = 'eyJhbGciOi.eyJzdWIiOjF9.abcDEF123';

let server;
let port;
let repo;
let hits;

const write = (path, text) => {
  mkdirSync(dirname(join(repo, path)), { recursive: true });
  writeFileSync(join(repo, path), text);
};
const read = (path) => readFileSync(join(repo, path), 'utf8');
const request = (method, path, status, extra = '') =>
  `meta {\n  name: ${path}\n  type: http\n  seq: 1\n}\n\n${method} {\n  url: {{baseUrl}}${path}\n  body: none\n  auth: bearer\n}\n\nauth:bearer {\n  token: {{token}}\n}\n\nassert {\n  res.status: eq ${status}\n}\n${extra}`;
const setEnv = (baseUrl) => write('.bruno/environments/local.bru', `vars {\n  baseUrl: ${baseUrl}\n  token: {{process.env.API_TOKEN}}\n}\n`);
const bruno = (...args) =>
  new Promise((done) => {
    const child = spawn('node', [SCRIPT, ...args], { cwd: repo });
    let out = '';
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (out += d));
    child.on('close', (code) => done({ code, out }));
  });

before(async () => {
  server = createServer((req, res) => {
    hits += 1;
    res.setHeader('content-type', 'application/json');
    if (req.url === '/bad') res.statusCode = 500;
    res.end(JSON.stringify({ id: 7, echo: req.headers.authorization, access_token: 'opaque', nested: { note: `jwt ${JWT}` }, email: 'real@person.com', phone: '0812345678', items: [1, 2, 3, 4, 5], token_type: 'bearer' }));
  });
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
  port = server.address().port;
});
after(() => server.close());
beforeEach(() => {
  if (repo) rmSync(repo, { recursive: true, force: true });
  repo = mkdtempSync(join(tmpdir(), 'bruno-test-'));
  hits = 0;
  spawnSync('git', ['init', '-q'], { cwd: repo });
  write('.bruno/bruno.json', '{"version":"1","name":"t","type":"collection"}');
  write('.bruno/.gitignore', '.env\n');
  write('.bruno/.env', `API_TOKEN=${SECRET}\n`);
  write('.bruno/.env.example', 'API_TOKEN=\n');
  setEnv(`http://127.0.0.1:${port}`);
  write('.bruno/user/me.bru', request('get', '/me', 200));
});
after(() => rmSync(repo, { recursive: true, force: true }));

test('ยิงจริง บันทึก example และไม่มีความลับหลุด', needsBru, async () => {
  const { code, out } = await bruno('run', '--env', 'local', '--save-example');
  assert.equal(code, 0, out);
  assert.equal(hits, 1);
  const saved = read('.bruno/user/me.bru');
  for (const text of [out, saved]) for (const hidden of [SECRET, JWT, 'opaque', 'real@person.com', '0812345678']) assert.ok(!text.includes(hidden), hidden);
  assert.match(saved, /example \{\n  name: 200 OK/);
  assert.match(saved, /"id": 7/);
  assert.match(saved, /"token_type": "bearer"/);
  assert.equal((await bruno('check')).code, 0);
});

test('บันทึกซ้ำแล้วมี example เดียว และยังยิงได้', needsBru, async () => {
  await bruno('run', '--env', 'local', '--save-example');
  const first = read('.bruno/user/me.bru');
  assert.equal((await bruno('run', 'user/me.bru', '--env', 'local', '--save-example')).code, 0);
  assert.equal(read('.bruno/user/me.bru'), first);
});

test('request ที่ไม่ผ่านไม่บันทึก example', needsBru, async () => {
  write('.bruno/user/me.bru', request('get', '/bad', 200));
  const { code, out } = await bruno('run', '--env', 'local', '--save-example');
  assert.equal(code, 1, out);
  assert.ok(!out.includes(SECRET));
  assert.ok(!read('.bruno/user/me.bru').includes('example'));
});

test('ไม่ยิง production', async () => {
  setEnv('https://api.example.com');
  const { code, out } = await bruno('run', '--env', 'local');
  assert.equal(code, 2);
  assert.match(out, /ไม่ยิงไปที่ api\.example\.com/);
});

test('ระบบทดสอบ: request ที่แก้ข้อมูลต้องได้รับอนุมัติ', async () => {
  setEnv('https://uat.example.com');
  write('.bruno/user/del.bru', request('delete', '/me', 200));
  const { code, out } = await bruno('run', '--env', 'local');
  assert.equal(code, 2);
  assert.match(out, /--allow-write/);
});

test('ยังไม่ตั้งความลับ: บอกชื่อตัวแปร', async () => {
  write('.bruno/.env', '');
  assert.match((await bruno('run', '--env', 'local')).out, /API_TOKEN/);
});

test('check ฟ้องเมื่อยังไม่มี example', async () => {
  const { code, out } = await bruno('check');
  assert.equal(code, 1);
  assert.match(out, /ยังไม่มี example/);
});

for (const [what, change] of Object.entries({
  'ค่าจาก .env อยู่ในไฟล์': () => write('.bruno/user/a.bru', request('get', '/a', 200, `\ndocs {\n  ${SECRET}\n}\n`)),
  'password ตรงๆ ใน body': () => write('.bruno/user/a.bru', request('post', '/a', 200, '\nbody:json {\n  {"user":"a","password":"hunter2"}\n}\n')),
  'key ใน query': () => write('.bruno/user/a.bru', request('get', '/a?api_key=abc', 200)),
  'ค่าใน .env.example': () => write('.bruno/.env.example', 'API_TOKEN=abc\n'),
  'URL ตรงๆ': () => write('.bruno/user/a.bru', request('get', '/a', 200).replace('{{baseUrl}}', 'https://api.example.com')),
  '.env ไม่ถูก ignore': () => write('.bruno/.gitignore', ''),
})) {
  test(`ไม่ยิงถ้า: ${what}`, async () => {
    change();
    const { code, out } = await bruno('run', '--env', 'local');
    assert.equal(code, 2, out);
    assert.equal(hits, 0);
    assert.ok(!out.includes(SECRET) && !out.includes('hunter2'));
  });
}
