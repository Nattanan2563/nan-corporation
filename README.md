# ทีมครบจบ (ai-dev-team)

ทีม AI Agent 4 ตัวสำหรับ [Claude Code](https://code.claude.com/docs) สั่งงานครั้งเดียว แล้วทีมวางแผน เขียนโค้ด รีวิว และเทสต์ให้

```
/ai-dev-team:krobjob เพิ่มปุ่ม export รายการสินค้าเป็น CSV
```

คุณตัดสินใจ 2 จุด คือ **อนุมัติแผน** ก่อนเริ่มเขียนโค้ด และ **commit / push เอง** ตอนจบ

**สารบัญ:** [ทีม](#-ทีม) · [ติดตั้ง](#-ติดตั้ง) · [งานแรก](#-งานแรก) · [คำสั่ง](#-คำสั่งทั้งหมด) · [กฎ](#-กฎของทีม) · [API](#-เทสต์-api-ด้วย-bruno) · [หน้าเว็บ](#-เทสต์หน้าเว็บด้วย-playwright) · [ตั้งค่าแต่ละแอป](#-ตั้งค่าแต่ละแอป) · [แก้ปัญหา](#-แก้ปัญหา)

<br>

---

## 👥 ทีม

| ชื่อ | บทบาท | หน้าที่ |
|---|---|---|
| 🦊 **Fox** `fox-planner` | Planner | อ่านโจทย์และโค้ด แล้วเขียนแผนกับเกณฑ์ว่าแบบไหนถือว่าเสร็จ |
| 🐝 **Bee** `bee-developer` | Developer | เขียนโค้ดพร้อมไฟล์เทสต์เสมอ ถ้ามี API จะทำ `.bruno` และยิงจริง |
| 🦅 **Hawk** `hawk-reviewer` | Reviewer | ตรวจโค้ดเทียบกับแผนและ checklist ไม่แก้โค้ดเอง |
| 🐻 **Bear** `bear-tester` | Tester | เทสต์หน้าเว็บด้วย Playwright และเทสต์ API ด้วย `.bruno` |

<br>

---

## 📦 ติดตั้ง

**1. เตรียมเครื่อง**

| ต้องมี | ใช้ทำอะไร |
|---|---|
| Claude Code | รันทีม |
| Node.js | รันตัวบล็อกและ Playwright **จำเป็นเสมอ** ถ้าไม่มี Claude จะรันคำสั่งและเปิดไฟล์ไม่ได้เมื่อเปิด plugin นี้ |
| Bruno CLI | เฉพาะแอปที่มี API: `npm install -g @usebruno/cli` |

**2. ติดตั้ง plugin**

```bash
claude plugin marketplace add C:\Claude\nan-corporation
claude plugin install ai-dev-team@ai-dev-team
```

เครื่องอื่นให้เปลี่ยน path เป็น `https://github.com/Nattanan2563/nan-corporation.git` (หลัง push แล้ว)

**3. ตรวจ**

เปิด Claude Code ใหม่ในโปรเจกต์แอป แล้วพิมพ์ `/ai-dev-team` ควรเห็นคำสั่งขึ้นมา

<br>

---

## 🚀 งานแรก

แนะนำให้เริ่มจากงานเล็กๆ ในแอปที่เปิดบนเครื่องตัวเองได้

```
/ai-dev-team:krobjob แก้ช่องค้นหาให้เจอ SKU ที่มีคำค้นอยู่ตรงกลาง
```

1. **Fox** เสนอแผนและเกณฑ์ `AC1`, `AC2`, ...
2. **คุณ** อนุมัติ หรือบอกว่าอยากแก้ตรงไหน
3. **Bee** เขียนโค้ดและไฟล์เทสต์ แล้วรันให้ผ่าน
4. **Hawk** รีวิว ถ้ามีข้อ ❌ จะส่งกลับให้ Bee แก้
5. **Bear** เทสต์จริง ถ้าเจอบั๊กจะส่งกลับให้ Bee แล้วรีวิวและเทสต์ใหม่
6. ทีมสรุปผลตามเกณฑ์ทีละข้อ
7. **คุณ** ดู diff, `git add` ไฟล์ที่ต้องการ, ใช้ `/ai-dev-team:commit-msg` ร่างข้อความ แล้ว commit และ push เอง

ทีมวนแก้ไม่เกิน 3 รอบ ถ้ายังไม่ผ่านจะหยุดและบอกว่าเหลืออะไร

งานหนึ่งชิ้นเรียก agent อย่างน้อย 4 ครั้ง จึงใช้ token มากกว่าสั่ง Claude ตรงๆ งานแก้เล็กน้อย เช่น แก้คำผิด ไม่ต้องใช้ทั้งทีม

<br>

---

## 🧰 คำสั่งทั้งหมด

ทุกคำสั่งขึ้นต้นด้วย `/ai-dev-team:`

| คำสั่ง | ใช้เมื่อ | ตัวอย่าง |
|---|---|---|
| `krobjob` | ให้ทั้งทีมทำงานหนึ่งชิ้นจนจบ | `/ai-dev-team:krobjob แก้บั๊กค้นหา SKU ไม่เจอ` |
| `unit-test` | เขียนไฟล์ unit test ให้โค้ดที่มีอยู่ | `/ai-dev-team:unit-test src/sku.service.ts` |
| `bruno-api` | ทำ `.bruno` ให้ API ที่มีอยู่ | `/ai-dev-team:bruno-api stock` |
| `playwright-test` | เทสต์หน้าเว็บอย่างเดียว | `/ai-dev-team:playwright-test หน้า login http://localhost:3000` |
| `self-review` | ตรวจโค้ดตัวเองก่อนเปิด MR | `/ai-dev-team:self-review develop` |
| `commit-msg` | ร่าง commit message ไม่ commit ให้ | `/ai-dev-team:commit-msg feat DCS-123` |
| `write-mr` | สรุป MR หลัง commit แล้ว | `/ai-dev-team:write-mr WEB-STOCK develop DBAA-512` |

`write-mr` ใส่ลิงก์ Jira และรูปแบบ GitLab ของบริษัทไว้ ถ้ามี `glab` จะดึงลิงก์ MR มาให้ด้วย

<br>

---

## 🔒 กฎของทีม

กฎทุกไฟล์ใน [`rules/`](rules/) ถูกส่งให้ทุก agent ก่อนเริ่มงาน

| กฎ | บังคับอย่างไร |
|---|---|
| ห้าม push โค้ดโดยเด็ดขาด | มีตัวบล็อก ใช้กับ Claude ทุก session ที่เปิด plugin นี้ คุณ push เองใน terminal ได้ตามปกติ |
| ห้ามเห็น secret | มีตัวบล็อกไม่ให้ทีมเปิด `.env` และตัวยิง API ซ่อนความลับก่อนแสดงผล |
| ห้ามยิงหรือเทสต์กับ production | มีตัวตรวจชื่อ host ก่อนยิง |
| ห้าม commit, merge, deploy | เป็นคำสั่งที่ agent ต้องทำตาม ไม่มีตัวบล็อก |

**ตัวบล็อกกันได้ไม่หมด** เช่น push ที่ซ่อนอยู่ในไฟล์ script จะจับไม่ได้ จึงควรตั้ง protected branch บน GitHub หรือ GitLab และดู diff ก่อน commit ทุกครั้ง

<br>

---

## 🐶 เทสต์ API ด้วย Bruno

API ทุกเส้นอยู่ในโฟลเดอร์ `.bruno/` ที่รากของ repo แอป เปิดด้วยแอป Bruno ได้เลย Bee เป็นคนทำ Bear เป็นคนใช้

**สิ่งที่คุณต้องทำเอง:** คัดลอก `.bruno/.env.example` เป็น `.bruno/.env` แล้วใส่ค่าจริง **อย่าส่งค่าในแชต**

ยิงเองจากรากของ repo แอป

```bash
node C:\Claude\nan-corporation\skills\bruno-api\scripts\bruno.mjs run --env local
node C:\Claude\nan-corporation\skills\bruno-api\scripts\bruno.mjs check
```

| ตัวเลือกของ `run` | ใช้ทำอะไร |
|---|---|
| `<ไฟล์หรือโฟลเดอร์>` | ยิงเฉพาะส่วน เช่น `run stock --env local` |
| `--save-example` | บันทึก response เป็น example ใน request ที่ผ่าน |
| `--allow-write` | ยอมให้ยิง request ที่แก้ข้อมูลในระบบทดสอบที่ไม่ใช่เครื่องตัวเอง |

**ดู example ก่อน commit** ตัวยิงซ่อน token, รหัสผ่าน, อีเมล และเบอร์โทรให้ แต่ข้อมูลแบบอื่น เช่น ชื่อลูกค้า อาจหลุดได้

<br>

---

## 🎭 เทสต์หน้าเว็บด้วย Playwright

- ถ้าแอปยังไม่มี Playwright Bear จะติดตั้งให้ และสร้าง `playwright.config.ts` กับโฟลเดอร์ `tests/e2e/`
- รันซ้ำเองได้ด้วย `npx playwright test`
- เทสต์ที่ไม่ผ่านจะเก็บภาพหน้าจอและ trace ไว้ใน `test-results/`
- ถ้าจะเทสต์กับระบบทดสอบ ให้ตั้ง environment variable `BASE_URL` เช่น `https://uat.example.com`

ระบบทดสอบต้องมีคำว่า `dev`, `sit`, `uat`, `staging` หรือ `test` ในชื่อ host โดยคั่นด้วย `.` หรือ `-` ถ้าแอปมี config ของตัวเองอยู่แล้ว จะไม่มีตัวตรวจนี้ มีแค่กฎที่บอก agent ไว้

<br>

---

## 🔧 ตั้งค่าแต่ละแอป

ใส่ไฟล์เหล่านี้ใน repo ของแอป ไม่บังคับ แต่ช่วยให้ทีมทำงานแม่นขึ้น

| ไฟล์ | ใส่อะไร |
|---|---|
| `CLAUDE.md` | วิธีเปิดแอป คำสั่งเทสต์และ lint และกฎของโปรเจกต์ |
| `.claude/self-review.md` | กฎรีวิวเฉพาะของแอป ใช้ก่อน checklist กลาง |

<br>

---

## 🩹 แก้ปัญหา

| อาการ | ทำอย่างไร |
|---|---|
| ไม่เห็นคำสั่ง `/ai-dev-team:` | เปิด Claude Code ใหม่ แล้วดู `claude plugin list` ว่าขึ้น enabled |
| Claude รันคำสั่งหรือเปิดไฟล์ไม่ได้เลย | ตรวจว่ามี Node.js ด้วย `node --version` |
| `กฎของทีม: ห้าม push โค้ด` | ตัวบล็อกทำงานถูกแล้ว ให้ push เองใน terminal |
| `ไม่พบคำสั่ง bru` | `npm install -g @usebruno/cli` |
| `ให้ผู้ใช้ตั้งค่าใน .bruno/.env ก่อน` | ใส่ค่าตามชื่อตัวแปรที่แจ้ง |
| `ไม่ยิงไปที่ ... เพราะไม่ใช่เครื่องตัวเองหรือระบบทดสอบ` | ตรวจ `baseUrl` ใน `.bruno/environments/` ถ้าเป็นระบบทดสอบที่ใช้ชื่ออื่น ให้เพิ่มคำใน `TEST_WORDS` ของ `skills/bruno-api/scripts/bruno.mjs` |
| อยากหยุดใช้ชั่วคราว | `claude plugin disable ai-dev-team@ai-dev-team` ตัวบล็อก push จะหยุดด้วย |

<br>

---

## 🛠️ อยากแก้ทีม

ดู [CONTRIBUTING.md](CONTRIBUTING.md) ว่าต้องแก้ไฟล์ไหน เพิ่มกฎ skill หรือ agent อย่างไร และทดสอบอย่างไร

บาง skill ลอกมาจาก `nan-claude-tools` แล้วปรับให้เข้ากับทีม
