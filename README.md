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

## Docker image

build จาก root ของ repo นี้ ใช้กับ stack ใน `vendora_backend/deploy` (VDR-151):

```bash
docker build -f apps/storefront/Dockerfile --build-arg NEXT_PUBLIC_BASE_DOMAIN=vendora.localhost \
  -t vendora-storefront:0.1.0-local .
docker build -f apps/backoffice/Dockerfile -t vendora-backoffice:0.1.0-local .
```

- `vendora-storefront` เปิด port 3000 รันด้วย user `node` และใช้ได้กับ `read_only: true` ตอนรันต้องตั้ง `API_INTERNAL_URL` (เช่น `http://api:8080/api/v1`)
- `vendora-backoffice` มีแค่ไฟล์ static ใน `/app/dist` ให้ Caddy เสิร์ฟที่ `/admin/`
