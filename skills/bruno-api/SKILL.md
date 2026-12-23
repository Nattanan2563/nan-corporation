---
name: bruno-api
description: สร้างหรืออัปเดตโฟลเดอร์ .bruno ให้ครบทุก endpoint ยิงจริง และบันทึก example โดยไม่ให้เห็น secret ใช้เมื่อเพิ่มหรือแก้ API หรือเมื่อผู้ใช้ขอให้ทำ Bruno collection หรือเทสต์ API
argument-hint: "[endpoint หรือ module]"
---

# ทำ API ใน `.bruno`

ขอบเขต: $ARGUMENTS

ถ้าไม่ได้ระบุ ให้ใช้ endpoint ที่เพิ่มหรือแก้ใน branch ปัจจุบัน รวมไฟล์ที่ยังไม่ commit ถ้าแก้แค่ service หรือ repository ให้ไล่กลับไปหา endpoint ที่เรียกใช้

**กฎทุกไฟล์ใน `rules/` ต้องอ่านก่อนทำทุกอย่าง** ปกติถูกส่งมาให้แล้วในหัวข้อ "กฎของทีม ai-dev-team" ถ้าไม่เห็นหัวข้อนั้น ให้เปิดอ่านทุกไฟล์ใน `${CLAUDE_PLUGIN_ROOT}/rules/` ก่อนเริ่ม

## โครงสร้าง

```
.bruno/
├── bruno.json
├── .gitignore               ← .env
├── .env.example             ← ชื่อตัวแปร ไม่มีค่า
├── environments/local.bru   ← baseUrl และตัวแปร
└── <module>/<ชื่อ>.bru       ← หนึ่ง request ต่อหนึ่งไฟล์
```

`bruno.json`
```json
{ "version": "1", "name": "<ชื่อ repo>", "type": "collection", "ignore": ["node_modules", ".git"] }
```

`environments/local.bru` (`baseUrl` ต้องเป็น URL ตรงๆ)
```
vars {
  baseUrl: http://localhost:3000
  token: {{process.env.API_TOKEN}}
}
```

`.env.example`
```
API_TOKEN=
```

ถ้า repo มี Bruno collection อยู่ที่อื่น ให้เสนอย้ายมาไว้ที่นี่ อย่าสร้างชุดซ้ำ

## Request

```
meta {
  name: GET /stock/sku - ค้นหาแบบ contains
  type: http
  seq: 1
}

get {
  url: {{baseUrl}}/stock/sku?search=123
  body: none
  auth: bearer
}

auth:bearer {
  token: {{token}}
}

assert {
  res.status: eq 200
  res.body.items: isArray
}

tests {
  test("ทุก SKU มีคำค้น", function() {
    res.getBody().items.forEach(i => expect(i.sku).to.include("123"));
  });
}

docs {
  ค้นหา SKU ที่มีคำค้นอยู่ตรงไหนก็ได้
}
```

แต่ละ endpoint แยกไฟล์ตามกรณี
- กรณีปกติ: status, field สำคัญ และ type
- พฤติกรรมที่เปลี่ยน
- endpoint ที่ต้อง login: ไม่ส่ง token ต้องได้ 401 หรือ 403
- param ผิดหรือขาด: ต้องได้ 4xx ตามที่ API กำหนด

ค่าปลอมใน field ที่เป็นความลับ ให้เขียนในวงเล็บแหลม เช่น `"password": "<wrong-password>"`

## ยิงจริง

ต้องมี Bruno CLI (`bru --version`) ถ้าไม่มี ให้ขอผู้ใช้ติดตั้งด้วย `npm install -g @usebruno/cli`

เปิดแอป แล้วรันจากรากของ repo

```bash
node "${CLAUDE_PLUGIN_ROOT}/skills/bruno-api/scripts/bruno.mjs" run <module> --env local --save-example
node "${CLAUDE_PLUGIN_ROOT}/skills/bruno-api/scripts/bruno.mjs" check
```

- `run` ไม่ระบุ path = ยิงทั้งหมด example จะบันทึกเฉพาะ request ที่ผ่าน
- `check` ต้องได้ ✅ จึงถือว่าเสร็จ
- ถ้าไม่ผ่าน ให้แยกว่าแอปผิดหรือ request ผิด ห้ามแก้ค่าที่คาดหวังให้ตรงกับบั๊ก
- ปิดแอปที่คุณเปิดเองเมื่อเสร็จ

## Output

```
🐶 Bruno @ <env>
- <METHOD> <path> → <ไฟล์> (<ผ่าน | ไม่ผ่าน>, <มี | ไม่มี> example)

▶️ <คำสั่งที่รัน> → <ผ่าน>/<ทั้งหมด>
ขาด: <ชื่อตัวแปรที่ผู้ใช้ต้องใส่ใน .bruno/.env หรือ "ไม่มี">
```
