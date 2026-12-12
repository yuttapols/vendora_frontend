# CLAUDE.md

Frontend ของ Vendora (pnpm workspace + Turborepo). สเปกอยู่ที่ `../vendora_document/docs`, แผนงานอยู่ที่ `../vendora_document/docs/superpowers/plans/2026-12-12-iteration1-web.md`

## ห้ามแตะโปรเจกต์อื่น

ทำงานเฉพาะใน repo นี้ (`vendora_frontend`) เท่านั้น เครื่องนี้มีโปรเจกต์อื่นอยู่ด้วย เช่น `kgov-*`

- ห้ามแก้ สร้าง หรือลบไฟล์นอก repo นี้ (ยกเว้น scratchpad และ memory ของ Claude)
- `../vendora_backend` อ่านได้อย่างเดียว ห้ามแก้ (มี session อื่นทำ backend อยู่)
- `../vendora_document` อ่านได้อย่างเดียว ยกเว้นเมื่อผู้ใช้สั่งสิ่งที่ doc ไม่ได้เขียนไว้: ให้แก้ doc ให้ตรงกับคำสั่งนั้นแบบแคบที่สุด และห้าม commit การแก้ของ session อื่น
- Docker: จัดการได้เฉพาะ compose project `vendora-dev` ห้าม start, stop, ลบ หรือแก้ container, volume, network และ database ของโปรเจกต์อื่น
- ห้ามใช้คำสั่งที่กระทบทั้งเครื่อง เช่น `npm install -g`, `docker system prune`, `docker volume prune`, `docker stop $(docker ps -q)`
- ถ้างานจำเป็นต้องยุ่งกับโปรเจกต์อื่น เช่น port ชนกัน ให้หยุดและถามผู้ใช้ก่อน

## ขอบเขตงาน

- ทำเฉพาะ Iteration 1 (VDR-131 ถึง VDR-142) ให้เดินไปพร้อมกับ backend ห้ามทำของ Iteration 2 ขึ้นไป
- ห้าม push จนกว่าผู้ใช้สั่ง
- `pnpm check:locales` ตรวจว่า th/en ครบและ placeholder ตรงกัน, `pnpm check:size` ตรวจ JS ของหน้าแรกตาม `apps/*/.size-limit.json` (ทั้งคู่อยู่ใน CI) ถ้าเกินเพดานให้ลดโค้ดก่อน ไม่ใช่ขยับเพดาน
- Commit: `type(scope): VDR-{nnn} subject` และรัน `scripts/ci-local.sh` ให้ผ่านก่อน commit ทุกครั้ง
- เครื่องนี้ไม่มี pnpm ติดตั้งทั้งเครื่อง ให้เรียกผ่าน `npx --yes pnpm@10.34.10`

## ใครทำอะไร

- **Senior Frontend** เขียนโค้ดแบบ test-first และแก้ตามที่ Leader ส่งกลับ ห้ามตรวจงานตัวเองแทน Leader
- **Frontend Leader** ออกแบบ ตอบคำถามคนที่ติด และ review diff ชุดสุดท้ายก่อน commit ทุกครั้ง ไม่เขียนโค้ดเอง รายงานเป็น important หรือ minor พร้อม `ไฟล์:บรรทัด` และสิ่งที่ทำให้พัง ต้องเหลือ important = 0 ถึง commit ได้
- ไม่มีตำแหน่ง Reviewer แยก ผู้ใช้คือคนรับงานขั้นสุดท้าย
- Push, merge เข้า `main` และขึ้น release ต้องให้ผู้ใช้สั่งก่อน แม้ Leader จะผ่านแล้ว

## Popup

- แจ้งเตือน ข้อผิดพลาด และถามยืนยัน ใช้ `popup` จาก `@vendora/ui` (หน้าร้านใช้ `@vendora/ui/popup`) เท่านั้น ห้ามสร้าง dialog เองหรือใช้ `alert()`/`confirm()`
  - `popup.error(ข้อความ)` เมื่อกดทำรายการแล้วไม่สำเร็จ, `popup.warning(ข้อความ)`, `if (await popup.confirm({ title, body, confirmLabel, danger }))`
- ต้องถามยืนยันก่อน: ออกจากระบบ, ระงับหรือลบ, และทุกอย่างที่ย้อนไม่ได้
- สำเร็จใช้ `toast.success` ส่วน error ของช่องในฟอร์มแสดงที่ช่องนั้น ไม่ใช้ popup

## Input: validate ให้ตรงชนิดข้อมูล และกัน injection ทุกช่อง

ทุกช่องที่ผู้ใช้กรอกต้องตรวจด้วย schema (Zod) ที่ตรงกับกฎของ backend เสมอ frontend ตรวจเพื่อ UX แต่ backend คือผู้ตัดสินสุดท้าย (doc 08 §6)

- **ที่เดียว:** schema ของแต่ละชนิดข้อมูลอยู่ที่ `packages/api-client/src/validation.ts` ทุกฟอร์มของทั้ง 2 แอปใช้ตัวนี้ ห้ามเขียน regex ซ้ำในคอมโพเนนต์
- **ชนิดและความยาวตรงกับ backend:** ทุกช่องมี `maxLength` และ type ของ input ที่ถูก (`type="email"`, `inputMode="numeric"`, `type="tel"`) ค่าที่ต้องเป็นตัวเลขแปลงเป็น `number` ก่อนส่ง ห้ามส่ง string
  - email: trim, ไม่เกิน 254 ตัว, รูปแบบอีเมล, ห้ามมี `\r` `\n`
  - password: 8–72 ตัว และไม่เกิน 72 byte แบบ UTF-8, มีตัวอักษรและตัวเลข, ห้ามเท่ากับ email (BR-U2)
  - slug: trim + ตัวเล็ก, `^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$`, ห้ามคำสงวนตาม BR-C1
  - เบอร์โทรลูกค้า `^0[0-9]{8,9}$` (BR-U5), PromptPay `^(0[0-9]{9}|[0-9]{13})$`, เลขบัญชี `^[0-9]{10,15}$`, สี `^#[0-9A-Fa-f]{6}$`
  - ชื่อและข้อความอื่น: trim และจำกัดความยาวเท่ากับ `@Size` ของ DTO ฝั่ง backend
- **ข้อความ error:** ใช้ข้อความ `validation.*` จาก backend (`msg()` ของ api-client) และแสดง `fieldErrors` ที่ backend ตอบกลับที่ช่องนั้น
- **กัน injection:**
  - XSS: แสดงข้อมูลผู้ใช้เป็น text เท่านั้น ห้าม `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`
  - URL: ลิงก์ที่มาจากข้อมูลต้องเป็น `http:` หรือ `https:` เท่านั้น ห้าม `javascript:` และ `data:`
  - Redirect: ค่า `?next=` หรือ `returnTo` ต้องเป็น path ภายในที่ขึ้นต้นด้วย `/` และไม่ขึ้นต้นด้วย `//` ไม่งั้นไปหน้าแรก
  - Query และ path: ใช้ params ของ api-client หรือ `URLSearchParams` ห้ามต่อ string เอง
  - Token ใน URL (`?token=` ของ verify/reset/invite): อ่านแล้วลบออกจาก address bar ทันทีด้วย `history.replaceState`
  - ไฟล์อัปโหลด: ตรวจชนิดและขนาดก่อนส่ง (server ตรวจซ้ำ)
  - ห้ามใส่ secret ใน `VITE_*` หรือ `NEXT_PUBLIC_*`

## กติกาอื่นที่ต้องทำตาม

- ห้ามเขียนข้อความลงใน JSX ตรงๆ ใช้ไฟล์ภาษา th/en (ESLint `i18next/no-literal-string` จับให้)
- เรียก API ผ่าน `@vendora/api-client` เท่านั้น ห้ามเรียก `fetch` ตรง
- Access token เก็บใน memory เท่านั้น ห้ามเก็บใน `localStorage` หรือ `sessionStorage`
- TypeScript strict และห้ามใช้ `any`
