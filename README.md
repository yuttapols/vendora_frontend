# vendora_frontend

Frontend ของ Vendora (pnpm workspace + Turborepo) — สเปกอยู่ที่ repo `vendora_document`

| โฟลเดอร์               | คืออะไร                                                        |
| --------------------- | ------------------------------------------------------------- |
| `apps/backoffice`     | หลังบ้าน (Vite SPA) — staff, ตั้งค่าร้าน, console ของ SUPER_ADMIN   |
| `apps/storefront`     | หน้าร้าน (Next.js) — landing, สมัครร้าน, `/s/{slug}`              |
| `packages/api-client` | client เรียก API ที่ generate จาก OpenAPI ของ backend            |
| `packages/ui`         | theme engine + component กลาง                                 |
| `packages/i18n`       | format เงิน/วันที่ th/en                                          |
| `packages/config`     | tsconfig, ESLint, Prettier, Tailwind preset ที่ทุก package ใช้ร่วม |

## เริ่มใช้

```bash
npx pnpm@10 install          # หรือ pnpm install ถ้าติดตั้ง pnpm ไว้แล้ว
npx pnpm@10 dev              # ต้องรัน backend ที่ http://localhost:8080 ด้วย
```

## ตรวจก่อน commit

```bash
scripts/ci-local.sh          # lint + typecheck + test + build
```
