// ตัวล็อกกฎของทีม (ดู rules/) — exit 2 = ไม่ให้ทำ และส่งข้อความใน stderr กลับไปให้ agent
import { readFileSync } from 'node:fs';

const GIT_OPTIONS_WITH_VALUE = ['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--exec-path'];
const RUNS_NEXT_TOKEN = /^(-\w*c|-command|\/c|eval|iex|invoke-expression)$/i;
const SECRET_FILE = /(^|[\s/\\'"=:(<>@])\.env(?!\.(example|sample|template)\b)(?![\w-])/i;

// * แยกคำสั่ง shell เป็นชุดคำ โดยตัดที่ ; & | ( ) และขึ้นบรรทัดใหม่ แต่ไม่ตัดในเครื่องหมายคำพูด
function splitCommands(text) {
  const commands = [[]];
  let word = '';
  let hasWord = false;
  let quote = null;
  const endWord = () => {
    if (hasWord) commands.at(-1).push(word);
    word = '';
    hasWord = false;
  };
  for (const char of text.replace(/[\\`]\r?\n/g, ' ')) {
    if (quote) {
      if (char === quote) quote = null;
      else word += char;
    } else if (char === '"' || char === "'") {
      quote = char;
      hasWord = true;
    } else if (/[;&|()`{}\r\n]/.test(char)) {
      endWord();
      commands.push([]);
    } else if (/\s/.test(char)) {
      endWord();
    } else {
      word += char;
      hasWord = true;
    }
  }
  endWord();
  return commands.filter((words) => words.length > 0);
}

const programName = (word) => word.split(/[/\\]/).at(-1).replace(/\.(exe|cmd)$/i, '').toLowerCase();

// * บอกว่าคำสั่งนี้ส่งโค้ดขึ้น remote หรือไม่ รวมคำสั่งที่ซ้อนอยู่ใน bash -c, eval และ $(...)
// ! จับไม่ได้ถ้า push ซ่อนอยู่ในไฟล์ script จึงต้องมีกฎใน rules/team.md คู่กัน
function pushesCode(text) {
  return splitCommands(text).some((words) =>
    words.some((word, i) => {
      const nested = /\s/.test(word) && (RUNS_NEXT_TOKEN.test(words[i - 1] ?? '') || /\$\(|`/.test(word));
      if (nested && pushesCode(word.replace(/\$\(/g, ';'))) return true;

      const rest = words.slice(i + 1);
      const program = programName(word);
      if (program === 'git') return gitPushes(rest);
      if (program === 'glab') return rest[0] === 'mr' && rest.some((w) => /^(--push|--fill|-f)$/.test(w));
      if (program === 'gh') return rest[0] === 'repo' && (rest[1] === 'sync' || rest.includes('--push'));
      return false;
    }),
  );
}

function gitPushes(args) {
  if (args.some((arg, i) => /alias\./.test(arg) && /push|send-pack/.test(args.slice(i, i + 2).join(' ')))) return true;
  let i = 0;
  while (args[i]?.startsWith('-')) i += GIT_OPTIONS_WITH_VALUE.includes(args[i]) ? 2 : 1;
  const [command, sub] = args.slice(i);
  return ['push', 'send-pack'].includes(command) || (['subtree', 'lfs'].includes(command) && sub === 'push');
}

const runsBruno = (text) =>
  splitCommands(text).some((words) => words.some((word, i) => programName(word) === 'bru' && words[i + 1] === 'run'));

// * คืนเหตุผลที่ไม่ให้ทำ หรือ null ถ้าทำได้
// ! ห้าม push ใช้กับทุก session ที่เปิด plugin นี้ ส่วนข้ออื่นใช้กับ agent ของทีม
function reasonToBlock({ tool_name: tool, tool_input: input = {}, agent_type: agent = '' }) {
  const isTeamAgent = agent.startsWith('ai-dev-team:');
  const isShell = tool === 'Bash' || tool === 'PowerShell';
  const command = isShell ? (input.command ?? '') : '';

  if (isShell && pushesCode(command)) {
    return 'กฎของทีม: ห้าม push โค้ด ให้ผู้ใช้ push เองใน terminal ห้ามหาวิธีอื่นเพื่อเลี่ยง';
  }
  if (isShell && isTeamAgent && runsBruno(command)) {
    return 'กฎของทีม: ห้ามเรียก bru run ตรงๆ เพราะผลอาจมี secret ให้ใช้ skills/bruno-api/scripts/bruno.mjs ของ plugin ตาม rules/bruno.md';
  }
  const target = isShell ? command : [input.file_path, input.path, input.glob, tool === 'Glob' ? input.pattern : ''].filter(Boolean).join(' ');
  if (SECRET_FILE.test(target) && (isTeamAgent || /\.bruno/.test(target))) {
    return 'กฎของทีม: ห้ามเปิดหรือแก้ไฟล์ .env ใช้ .env.example แทน และให้ผู้ใช้ใส่ค่าจริงเอง';
  }
  return null;
}

const reason = reasonToBlock(JSON.parse(readFileSync(0, 'utf8')));
if (reason) {
  process.stderr.write(reason);
  process.exitCode = 2;
}
