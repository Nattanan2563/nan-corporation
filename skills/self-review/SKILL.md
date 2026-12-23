---
name: self-review
description: ตรวจโค้ดของตัวเองก่อนเปิด MR/PR ตาม checklist ทั่วไป (ของที่ลืมลบ, ความลับ, hardcode, error handling, security, performance, ขอบเขต MR, test) แล้วรายงานพร้อมเลขบรรทัด ไม่แก้โค้ดเอง ใช้เมื่อผู้ใช้ขอให้ self review, ตรวจก่อนเปิด MR, เช็กโค้ดก่อนส่ง review
argument-hint: "[target-branch] [--staged]"
allowed-tools: Bash(git status *), Bash(git fetch *), Bash(git diff *), Bash(git log *), Bash(git branch *), Bash(git symbolic-ref *), Bash(git ls-files *), Read, Grep, Glob
---

# Self Review

**กฎทุกไฟล์ใน `rules/` ต้องอ่านก่อนทำทุกอย่าง** ปกติถูกส่งมาให้แล้วในหัวข้อ "กฎของทีม ai-dev-team" ถ้าไม่เห็นหัวข้อนั้น ให้เปิดอ่านทุกไฟล์ใน `${CLAUDE_PLUGIN_ROOT}/rules/` ก่อนเริ่ม

ตรวจโค้ดของตัวเองก่อนส่งให้คนอื่น review

งานนี้**อ่านอย่างเดียว** ห้ามแก้ไฟล์, `git add`, commit หรือ push — รายงานอย่างเดียว ให้ผู้ใช้ตัดสินใจเอง

## Context
- Branch ปัจจุบัน: !`git branch --show-current 2>&1 || true`
- Default branch ของ remote: !`git symbolic-ref --short refs/remotes/origin/HEAD 2>&1 || true`
- สถานะ: !`git status --short 2>&1 || true`

## Arguments
`$ARGUMENTS`:
- **--staged** — ตรวจเฉพาะไฟล์ที่ `git add` แล้ว (`git diff --cached`)
- **target-branch** — branch ที่จะ merge เข้า ค่าเริ่มต้น = default branch ของ remote จาก Context (ถ้าหาไม่ได้ใช้ `main`)
  - ค่าใน Context มี `origin/` นำหน้าอยู่แล้ว (เช่น `origin/master`) ให้ตัด `origin/` ออกก่อนใช้เป็น `<target>`

## ขั้นตอน

1. **เลือก diff**
   - `--staged` → `git diff --cached`
   - ไม่งั้น:
     1. `git fetch origin <target>` เพื่อให้เทียบกับของล่าสุด ถ้า fetch ไม่ได้ (เช่น ไม่มี network) ให้ใช้ค่าที่มีในเครื่องและแจ้งในรายงาน
     2. `git diff origin/<target>...HEAD` = commit ใน branch
     3. ถ้ามีไฟล์ที่ยังไม่ commit ให้ตรวจ `git diff HEAD` และไฟล์ใหม่จาก `git ls-files --others --exclude-standard` ด้วย แล้วแจ้งในรายงานว่ารวมไฟล์ที่ยังไม่ commit
   - หยุดและบอกผู้ใช้เมื่อ**ทุก diff ที่เลือกว่างทั้งหมด**เท่านั้น ถ้า branch ไม่มี commit ใหม่แต่มีไฟล์ที่ยังไม่ commit ให้ตรวจต่อ

2. **อ่านกฎของ project (ถ้ามี)**
   - ถ้ามีไฟล์ `.claude/self-review.md` ใน repo ให้อ่านและใช้เป็น checklist เพิ่มเติม (กฎของ project มาก่อน checklist ทั่วไป)

3. **ตรวจตาม [checklist.md](checklist.md)**
   - ตรวจเฉพาะ**บรรทัดที่เพิ่มหรือแก้**ใน diff ไม่ต้องรายงานปัญหาในโค้ดเดิมที่ไม่ได้แตะ
   - เปิดอ่านไฟล์เต็มเมื่อต้องการบริบท (เช่น ดูว่ามี validation อยู่ก่อนหน้าแล้วหรือไม่)
   - ใช้ checklist เฉพาะภาษาให้ตรงกับไฟล์ที่เปลี่ยน

4. **กรองก่อนรายงาน**
   - รายงานเฉพาะที่**มีหลักฐานในโค้ด** ระบุไฟล์และบรรทัดได้ ห้ามเดา
   - ไม่รายงานเรื่อง style/format ที่ linter จัดการได้ (indent, quote, semicolon)
   - ถ้าไม่แน่ใจว่าเป็นปัญหาจริง ให้ใส่ใน ⚠️ พร้อมบอกว่าทำไมควรดู ไม่ใส่ใน ❌
   - รวมปัญหาเดียวกันที่เกิดหลายที่เป็นข้อเดียว แล้วระบุทุกตำแหน่ง

5. **ตรวจ comment ของ function** (ดู [รูปแบบ comment](references/comment-style.md))
   - หา function / method ที่**เพิ่มใหม่ หรือแก้ logic** ใน diff
   - ไม่มี comment อธิบายอยู่ข้างบน → ใส่ใน ⚠️ และเขียน comment ที่แนะนำ
   - มี comment แต่**ไม่ตรงกับการทำงานหลังแก้แล้ว** → ใส่ใน ⚠️ และเขียน comment ใหม่ที่ถูกต้อง
   - ข้าม: function ที่สั้นและชื่อบอกหน้าที่ชัดอยู่แล้ว (getter/setter, wrapper 1–2 บรรทัด), test case, โค้ดที่ generate อัตโนมัติ
   - ไม่เกิน 10 function ต่อรายงาน เรียงตามความสำคัญ (public / ซับซ้อน ก่อน)

6. **แนะนำขั้นต่อไป** เลือกเฉพาะที่เกี่ยวข้อง:
   - แก้ query, auth, input จากผู้ใช้ → `/security-review`
   - logic ซับซ้อนหรือแก้เยอะ → `/code-review`
   - เพิ่ม/แก้หน้าเว็บ → `/ai-dev-team:playwright-test`
   - เพิ่ม/แก้ API endpoint → `/ai-dev-team:bruno-api`
   - มี function ที่ต้องเพิ่ม/แก้ comment → ให้ผู้ใช้ copy จากหัวข้อ 💬 ท้ายรายงาน
   - ไม่มีปัญหาแล้ว → `/ai-dev-team:commit-msg` หรือ `/ai-dev-team:write-mr`

## Output

```
🔍 Self Review — <branch> → <target> (<จำนวน> files, +<เพิ่ม> -<ลบ>)

❌ ต้องแก้ (<จำนวน>)
   - <file>:<line> — <ปัญหา> → <วิธีแก้สั้นๆ>

⚠️ ควรดู (<จำนวน>)
   - <file>:<line> — <สิ่งที่ควรตรวจ และเหตุผล>

✅ ผ่าน: <หมวดที่ตรวจแล้วไม่พบปัญหา คั่นด้วย ,>

▶️ แนะนำต่อ: <คำสั่ง> (<เหตุผล>)
```

ถ้ามี function ที่ควรเพิ่ม/แก้ comment ให้ต่อท้ายรายงานด้วยหัวข้อ **💬 Comment ที่แนะนำ** และแยก code block ละ function (ใช้ภาษาตามไฟล์ เพื่อให้ copy ไปวางเหนือ function ได้ทันที):

````
💬 Comment ที่แนะนำ

`<file>:<line>` — `<ชื่อ function>()`
```<ภาษา>
// * <หน้าที่ของ function>
// ! <ข้อควรระวัง>
```
````

- function ที่แนะนำ comment ต้องมีข้อใน ⚠️ ด้วย (`<file>:<line> — <ชื่อ function>() ไม่มี comment` หรือ `comment ไม่ตรงกับการทำงาน`)
- ถ้าไม่มี function ที่ต้องแนะนำ ให้ตัดหัวข้อ 💬 ออก และใส่ "comment" ใน ✅ ผ่าน

- ❌ = ถ้าไม่แก้จะเกิดปัญหาจริง (bug, ความลับหลุด, security, ข้อมูลผิด)
- ⚠️ = อาจเป็นปัญหา หรือเป็นเรื่องความเรียบร้อยที่ reviewer จะทัก
- หมวดที่ไม่มีข้อ ให้ตัดหัวข้อนั้นออก
- ถ้าไม่พบอะไรเลย ให้เขียน `✅ ไม่พบปัญหา` แล้วตามด้วย ▶️
- ค่าทางเทคนิคครอบด้วย inline code
- ภาษาไทย กระชับ หนึ่งบรรทัดต่อข้อ
- งานนี้ยังเป็น**อ่านอย่างเดียว** — comment ที่แนะนำให้ผู้ใช้ copy ไปวางเอง ห้ามแก้ไฟล์
