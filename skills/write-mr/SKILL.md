---
name: write-mr
description: สรุปสิ่งที่แก้ไขใน branch/merge request ปัจจุบันเป็น 2 ข้อความ ได้แก่ ข้อความแจ้งทีมรูปแบบ [FE/BE][ชื่อระบบ] พร้อม link MR และ description สำหรับวางในช่อง Description ของ GitLab MR พร้อม link การ์ด Jira (✨ feature / 🐛 bug / 🔧 chore / 👷 ci ตาม gitmoji) ใช้เมื่อผู้ใช้ขอให้เขียน MR, สรุป MR, เขียน MR description หรือสรุปสิ่งที่แก้ไขเพื่อแจ้งทีม
argument-hint: "[ชื่อระบบ] [target-branch] [JIRA-KEY ...]"
allowed-tools: Bash(git *), Bash(glab *)
---

# สรุปสิ่งที่แก้ไขสำหรับ Merge Request

**กฎทุกไฟล์ใน `rules/` ต้องอ่านก่อนทำทุกอย่าง** ปกติถูกส่งมาให้แล้วในหัวข้อ "กฎของทีม ai-dev-team" ถ้าไม่เห็นหัวข้อนั้น ให้เปิดอ่านทุกไฟล์ใน `${CLAUDE_PLUGIN_ROOT}/rules/` ก่อนเริ่ม

งานนี้**อ่านอย่างเดียว** ห้ามสร้าง/แก้ไข MR ห้าม commit ห้าม push

## Context
- Remote: !`git remote get-url origin 2>&1 || true`
- Branch ปัจจุบัน: !`git branch --show-current 2>&1 || true`
- MR ของ branch นี้: !`glab mr view 2>&1 | head -20`

## Arguments
`$ARGUMENTS` (ไม่บังคับทั้งหมด):
- **เลขการ์ด Jira** — ทุกคำที่เป็นรูปแบบ `ตัวอักษร-ตัวเลข` เช่น `DBAA-512` (ใส่ได้หลายใบ อยู่ตรงไหนก็ได้ แปลงเป็นตัวพิมพ์ใหญ่)
- คำที่เหลือ ตามลำดับ:
  - คำแรก = ชื่อระบบ เช่น `WEB-STOCK`
  - คำที่สอง = target branch

## ขั้นตอน
1. หา **target branch**: ใช้จาก argument ถ้ามี, ไม่งั้นใช้ target branch ของ MR ใน Context, ไม่งั้นใช้ `main`
2. อ่าน `git log --format="%s%n%b" origin/<target>..HEAD` และ `git diff origin/<target>...HEAD`
3. หา **link MR** จาก Context (`glab mr view`) ถ้าไม่มี MR ให้ใส่ `<ยังไม่มี MR>`
4. หา **FE หรือ BE**:
   - ชื่อ repo มี `front`, `fe`, `web`, `ui` หรือ diff เป็นไฟล์ frontend (.tsx, .jsx, .vue, .ts ฝั่ง UI, .css) → `FE`
   - ชื่อ repo มี `back`, `be`, `api`, `service` หรือ diff เป็นไฟล์ backend → `BE`
5. หา **ชื่อระบบ**: ใช้จาก argument ถ้ามี ถ้าไม่มีให้เดาจากชื่อ repo เป็นตัวพิมพ์ใหญ่ (เช่น `dc-newstock-front` → `WEB-STOCK`) ถ้าเดาไม่ได้ให้ใส่ `<ชื่อระบบ>`
6. หา **เลขการ์ด Jira** = รวมจาก 2 ที่ แล้วตัดตัวซ้ำ เรียงตามลำดับที่เจอ:
   - argument
   - commit message ใน branch (ขั้น 2) ที่มีรูปแบบ `DBAA-512` (เช่น `✨ feat: DBAA-512 ...`) หรือ `[DBAA-512]` ของ commit เก่า
   - ไม่หาจากชื่อ branch
   - ถ้าไม่เจอเลย ให้ตัดบรรทัด 🔗 Jira ออกจาก GitLab description ไม่ต้องแจ้งเตือน
7. จัดกลุ่มการแก้ไขเป็น**หัวข้อ** (feature/หน้าจอ/module ที่แก้) แต่ละหัวข้อมีรายการย่อย:
   - ✨ = feature ใหม่ / ปรับปรุง / เพิ่มความสามารถ
   - 🐛 = แก้ bug / แก้พฤติกรรมที่ผิด
   - 🔧 = config, dependency, refactor หรืองานอื่นที่ไม่กระทบพฤติกรรม
   - 👷 = pipeline / CI/CD / build / deploy
   (icon ตาม [gitmoji](https://gitmoji.dev) ชุดเดียวกับ `commit-msg`)
   หัวข้อและรายการย่อย**ต้องเหมือนกันทั้ง 2 ข้อความ** ต่างกันแค่รูปแบบ

## Output
ตอบกลับ**เฉพาะ 2 ส่วนนี้** แต่ละส่วนมีป้ายหนึ่งบรรทัดตามด้วย code block ห้ามมีคำอธิบายอื่น:

**📣 แจ้งทีม**
```
[<FE หรือ BE>][<ชื่อระบบ>]
🔗 <link merge request>
⭐ <หัวข้อการแก้ไข>
   - <✨|🐛|🔧|👷> <รายละเอียดการแก้ไข>
```

**🦊 GitLab MR description**
```
##### ⭐ <หัวข้อการแก้ไข>
- <✨|🐛|🔧|👷> <รายละเอียดการแก้ไข>
##### ⭐ <หัวข้อถัดไป>
- <✨|🐛|🔧|👷> <รายละเอียดการแก้ไข>
##### 🔗 https://digitalcommerceltd.atlassian.net/browse/<JIRA-KEY>
##### 🔗 https://digitalcommerceltd.atlassian.net/browse/<JIRA-KEY ถัดไป>
```

### กฎร่วม
- **ต้องครอบด้วย code block (```) เสมอ** เพื่อให้ copy ไปวางได้ทันทีโดยรูปแบบไม่เพี้ยน
- ห้ามใช้ `*` เป็นรายการย่อย
- หัวข้อสั้น กระชับ (ภาษาอังกฤษหรือไทยก็ได้ ตามชื่อ feature)
- รายละเอียดเขียนเป็นภาษาไทย อธิบายในมุมผลลัพธ์/พฤติกรรมที่เปลี่ยน ไม่ใช่ชื่อไฟล์หรือชื่อฟังก์ชัน
- ในรายละเอียด ให้ครอบค่าทางเทคนิคด้วย inline code (backtick เดี่ยว) เช่น pattern/query, ชื่อ field, ชื่อ column, ชื่อ API/endpoint, ค่า config, ค่าที่ผู้ใช้กรอก
  ตัวอย่าง: ช่อง search SKU where SKU LIKE `%<sku>%` ไม่ได้ ของเดิม where like `<sku>%`
- ห้ามเดาสิ่งที่ไม่มีใน diff

### เฉพาะ 📣 แจ้งทีม
- รายการย่อยใช้ `-` เว้นวรรค 3 ช่องข้างหน้า
- ถ้ามีหลายหัวข้อ ให้ขึ้น `⭐` ใหม่ทีละหัวข้อ

### เฉพาะ 🦊 GitLab MR description
- หัวข้อใช้ `##### ⭐ ` (heading ระดับ 5 ของ markdown)
- รายการย่อยใช้ `-` ชิดซ้าย ไม่เว้นวรรคข้างหน้า
- ไม่เว้นบรรทัดว่างระหว่างหัวข้อ
- link Jira อยู่ท้ายสุด บรรทัดละใบ รูปแบบ `##### 🔗 https://digitalcommerceltd.atlassian.net/browse/<KEY>`
- ไม่ต้องมี `[FE/BE][ระบบ]` และไม่ต้องมี link MR

## ตัวอย่าง

`/ai-dev-team:write-mr WEB-STOCK DBAA-512 DBAA-513`

**📣 แจ้งทีม**
```
[FE][WEB-STOCK]
🔗 https://gitlab.com/dcapp-e/dc-newstock-front/-/merge_requests/92
⭐ Filter และ Pagination ผ่าน params บน URL
   - ✨ ทำให้สามารถคัดลอก URL ในหน้าเอกสารเพื่อส่งตัวคัดกรองให้กันได้
⭐ ข้อความล้นหน้ากระดาษ (ใบจัด / ใบส่ง)
   - 🐛 การแสดงผลการพิมพ์เอกสารผิดพลาดในบางสถานการณ์ (รายละเอียดยาวเกินไป)
```

**🦊 GitLab MR description**
```
##### ⭐ Filter และ Pagination ผ่าน params บน URL
- ✨ ทำให้สามารถคัดลอก URL ในหน้าเอกสารเพื่อส่งตัวคัดกรองให้กันได้
##### ⭐ ข้อความล้นหน้ากระดาษ (ใบจัด / ใบส่ง)
- 🐛 การแสดงผลการพิมพ์เอกสารผิดพลาดในบางสถานการณ์ (รายละเอียดยาวเกินไป)
##### 🔗 https://digitalcommerceltd.atlassian.net/browse/DBAA-512
##### 🔗 https://digitalcommerceltd.atlassian.net/browse/DBAA-513
```
