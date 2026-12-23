// ยิง request ใน .bruno จริง โดยซ่อน secret ก่อนแสดงผลและก่อนบันทึก example (กฎอยู่ใน rules/bruno.md)
//   node bruno.mjs check
//   node bruno.mjs run [ไฟล์หรือโฟลเดอร์ใน .bruno ...] --env local [--save-example] [--allow-write]
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve, sep } from 'node:path';

const ROOT = resolve('.bruno');
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];
const TEST_WORDS = ['dev', 'sit', 'uat', 'staging', 'test'];
const READ_METHODS = ['get', 'head', 'options'];
const HIDDEN = '<redacted>';
const PERSONAL = '<personal>';

const SECRET_KEY = /passw|passwd|secret|token|authoriz|cookie|api[-_]?key|credential|private[-_]?key|session[-_]?id|^(pwd|otp|pin|sid|jwt)$/i;
const NOT_SECRET_KEY = /token[-_]?type|expir/i;
const PERSONAL_KEY = /e[-_]?mail|phone|mobile|^tel$|first[-_]?name|last[-_]?name|full[-_]?name|address|citizen|id[-_]?card|birth|tax[-_]?id|account[-_]?n(o|umber)/i;
const SECRET_VALUE = /eyJ[\w-]+\.[\w-]+\.[\w-]*|\b(sk-|ghp_|github_pat_|glpat-|xox[bpars]-)[\w-]{8,}|\bAKIA[0-9A-Z]{12,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(Bearer|Basic) +(?!\{\{|<)[\w.+/=-]{6,}/g;
const PERSONAL_VALUE = /[\w.+-]+@[\w-]+\.[\w.-]+|(?<!\d)0[689]\d-?\d{3}-?\d{4}(?!\d)|(?<!\d)\d-\d{4}-\d{5}-\d{2}-\d(?!\d)/g;

class Stop extends Error {}

const slash = (path) => path.split(sep).join('/');
const isLocal = (host) => LOCAL_HOSTS.includes(host);
const isTestHost = (host) => isLocal(host) || host.split(/[.-]/).slice(0, -1).some((part) => TEST_WORDS.includes(part));

function listFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (['node_modules', '.git'].includes(entry.name)) return [];
    const path = join(dir, entry.name);
    return entry.isDirectory() ? listFiles(path) : [path];
  });
}

const isRequest = (path) => path.endsWith('.bru') && !/(^|[\\/])(collection|folder)\.bru$/.test(path) && !slash(relative(ROOT, path)).startsWith('environments/');

// * อ่านค่าความลับทั้งหมดที่ request ใช้ เพื่อเอาไปซ่อน และบอกชื่อตัวแปรที่ยังไม่ได้ตั้ง
// ! ค่าที่ได้ห้ามพิมพ์ออกมา
function readSecrets() {
  const values = {};
  const envFile = join(ROOT, '.env');
  if (existsSync(envFile)) {
    for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
      const match = line.match(/^\s*(?:export\s+)?([\w.-]+)\s*=\s*(.*?)\s*$/);
      if (match) values[match[1]] = match[2].replace(/^(["'])(.*)\1$/, '$2');
    }
  }
  const missing = new Set();
  for (const file of listFiles(ROOT).filter((path) => path.endsWith('.bru'))) {
    for (const [, name] of readFileSync(file, 'utf8').matchAll(/process\.env\.(\w+)/g)) {
      values[name] ||= process.env[name] ?? '';
      if (!values[name]) missing.add(name);
    }
  }
  const secrets = Object.values(values).filter((value) => value.length >= 4 && !/^https?:\/\/[^@]*$/.test(value));
  return { secrets: secrets.sort((a, b) => b.length - a.length), missing: [...missing] };
}

function redactText(text, secrets) {
  let result = text;
  for (const secret of secrets) {
    for (const form of new Set([secret, encodeURIComponent(secret), Buffer.from(secret).toString('base64')])) result = result.replaceAll(form, HIDDEN);
  }
  return result.replace(SECRET_VALUE, HIDDEN).replace(PERSONAL_VALUE, PERSONAL);
}

// * ซ่อนความลับและข้อมูลส่วนตัวใน response และย่อ list กับข้อความที่ยาวให้พอเป็นตัวอย่าง
function redact(value, secrets, key = '') {
  if (value === null || value === undefined) return value;
  if (typeof value !== 'object' || SECRET_KEY.test(key)) {
    if (SECRET_KEY.test(key) && !NOT_SECRET_KEY.test(key)) return typeof value === 'boolean' ? value : HIDDEN;
    if (PERSONAL_KEY.test(key) && typeof value !== 'boolean' && typeof value !== 'object') return PERSONAL;
  }
  if (Array.isArray(value)) return value.slice(0, 3).map((item) => redact(item, secrets, key));
  if (typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [redactText(k, secrets), redact(v, secrets, k)]));
  if (typeof value === 'number') return secrets.includes(String(value)) ? HIDDEN : value;
  if (typeof value !== 'string') return value;
  const text = redactText(value, secrets);
  return text.length > 500 ? `${text.slice(0, 500)}...` : text;
}

// * หาความลับที่หลุดอยู่ในไฟล์ บอกแค่ตำแหน่ง ไม่แสดงค่า
function findLeaks(text, secrets) {
  const leaks = [];
  text.split(/\r?\n/).forEach((line, i) => {
    const found = (what) => leaks.push({ line: i + 1, what });
    if (secrets.some((secret) => secret.length >= 6 && line.includes(secret))) return found('มีค่าจาก .env');
    if (line.search(SECRET_VALUE) >= 0) return found('มีค่าที่เหมือน token หรือ key');
    const pairs = [
      ...line.matchAll(/^\s*~?([\w-]+)\s*:\s*(.+?)\s*$/g),
      ...line.matchAll(/"([\w-]+)"\s*:\s*("[^"]*"|[\w.-]+)/g),
      ...line.matchAll(/[?&]([\w-]+)=([^&\s]+)/g),
    ];
    for (const [, key, raw] of pairs) {
      if (!SECRET_KEY.test(key) || NOT_SECRET_KEY.test(key)) continue;
      const value = raw.replace(/^"(.*)"$/, '$1').trim();
      if (value && !/^(\{\{.*\}\}|(Bearer|Basic) \{\{.*\}\}|<.*>|null|true|false|\{|\[)$/.test(value)) return found(`ใส่ค่าของ ${key} ตรงๆ`);
    }
    return undefined;
  });
  return leaks;
}

const withoutExamples = (text) => text.replace(/^example \{\r?\n[\s\S]*?\r?\n\}[ \t]*$/gm, '');
const hasExample = (text) => /^example \{/m.test(text);

function git(...args) {
  return spawnSync('git', args, { encoding: 'utf8' });
}

// * ตรวจกฎของ .bruno คืนข้อที่ต้องแก้ก่อนยิง (errors) และ request ที่ยังไม่มี example (noExample)
function check() {
  if (!existsSync(join(ROOT, 'bruno.json'))) throw new Stop('ไม่พบ .bruno/bruno.json ให้รันจากรากของ repo');
  const { secrets, missing } = readSecrets();
  const errors = [];
  const noExample = [];

  const inRepo = git('rev-parse', '--is-inside-work-tree').status === 0;
  if (inRepo) {
    if (git('check-ignore', '-q', '--no-index', '.bruno/.env').status !== 0) errors.push('.bruno/.gitignore: ต้องมี .env');
    if (git('ls-files', '--', '.bruno/.env').stdout) errors.push('.bruno/.env: ถูก git ติดตามอยู่ ให้ผู้ใช้เอาออกและเปลี่ยนค่าความลับ');
  }

  for (const file of listFiles(ROOT)) {
    const name = slash(relative(ROOT, file));
    if (name === '.env' || statSync(file).size > 2_000_000) continue;
    const text = readFileSync(file, 'utf8');
    if (name.startsWith('.env')) {
      if (/^\s*[\w.-]+\s*=\s*\S/m.test(text)) errors.push(`${name}: ใส่ได้แค่ชื่อตัวแปร ห้ามใส่ค่า`);
      continue;
    }
    for (const leak of findLeaks(text, secrets)) errors.push(`${name}:${leak.line}: ${leak.what}`);
    if (!file.endsWith('.bru') || name.startsWith('environments/')) continue;

    const live = withoutExamples(text);
    if (/https?:\/\//.test(live)) errors.push(`${name}: ห้ามใส่ URL ตรงๆ ให้ใช้ {{baseUrl}}`);
    if (/^\s*~?baseUrl\s*:|set\w*Var\(\s*['"`]baseUrl/m.test(live)) errors.push(`${name}: ตั้ง baseUrl ได้เฉพาะใน environments/`);
    if (isRequest(file)) {
      if (!/^\s*url:\s*\{\{baseUrl\}\}/m.test(live)) errors.push(`${name}: url ต้องขึ้นต้นด้วย {{baseUrl}}`);
      if (!hasExample(text)) noExample.push(name);
    }
  }
  return { errors, noExample, secrets, missing };
}

function readHost(env) {
  const file = join(ROOT, 'environments', `${env}.bru`);
  if (!/^[\w-]+$/.test(env ?? '') || !existsSync(file)) throw new Stop('ต้องระบุ --env ให้ตรงกับไฟล์ใน .bruno/environments/');
  const url = readFileSync(file, 'utf8').match(/^\s*baseUrl\s*:\s*(\S+)/m)?.[1];
  if (!url || !URL.canParse(url)) throw new Stop(`environments/${env}.bru ต้องมี baseUrl เป็น URL ตรงๆ`);
  const host = new URL(url).hostname;
  if (!isTestHost(host)) throw new Stop(`ไม่ยิงไปที่ ${host} เพราะไม่ใช่เครื่องตัวเองหรือระบบทดสอบ`);
  return host;
}

const methodOf = (text) => text.match(/^(get|post|put|patch|delete|head|options|trace|connect)\s*\{/m)?.[1];
const blockOf = (text, name) => text.match(new RegExp(`^${name} \\{\\r?\\n([\\s\\S]*?)\\r?\\n\\}`, 'm'))?.[1];

// * เพิ่ม example จาก response ที่ซ่อนความลับแล้ว ถ้ามีชื่อเดิมอยู่จะแทนที่
function addExample(source, response) {
  const text = source.replace(/\r\n/g, '\n');
  const live = withoutExamples(text);
  const method = methodOf(live);
  const url = live.match(/^\s*url:\s*(.+)$/m)[1].trim();
  const body = blockOf(live, 'body:json');
  const isJson = typeof response.data === 'object';
  const content = (isJson ? JSON.stringify(response.data, null, 2) : String(response.data ?? '')).replaceAll("'''", '"""');
  const indent = (block, size) => block.split('\n').map((line) => ' '.repeat(size) + line).join('\n');
  const name = `${response.status} ${response.statusText}`.trim();
  const example = [
    'example {',
    `  name: ${name}`,
    '  ',
    '  request: {',
    `    url: ${url}`,
    `    method: ${method}`,
    ...(body ? ['  ', '    body:json: {', indent(body, 4), '    }'] : []),
    '  }',
    '  ',
    '  response: {',
    '    status: {',
    `      code: ${response.status}`,
    `      text: ${response.statusText}`,
    '    }',
    '  ',
    '    body: {',
    `      type: ${isJson ? 'json' : 'text'}`,
    "      content: '''",
    indent(content, 8),
    "      '''",
    '    }',
    '  }',
    '}',
  ].join('\n');
  const kept = text.replace(/^example \{\n  name: (.*)\n[\s\S]*?\n\}\n*/gm, (block, old) => (old.trim() === name ? '' : block));
  return `${kept.trimEnd()}\n\n${example}\n`;
}

function run(args) {
  const envAt = args.indexOf('--env');
  const env = envAt >= 0 ? args.splice(envAt, 2)[1] : undefined;
  const flags = args.filter((arg) => arg.startsWith('--'));
  const unknown = flags.find((flag) => !['--save-example', '--allow-write'].includes(flag));
  if (unknown) throw new Stop(`ไม่รู้จัก ${unknown}`);

  const { errors, secrets, missing } = check();
  if (errors.length) throw new Stop(`ยังไม่ยิง ต้องแก้ก่อน\n${errors.map((e) => `- ${e}`).join('\n')}`);
  if (missing.length) throw new Stop(`ให้ผู้ใช้ตั้งค่าใน .bruno/.env ก่อน: ${missing.join(', ')}`);
  const host = readHost(env);

  const targets = args.filter((arg) => !arg.startsWith('--')).map((arg) => resolve(ROOT, arg.replace(/^(\.[\\/])?\.bruno[\\/]/, '')));
  for (const target of targets) {
    if (!target.startsWith(ROOT + sep) || !existsSync(target)) throw new Stop(`ไม่พบ ${relative(ROOT, target)} ใน .bruno`);
  }
  const files = (targets.length ? targets : [ROOT]).flatMap((path) => (statSync(path).isDirectory() ? listFiles(path) : [path])).filter(isRequest);
  if (!files.length) throw new Stop('ไม่มี request ให้ยิง');
  const writes = files.filter((file) => !READ_METHODS.includes(methodOf(readFileSync(file, 'utf8'))));
  if (!isLocal(host) && writes.length && !flags.includes('--allow-write')) {
    throw new Stop(`${host} ไม่ใช่เครื่องตัวเอง request เหล่านี้อาจแก้ข้อมูล ต้องให้ผู้ใช้อนุมัติก่อนแล้วจึงใส่ --allow-write\n${writes.map((f) => `- ${slash(relative(ROOT, f))}`).join('\n')}`);
  }

  // ผลดิบมีความลับ จึงเก็บนอก repo และลบทันที
  const temp = mkdtempSync(join(tmpdir(), 'bruno-'));
  let raw;
  let output;
  try {
    const report = join(temp, 'report.json');
    const names = files.map((file) => slash(relative(ROOT, file)));
    const bruArgs = ['run', ...names, '--env', env, '--reporter-json', report];
    if (bruArgs.some((arg) => /["%&|<>^!`$]/.test(arg))) throw new Stop('ชื่อไฟล์มีอักขระที่ใช้ไม่ได้');
    const onWindows = process.platform === 'win32';
    const result = spawnSync('bru', onWindows ? bruArgs.map((arg) => `"${arg}"`) : bruArgs, { cwd: ROOT, encoding: 'utf8', shell: onWindows, maxBuffer: 1e8 });
    output = `${result.error?.code === 'ENOENT' ? 'ไม่พบคำสั่ง bru ให้ติดตั้งด้วย npm install -g @usebruno/cli' : ''}${result.stdout ?? ''}${result.stderr ?? ''}`;
    raw = existsSync(report) ? JSON.parse(readFileSync(report, 'utf8')) : null;
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
  if (!raw) throw new Stop(`ยิงไม่สำเร็จ\n${redactText(output, secrets).slice(0, 3000)}`);

  let failed = 0;
  const results = raw.flatMap((iteration) => iteration.results);
  for (const item of results) {
    const name = item.test.filename;
    const checks = [...item.assertionResults, ...item.testResults, ...(item.preRequestTestResults ?? []), ...(item.postResponseTestResults ?? [])];
    const bad = checks.filter((c) => c.status !== 'pass');
    const ok = !item.error && item.status !== 'error' && checks.length > 0 && !bad.length;
    if (!ok) failed += 1;
    console.log(`${ok ? '✅' : '❌'} ${name} → ${item.response?.status ?? '-'} ${item.response?.statusText ?? ''} (${checks.length - bad.length}/${checks.length})`);
    if (item.error) console.log(`   ${redactText(String(item.error), secrets)}`);
    if (!checks.length) console.log('   ไม่มี assert หรือ tests');
    for (const c of bad) console.log(`   - ${redactText(`${c.description ?? `${c.lhsExpr}: ${c.rhsExpr}`} — ${c.error ?? ''}`, secrets)}`);
    if (typeof item.response?.status !== 'number') continue;

    const data = redact(item.response.data, secrets);
    console.log(`   ${JSON.stringify(data)?.slice(0, 1500) ?? ''}`);
    if (flags.includes('--save-example') && ok) {
      const file = join(ROOT, name);
      writeFileSync(file, addExample(readFileSync(file, 'utf8'), { ...item.response, data }));
      console.log('   บันทึก example แล้ว');
    }
  }
  console.log(`\n${results.length - failed}/${results.length} ผ่าน @ ${host}`);
  if (results.length !== files.length) throw new Stop(`ยิงได้ ${results.length} จาก ${files.length} request`);
  if (flags.includes('--save-example')) {
    const leaked = check().errors;
    if (leaked.length) throw new Stop(`example ที่บันทึกยังไม่ปลอดภัย ต้องแก้\n${leaked.map((e) => `- ${e}`).join('\n')}`);
  }
  return failed ? 1 : 0;
}

function main([command, ...args]) {
  if (command === 'run') return run(args);
  if (command !== 'check') throw new Stop('ใช้: bruno.mjs check | run [path ...] --env <ชื่อ> [--save-example] [--allow-write]');
  const { errors, noExample } = check();
  for (const error of errors) console.log(`❌ ${error}`);
  for (const name of noExample) console.log(`❌ ${name}: ยังไม่มี example จากการยิงจริง`);
  if (errors.length + noExample.length) return 1;
  console.log('✅ .bruno ถูกตามกฎ');
  return 0;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (error) {
  if (!(error instanceof Stop)) throw error;
  console.error(`⛔ ${error.message}`);
  process.exitCode = 2;
}
