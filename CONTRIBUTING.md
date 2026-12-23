# การแก้และเพิ่มของในทีม

สำหรับคนที่จะแก้ทีมนี้ ถ้าแค่จะใช้งาน ดู [README.md](README.md)

## 🧭 อยากแก้อะไร ไปที่ไหน

| อยากแก้ | ไฟล์ |
|---|---|
| กฎที่ทุกคนต้องทำตาม | `rules/team.md` |
| กฎของ `.bruno` | `rules/bruno.md` |
| ลำดับงาน จุดที่ต้องอนุมัติ จำนวนรอบ | `skills/krobjob/SKILL.md` |
| นิสัยและรูปแบบรายงานของแต่ละตัว | `agents/<ชื่อ>.md` |
| สิ่งที่ Reviewer ตรวจ | `skills/self-review/checklist.md` |
| กฎเรื่องไฟล์ unit test | `skills/unit-test/SKILL.md` |
| วิธีเทสต์หน้าเว็บ | `skills/playwright-test/guide.md` |
| config เริ่มต้นของ Playwright | `skills/playwright-test/templates/playwright.config.ts` |
| รูปแบบ request ใน `.bruno` | `skills/bruno-api/SKILL.md` |
| รูปแบบ comment ของ function | `skills/self-review/references/comment-style.md` |
| คำสั่งที่ถูกบล็อก | `hooks/guard.mjs` |
| การยิง API และการซ่อนความลับ | `skills/bruno-api/scripts/bruno.mjs` |

<br>

---

## 📁 โครงสร้าง

```
nan-corporation/
├── .claude-plugin/
│   ├── plugin.json          ชื่อและ version ของ plugin
│   └── marketplace.json     ให้ติดตั้งจาก repo นี้ได้
├── agents/                  สมาชิกในทีม ไฟล์ละตัว
├── skills/<ชื่อ>/          คำสั่ง /ai-dev-team:<ชื่อ>
│   ├── SKILL.md             คำสั่งหลัก (บังคับ)
│   ├── references/          เอกสารประกอบ
│   └── scripts/             โค้ดที่ skill ใช้
├── rules/                   กฎ ส่งให้ทุกคนอัตโนมัติ
├── hooks/
│   ├── hooks.json           บอก Claude Code ว่าจะรันอะไรเมื่อไหร่
│   ├── load-rules.mjs       ส่งกฎตอน session และ agent เริ่ม
│   └── guard.mjs            บล็อก push และการเปิด .env
└── tests/                   เทสต์ของ hooks และตัวยิง API
```

**กฎ คำแนะนำ หรือตัวบล็อก**
- ทุกคนต้องทำตามเสมอ → `rules/`
- วิธีทำงานเฉพาะเรื่อง → `skills/`
- พลาดครั้งเดียวก็เสียหาย → เพิ่มตัวบล็อกใน `hooks/` คู่กับกฎ เพราะข้อความอย่างเดียว agent อาจทำผิดได้

<br>

---

## ➕ เพิ่มของใหม่

### กฎ

วางไฟล์ `.md` ใน `rules/` ได้เลย ไม่ต้องแก้ agent `team.md` จะถูกส่งก่อนเสมอ

เขียนให้สั้น กฎทั้งหมดรวมกันควรไม่เกิน 9,500 ตัวอักษร ไฟล์ที่เกินจะถูกส่งเป็นรายชื่อให้ agent เปิดอ่านเอง

### Skill

สร้าง `skills/<ชื่อ>/SKILL.md` ใช้ตัวพิมพ์เล็กคั่นด้วย `-` และชื่อโฟลเดอร์ต้องตรงกับ `name`

```markdown
---
name: <ชื่อ>
description: <ทำอะไร> ใช้เมื่อผู้ใช้ขอให้ <สถานการณ์>
argument-hint: "[param]"
---

# <ชื่อที่คนอ่าน>

**กฎทุกไฟล์ใน `rules/` ต้องอ่านก่อนทำทุกอย่าง** ปกติถูกส่งมาให้แล้วในหัวข้อ "กฎของทีม ai-dev-team" ถ้าไม่เห็นหัวข้อนั้น ให้เปิดอ่านทุกไฟล์ใน `${CLAUDE_PLUGIN_ROOT}/rules/` ก่อนเริ่ม

ขอบเขต: $ARGUMENTS

## ขั้นตอน
1. ...

## Output
...
```

- `description` คือสิ่งที่ Claude ใช้ตัดสินใจว่าจะเรียก skill เมื่อไหร่ ต้องบอกทั้ง "ทำอะไร" และ "ใช้ตอนไหน"
- อ้างไฟล์ใน plugin ด้วย `${CLAUDE_PLUGIN_ROOT}/...` ห้ามใส่ path ของเครื่องตัวเอง
- ถ้าใส่คำสั่งแบบ `` !`command` `` ให้ต่อท้ายด้วย `|| true` ไม่อย่างนั้นถ้าคำสั่งพลาด skill จะไม่ทำงานทั้งตัว

### Agent

1. สร้าง `agents/<สัตว์>-<บทบาท>.md` เช่น `fox-planner.md` โดยลอกโครงจากตัวที่มีอยู่
2. ให้ `tools` เท่าที่จำเป็น ตัวที่ไม่ต้องแก้ไฟล์ไม่ควรมี `Edit` และ `Write`
3. กำหนดรูปแบบ output ให้ชัด ถ้าผลมีผลต่อ flow ให้บรรทัดแรกเป็น `VERDICT: ...`
4. เพิ่มลำดับการเรียก `ai-dev-team:<ชื่อ>` ใน `skills/krobjob/SKILL.md`
5. เพิ่มในตารางทีมของ `README.md`

กฎใน `rules/` และตัวบล็อกจะใช้กับ agent ใหม่เอง agent มองไม่เห็นบทสนทนาและถามผู้ใช้ไม่ได้ ผู้ที่เรียกจึงต้องส่งข้อมูลให้ครบ

<br>

---

## ✅ แนวทางที่ใช้ร่วมกัน

- **เขียนเรื่องเดียวไว้ที่เดียว** ไฟล์อื่นให้อ้างถึง ไม่คัดลอก
- **ภาษาไทย สั้น บอกเหตุผล** คำสั่งที่มีเหตุผล agent จะทำตามได้ดีกว่า
- **ห้ามเดา ห้ามรายงานผลที่ไม่ได้รันจริง** ทุกตัวต้องยึดข้อนี้
- **ห้ามใส่ความลับในไฟล์** ใช้ชื่อ environment variable
- **แก้ `hooks/` หรือ `skills/bruno-api/scripts/` ต้องแก้เทสต์ใน `tests/` ด้วย** ใช้เฉพาะของที่มากับ Node.js ไม่เพิ่ม dependency
- **เปลี่ยนวิธีใช้ ต้องแก้ `README.md`** ในงานเดียวกัน

<br>

---

## 🧪 ทดสอบ

รันในโฟลเดอร์ `C:\Claude\nan-corporation`

```bash
claude plugin validate . --strict
node --test
```

- เทสต์ที่ยิง API จำลองต้องมี `bru` ถ้าไม่มีจะถูกข้าม ให้ติดตั้งด้วย `npm install -g @usebruno/cli`
- ถ้าแก้ agent, skill หรือกฎ เทสต์ข้างบนไม่ได้ตรวจว่า agent ทำตามหรือไม่ ให้เปิด Claude Code ใหม่ แล้วลองกับงานเล็กหนึ่งงาน

**ลองโดยไม่ต้องติดตั้ง** รันในโปรเจกต์แอป

```bash
claude --plugin-dir C:\Claude\nan-corporation
```

<br>

---

## 🚀 ส่งการเปลี่ยนแปลง

1. เพิ่ม `version` ใน [`plugin.json`](.claude-plugin/plugin.json) ถ้าไม่เพิ่ม เครื่องที่ติดตั้งจาก Git จะไม่ได้ของใหม่
   - เพิ่มความสามารถ → เลขกลาง (`0.1.0` → `0.2.0`)
   - แก้ของเดิม → เลขท้าย (`0.1.0` → `0.1.1`)
2. รัน [ทดสอบ](#-ทดสอบ) ให้ผ่าน
3. commit ตามรูปแบบของ `/ai-dev-team:commit-msg`

   | icon | type | ใช้เมื่อ |
   |---|---|---|
   | ✨ | `feat` | เพิ่มหรือปรับความสามารถ |
   | 🐛 | `fix` | แก้สิ่งที่ทำงานผิด |
   | 🔧 | `chore` | เอกสาร version จัดไฟล์ |
   | 👷 | `ci` | pipeline |

4. push เองใน terminal เพราะตัวบล็อกไม่ให้ Claude push
5. เครื่องที่ติดตั้งจาก Git ให้อัปเดต แล้วเปิด Claude Code ใหม่

   ```bash
   claude plugin marketplace update ai-dev-team
   claude plugin update ai-dev-team@ai-dev-team
   ```

repo นี้ควรเป็น private เพราะ `skills/write-mr` มีลิงก์ Jira และ GitLab ของบริษัท

<br>

---

## 📚 ที่มาของ skill

ลอกจาก `nan-claude-tools` (nan-tools 0.6.1) เป็นคนละชุดกัน แก้ที่หนึ่งจะไม่เปลี่ยนอีกที่

| ที่นี่ | ต้นฉบับ | สิ่งที่เปลี่ยน |
|---|---|---|
| `self-review` | `nan-self-review` | เปลี่ยนชื่อคำสั่ง และ Reviewer ใช้ checklist ชุดเดียวกัน |
| `commit-msg`, `write-mr` | `nan-commit-msg`, `nan-write-mr` | เปลี่ยนชื่อคำสั่ง |
| `bruno-api` | `nan-api-test` | ใช้เฉพาะ Bruno เก็บใน `.bruno` และเพิ่มตัวยิงที่ซ่อนความลับ |
| `playwright-test` | `nan-api-test` | เอากฎการเทสต์และความปลอดภัยมาใช้กับหน้าเว็บ |
| `skills/self-review/references/comment-style.md` | `nan-func-comment` | เอาเฉพาะรูปแบบ comment |
| `krobjob`, `unit-test` | ไม่มี | เขียนใหม่ |
