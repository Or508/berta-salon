# Berta salon

Live site: [https://berta.oryosef.dev](https://berta.oryosef.dev)

A one-page salon site. Visitors read the price board and send an appointment request. The salon keeps the request in MySQL and opens WhatsApp. Staff open the desk at `/#/desk`.

```text
Browser  →  berta.oryosef.dev  →  Express
                                   ├── built React site
                                   ├── POST /api/appointments
                                   └── /#/desk  (httpOnly cookie, bcrypt password)
                                          ↓
                                   MySQL on Railway's private network
```

## Stack

| Layer | Tools |
| --- | --- |
| Site | React 19, Vite 6, TypeScript |
| API | Express 5, run with `tsx` |
| Desk login | bcrypt password hash, JWT in an httpOnly cookie |
| Data | MySQL 8, mysql2 |

## Local setup

Node.js 20.12 or newer, and MySQL 8.

```bash
npm install
cp .env.example .env
```

Fill in `.env`. `ADMIN_PASSWORD` must be at least 8 characters. `JWT_SECRET` must be at least 16 characters. The password is hashed before it is stored.

```bash
npm run dev
```

- Site: http://localhost:5173
- API: http://localhost:8787
- Desk: http://localhost:5173/#/desk

`npm run dev` starts Vite and the API together. Vite proxies `/api` to the API.

Production build, which Railway runs:

```bash
npm run build
npm start
```

`npm start` serves `dist/` and the API on `PORT` (8787 locally, the host port on Railway). Health check: `GET /api/health`.

## Deploy

Push to `main`. Railway builds with `npm run build` and starts with `npm start`. The MySQL service stays on the private network. This service needs `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS`, and `DB_NAME`, or Railway's `MYSQL*` variables plus `DB_NAME`. It also needs `ADMIN_PASSWORD` and `JWT_SECRET` or the public site still starts and the desk stays closed.

The published phone number lives in `src/content/site.ts` (`contact.phone` and `contact.whatsapp`). The legal pages repeat that same number. Change it only to a number the salon controls.
