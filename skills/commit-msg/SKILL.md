---
name: commit-msg
description: เขียน git commit message แบบ subject + body ใน code block เดียว พร้อม copy ไปวาง subject เป็น <gitmoji> <type>: <message> (type = feat, fix, chore, ci) ใส่เลขการ์ด Jira หลัง type ได้ถ้าระบุมา (<gitmoji> <type>: <JIRA-KEY> <message>) body เป็น bullet ภาษาไทยอธิบายสิ่งที่เปลี่ยน ใช้เมื่อผู้ใช้ขอให้เขียน commit message, ตั้งชื่อ commit หรือสรุปการแก้ไขเพื่อ commit
argument-hint: "[feat|fix|chore|ci] [JIRA-KEY] [บริบทเพิ่มเติม]"
allowed-tools: Bash(git status *), Bash(git diff *), Bash(git log *), Bash(git branch *)
---

# เขียน Git Commit Message

**กฎทุกไฟล์ใน `rules/` ต้องอ่านก่อนทำทุกอย่าง** ปกติถูกส่งมาให้แล้วในหัวข้อ "กฎของทีม ai-dev-team" ถ้าไม่เห็นหัวข้อนั้น ให้เปิดอ่านทุกไฟล์ใน `${CLAUDE_PLUGIN_ROOT}/rules/` ก่อนเริ่ม

งานนี้**อ่านอย่างเดียว** ห้าม `git add`, `git commit` หรือ `git push` เอง

## Context
- สถานะ: !`git status --short 2>&1 || true`
- Staged: !`git diff --cached --stat 2>&1 || true`

## ขั้นตอน
1. ถ้ามีไฟล์ staged ให้อ่าน `git diff --cached` และเขียน message จากส่วนนี้เท่านั้น
2. ถ้าไม่มีไฟล์ staged ให้อ่าน `git diff` แทน และบอกผู้ใช้หนึ่งบรรทัดว่ายังไม่ได้ stage
3. ถ้าการเปลี่ยนแปลงมีหลายเรื่องที่ไม่เกี่ยวกัน ให้แนะนำแยกเป็นหลาย commit พร้อม message ของแต่ละ commit (code block ละ commit) และไฟล์ที่ควรอยู่ใน commit นั้น
4. อ่าน `$ARGUMENTS` (สลับลำดับได้ ไม่สนตัวพิมพ์เล็ก/ใหญ่):
   - **type:** คำที่ตรงกับ `feat`, `fix`, `chore`, `ci` → ใช้ type นี้เลย ห้ามเปลี่ยน แม้ diff จะดูเหมือน type อื่น
     ถ้าไม่ได้ระบุ ให้เลือก type เองจาก diff
   - **เลขการ์ด Jira:** คำที่เป็นรูปแบบ `ตัวอักษร-ตัวเลข` เช่น `DCS-123` → แปลงเป็นตัวพิมพ์ใหญ่
     ถ้าไม่ได้ระบุ **ไม่ต้องใส่ ไม่ต้องหาจากชื่อ branch และไม่ต้องแจ้งเตือน**
   - ข้อความที่เหลือ ให้ใช้เป็นบริบทเพิ่มเติมในการเขียน message

## รูปแบบ

ไม่มีเลขการ์ด:
```
<icon> <type>: <message>

- <รายละเอียด>
- <รายละเอียด>
```

มีเลขการ์ด:
```
<icon> <type>: <JIRA-KEY> <message>

- <รายละเอียด>
- <รายละเอียด>
```

### Subject (บรรทัดแรก)
- **icon + type** เลือกได้แค่ 4 แบบนี้เท่านั้น (icon ตาม [gitmoji](https://gitmoji.dev) และต้องคู่กับ type เสมอ):

| icon | type | ใช้เมื่อ |
|---|---|---|
| ✨ | `feat` | เพิ่มหรือปรับ feature / พฤติกรรมของระบบ |
| 🐛 | `fix` | แก้ bug / แก้พฤติกรรมที่ผิด |
| 🔧 | `chore` | งานอื่นที่ไม่กระทบพฤติกรรม เช่น config, dependency, refactor, เอกสาร |
| 👷 | `ci` | pipeline / CI/CD / build / deploy |

  - `ci` เช่น `.gitlab-ci.yml`, GitHub Actions, Dockerfile สำหรับ build/deploy
- **เลขการ์ด Jira** (ถ้ามี): วางหลัง `<type>: ` ก่อน message ตัวพิมพ์ใหญ่ ไม่มีวงเล็บ เช่น `✨ feat: DBAA-512 add ...`
- **message:** ภาษาอังกฤษ ตัวพิมพ์เล็ก ขึ้นต้นด้วยคำสั่ง (imperative) เช่น `add`, `fix`, `change`, `remove` สั้นกระชับ ไม่มีจุดท้าย
- ไม่มี scope
- subject ต้องอ่านเข้าใจได้เองโดยไม่ต้องดู body (หลายเครื่องมือ เช่น Git Graph, `git log --oneline` แสดงแค่บรรทัดนี้)

### บรรทัดว่าง
- เว้นบรรทัดว่าง **1 บรรทัด** ระหว่าง subject กับ body เสมอ

### Body (ใส่ทุกครั้ง)
- ภาษาไทย เป็นรายการย่อยขึ้นต้นด้วย `-` (ไม่เว้นวรรคนำหน้า) ห้ามใช้ `*`
- อธิบาย**ผลลัพธ์ / พฤติกรรมที่เปลี่ยน และเหตุผล** ไม่ใช่ไล่ชื่อไฟล์หรือชื่อฟังก์ชัน
- ค่าทางเทคนิคครอบด้วย inline code เช่น `%<sku>%`, `POST /purchasing-items`, `414`
- 1–5 ข้อ แก้เล็กน้อยใช้ 1 ข้อพอ ไม่ต้องซ้ำกับ subject
- ห้ามเดาสิ่งที่ไม่มีใน diff

## Output
ตอบกลับ**เฉพาะ commit message ใน code block เดียว** (subject + บรรทัดว่าง + body) เพื่อให้ copy ไปวางในช่อง commit ได้ทีเดียว
ห้ามมีคำอธิบายอื่น ยกเว้นคำเตือนหนึ่งบรรทัด**นอก code block** ในกรณีที่ยังไม่ได้ stage หรือควรแยก commit

## ตัวอย่าง

`/ai-dev-team:commit-msg`
```
🐛 fix: search sku with contains instead of prefix

- เปลี่ยน where SKU LIKE `<sku>%` เป็น `%<sku>%` ให้ค้นหาเจอ SKU ที่มีคำค้นอยู่ตรงกลาง
- กรอง SKU ตามสิทธิ์ผู้ใช้งาน และ warehouse, location ที่กำหนดไว้
```

`/ai-dev-team:commit-msg DCS-123`
```
🐛 fix: DCS-123 add post purchasing-items search to avoid 414 on large bom id lists

- เพิ่ม `POST /purchasing-items/search` รับ id ใน body แทน query string
- แก้ปัญหา `414 URI Too Long` เมื่อ BOM มี id จำนวนมาก
```

`/ai-dev-team:commit-msg feat DCS-123`
```
✨ feat: DCS-123 group preship bom response by formula

- จัดกลุ่ม BOM ใน response ของ preship ตาม formula แทนการแยกตาม item
- formula เดียวกันที่ใช้หลาย item จะแสดงครั้งเดียว
```

`/ai-dev-team:commit-msg chore`
```
🔧 chore: update eslint config

- ปิด rule `no-console` ในไฟล์ script ที่ใช้ตอน build
```
