# Checklist ทั่วไป

ใช้ได้กับทุก project — กฎเฉพาะของ project ให้ใส่ใน `.claude/self-review.md` ของ repo นั้นแทน

## 1. ของที่ลืมลบ
- คำสั่ง debug: `console.log`, `debugger`, `print(`, `fmt.Println`, `System.out.println`, `Console.WriteLine`, `var_dump`, `dd(`
- โค้ดที่ comment ทิ้งไว้เป็นก้อน
- `TODO` / `FIXME` / `HACK` ที่ไม่มีเลขการ์ดหรือคำอธิบาย
- ไฟล์ทดลอง / ไฟล์ชั่วคราว (`test.js`, `temp.*`, `*.bak`, `*.orig`)
- test ที่ถูก skip/focus: `.only(`, `.skip(`, `xit(`, `fit(`, `@Disabled`, `[Ignore]`

## 2. ความลับ ❌
- token, API key, password, private key, connection string ที่มีรหัส
- ไฟล์ `.env`, `*.pem`, `*.key`, `credentials.*` ถูก commit
- รูปแบบที่ต้องสงสัย: `sk-`, `ghp_`, `glpat-`, `AKIA`, `-----BEGIN`, `password=`, `secret=`

## 3. ค่า hardcode
- URL ของ environment (`localhost`, IP, domain ภายใน) นอกไฟล์ config
- id ที่ผูกกับข้อมูลจริง (user, warehouse, tenant, company)
- magic number / string ที่ควรเป็น constant หรือ config
- path แบบ absolute ของเครื่องตัวเอง (`C:\Users\...`, `/home/...`)

## 4. Error handling
- `catch` ว่าง หรือ catch แล้ว log อย่างเดียวโดยไม่ส่งต่อ/จัดการ
- ไม่เช็ก null / undefined / empty ก่อนใช้
- เรียก API / DB / file โดยไม่จัดการกรณี error หรือ timeout
- `async` ที่ไม่ได้ `await` หรือ promise ที่ไม่มี `.catch`
- error message ที่ส่งรายละเอียดภายใน (stack trace, query) กลับไปให้ผู้ใช้

## 5. Security
- ต่อ string เข้า SQL / NoSQL / shell command แทนการใช้ parameter
- input จากผู้ใช้ไม่ได้ validate (type, length, format, range)
- endpoint ใหม่ไม่มีการเช็ก authentication / authorization
- ดึงข้อมูลโดยไม่กรองตามสิทธิ์ของผู้ใช้ (เห็นข้อมูลของคนอื่น)
- render HTML จาก input โดยไม่ escape (`innerHTML`, `dangerouslySetInnerHTML`, `v-html`, `|safe`)
- log ข้อมูลส่วนตัวหรือความลับ (password, token, เลขบัตร)

## 6. Performance
- query / API call ใน loop (N+1)
- `SELECT *` หรือดึงทุก field ทั้งที่ใช้ไม่กี่ field
- ดึงข้อมูลทั้งหมดโดยไม่มี paging / limit
- `LIKE '%...%'` หรือ filter บน column ที่ไม่มี index กับตารางใหญ่
- คำนวณซ้ำใน loop / render ที่ cache ได้

## 7. ขอบเขตของ MR
- ไฟล์ที่ไม่เกี่ยวกับงานนี้
- format ทั้งไฟล์จน diff บวม ทำให้ review ยาก
- lock file (`package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`, `go.sum`) เปลี่ยนโดยไม่มีการแก้ dependency
- ไฟล์ build / generated (`dist/`, `build/`, `bin/`, `obj/`) ถูก commit
- MR ใหญ่เกินไป (> ~500 บรรทัด) ที่ควรแยก

## 8. Test และเอกสาร
- logic ใหม่หรือแก้ bug แต่ไม่มี test ที่ครอบคลุม
- เพิ่ม config / env var ใหม่ แต่ไม่ได้อัปเดต README
- เปลี่ยน API (request/response) แต่ไม่ได้อัปเดตเอกสาร API / client ที่เรียกใช้
- migration ของ DB ที่ย้อนกลับไม่ได้ หรือไม่มี migration ทั้งที่แก้ schema

## 9. Comment ของ function
- function / method ที่เพิ่มใหม่หรือแก้ logic แต่ไม่มี comment อธิบายหน้าที่อยู่ข้างบน
- comment เดิมไม่ตรงกับการทำงานหลังแก้ (เช่น เปลี่ยนเงื่อนไข / ค่าที่คืน แต่ comment ยังเป็นของเก่า)
- รูปแบบ comment ที่แนะนำดู [รูปแบบ comment](references/comment-style.md)

<br>

---

## เฉพาะภาษา

ใช้เพิ่มเติมเมื่อ diff มีไฟล์ภาษานั้น

### JavaScript / TypeScript
- `any` ใน TypeScript ที่ระบุ type ได้
- `==` แทน `===`
- `useEffect` ที่ dependency array ไม่ครบ หรือไม่มี cleanup
- key ของ list ใช้ index
- import ที่ไม่ได้ใช้

### Python
- `except:` หรือ `except Exception:` ที่กว้างเกินไป
- mutable default argument (`def f(x=[])`)
- เปิดไฟล์/connection โดยไม่ใช้ `with`

### C# / .NET
- `async void` (นอกจาก event handler)
- `.Result` / `.Wait()` บน Task (เสี่ยง deadlock)
- `IDisposable` ที่ไม่ได้ใช้ `using`

### Java / Kotlin
- `catch (Exception e)` แล้ว `e.printStackTrace()`
- resource ที่ไม่ได้ใช้ try-with-resources
- `@Transactional` ที่หายไปหรืออยู่ผิดชั้น

### Go
- error ที่ถูก ignore (`_ = f()` หรือไม่เช็ก `err`)
- goroutine ที่ไม่มีทางหยุด / ไม่มี context
- `defer` ใน loop

### SQL / Migration
- `DELETE` / `UPDATE` ที่ไม่มี `WHERE`
- เพิ่ม column `NOT NULL` โดยไม่มี default บนตารางที่มีข้อมูล
- ลบ / เปลี่ยนชื่อ column ที่โค้ดเวอร์ชันเก่ายังใช้อยู่
