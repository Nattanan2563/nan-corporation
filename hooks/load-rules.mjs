// ส่งกฎทุกไฟล์ใน rules/ เข้า context ตอน agent หรือ session เริ่ม จะได้ไม่ขึ้นกับว่า agent เลือกอ่านเองหรือไม่
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Claude Code ตัดข้อความจาก hook ที่เกิน 10,000 ตัวอักษร
const LIMIT = 9500;
const ROOT = fileURLToPath(new URL('..', import.meta.url)).replaceAll('\\', '/').replace(/\/$/, '');

// * รวมกฎทุกไฟล์ โดยให้ team.md มาก่อน ถ้ายาวเกิน จะส่งเฉพาะที่พอดีและสั่งให้เปิดอ่านไฟล์ที่เหลือ
function buildRules(isSubagent) {
  const files = readdirSync(`${ROOT}/rules`)
    .filter((name) => name.endsWith('.md'))
    .sort((a, b) => (b === 'team.md') - (a === 'team.md') || a.localeCompare(b));
  const scope = isSubagent
    ? 'ต้องทำตามทุกข้อก่อนทำสิ่งอื่น'
    : 'ใช้เมื่อทำงานผ่านคำสั่ง /ai-dev-team:* ทุกคำสั่ง นอกงานของทีม ให้ทำตามคำสั่งของผู้ใช้ ยกเว้นการ push ที่ห้ามเสมอ';
  let text = `# กฎของทีม ai-dev-team\n\n${scope}\nไฟล์ที่กฎอ้างถึงอยู่ใน ${ROOT}/`;
  const unread = [];
  for (const name of files) {
    const section = `\n\n<!-- rules/${name} -->\n${readFileSync(`${ROOT}/rules/${name}`, 'utf8').trim()}`;
    if (text.length + section.length <= LIMIT) text += section;
    else unread.push(`${ROOT}/rules/${name}`);
  }
  if (unread.length) text += `\n\n**ยังมีกฎที่ยาวเกินจะแสดง ต้องเปิดอ่านให้ครบก่อนเริ่มงาน:**\n${unread.map((path) => `- ${path}`).join('\n')}`;
  return text;
}

const { hook_event_name: hookEventName } = JSON.parse(readFileSync(0, 'utf8'));
const additionalContext = buildRules(hookEventName === 'SubagentStart');
process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName, additionalContext } }));
