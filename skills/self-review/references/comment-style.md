# รูปแบบ Comment ของ Function

ยึดตาม tag ของ VS Code extension [Better Comments](https://marketplace.visualstudio.com/items?itemName=aaron-bond.better-comments) — ขึ้นต้นบรรทัด comment ด้วย tag แล้วเว้นวรรค 1 ช่อง extension จะลงสีให้

## Tags ที่ใช้

| Tag | สีใน Better Comments | ใช้เมื่อ | บังคับ |
|---|---|---|---|
| `*` | เขียว | **หน้าที่ของ function** — ทำอะไร คืนค่าอะไร | ✅ ทุก function (1 บรรทัด, ไม่เกิน 2) |
| `!` | แดง | **ข้อควรระวัง** — เงื่อนไขสำคัญ, side effect, ต้องเช็กสิทธิ์, ห้ามส่ง null, เขียน DB | เฉพาะเมื่อมีจริงในโค้ด |
| `?` | น้ำเงิน | **คำถาม / ไม่แน่ใจ** — logic ที่ควรให้ reviewer ยืนยัน | เฉพาะเมื่อมีจุดที่ไม่ชัดจริง |
| `TODO` | ส้ม | **งานค้าง** — สิ่งที่ diff ยังทำไม่ครบ | เฉพาะเมื่อเห็นใน diff ว่ายังไม่เสร็จ |

ไม่ใช้ `//` (ขีดฆ่า) เพราะใช้กับโค้ดที่เลิกใช้ ไม่เหมาะกับ comment อธิบาย function

## กฎ

- วาง comment **ติดเหนือ function** (เหนือ decorator / attribute ถ้ามี)
- เรียงบรรทัด: `*` → `!` → `?` → `TODO`
- ภาษาไทย สั้น กระชับ บรรทัดละเรื่อง ค่าทางเทคนิคเขียนตรงๆ ได้ (ใน comment ไม่ต้องใช้ backtick)
- อธิบาย**หน้าที่และเหตุผล** ไม่ใช่แปลโค้ดทีละบรรทัด
- ห้ามเดา — เขียนจากสิ่งที่อยู่ในโค้ดเท่านั้น ถ้าไม่แน่ใจให้ใช้ `?`
- ถ้า project ใช้ docblock (`/** */`, `///`, docstring) อยู่แล้ว ให้ใส่ tag ไว้ในบรรทัดของ docblock ตามรูปแบบเดิมของไฟล์

## รูปแบบตามภาษา

| ภาษา | รูปแบบ |
|---|---|
| JS / TS / Java / Kotlin / C# / Go / Dart | `// * ...` |
| Python / Ruby / Shell / YAML | `# * ...` |
| SQL | `-- * ...` |
| HTML / Vue template | `<!-- * ... -->` |

## ตัวอย่าง

TypeScript
```ts
// * ค้นหา SKU ที่มีคำค้นอยู่ตรงไหนก็ได้ (contains) แล้วคืนเฉพาะที่ผู้ใช้มีสิทธิ์
// ! ต้องกรองตาม warehouse / location ของผู้ใช้ก่อนคืนค่าเสมอ
// ? ตารางใหญ่มาก LIKE '%q%' อาจช้า ควรมี limit หรือไม่
async searchSku(userId: string, q: string): Promise<Sku[]> {
```

Go
```go
// * รับ BOM id ทาง body แทน query string เพื่อไม่ให้เกิด 414 เมื่อ id เยอะ
// ! แบ่งเป็นชุดละ 2,000 id เพราะ SQL Server รับ parameter ได้ไม่เกิน 2,100
// TODO ยังไม่มี test กรณี id ซ้ำ
func SearchPurchasingItems(ctx context.Context, ids []int) ([]Item, error) {
```

Python
```python
# * รวม BOM ที่ใช้ formula เดียวกันให้เหลือรายการเดียว
# ! แก้ list ที่ส่งเข้ามาโดยตรง (in-place)
def group_bom_by_formula(items: list[BomItem]) -> list[BomGroup]:
```
