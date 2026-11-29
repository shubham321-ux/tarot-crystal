# Tarot & Crystal: Admin Panel

React 18 + Vite admin panel for the Tarot & Crystal API. Light / dark / system theme, fully responsive, permission-aware.

## Run it
```bash
npm install
cp .env.example .env      # optional in development
npm run dev               # http://localhost:5173
```
Your **backend must be running** (default `http://localhost:5000`). Vite proxies `/api` to it, so the session cookie works without CORS problems.

### One setting in the BACKEND `.env`
The API checks the `Origin` of every write request (CSRF protection), so allow the admin panel:
```
CLIENT_ORIGINS=http://localhost:3000,http://localhost:5173
```
Restart the API after changing it. Sign in with the account created by `npm run seed`
(the owner must change the temporary password on first login; the panel shows that screen automatically).

## Pages (all connected to your API)
| Page | What it does | Permission |
|---|---|---|
| Dashboard | revenue, paid orders, awaiting shipment, low stock, revenue chart, status breakdown, top products, recent orders | `order:read` |
| Orders | filters (status, payment, order no., dates) + pagination | `order:read` |
| Order detail | items, customer, address, payment, timeline; move through the order flow (ship with tracking, deliver, return + restock, cancel), refund | `order:update`, `order:refund` |
| Products | search, filter, stock adjust (add/remove/set), delete | `product:*` |
| Product form | full crystal fields (chakras, zodiac, element, origin, benefits...), images from the media library, pricing in ₹, SEO, visibility | `product:create/update` |
| Categories | create/edit/delete, parent, image, order | `category:*` |
| Coupons | percent/flat, limits, validity, quick on/off | `coupon:*` |
| Reviews | hide/show, delete | `review:*` |
| Customers | list, block / unblock | `user:*` |
| Sub-admins | create with temporary password, change role, disable, reset password, delete | `subadmin:*` |
| Roles & permissions | permission matrix (only what you can grant) | `role:*` |
| Media library | drag-and-drop upload, folders, copy URL, delete | `upload:*` |
| Security | change password, see devices, end a session, sign out everywhere | any staff |

Menu items and pages are hidden/blocked automatically when the signed-in user lacks the permission.

## How it talks to the API (src/lib/api.js)
* session cookie via `credentials: 'include'`
* fetches the CSRF token itself and sends `X-CSRF-Token` on every write; refreshes it and retries once if it went stale
* a `401` anywhere signs you out and shows the login page
* money: API uses **paise**; the UI shows and accepts rupees

## Project structure
```
src/
  lib/         api.js (fetch client), hooks.js (useList / useAction), format.js, constants.js
  context/     AuthContext, ThemeContext, Feedback (toasts + confirm dialogs)
  components/  ui.jsx (buttons, modal, fields, table helpers...), Layout.jsx, ImagePicker.jsx
  pages/       one file per screen
  styles.css   design tokens: light + dark in one place (CSS variables)
```
Imports use the same alias style as the backend: `import { api } from '#lib/api'`.

## Change the look
Edit the variables at the top of `src/styles.css` (`--primary`, `--bg`, `--surface`...). `[data-theme='dark']` holds the dark values.

## Production
```bash
npm run build           # outputs dist/
```
* Best: serve `dist/` from the same domain as the API (e.g. nginx: `/` -> dist, `/api` -> Node). Cookies then stay same-site and need no extra setup.
* Different domain (admin.example.com + api.example.com): set `VITE_API_URL=https://api.example.com` before building, add `https://admin.example.com` to the API's `CLIENT_ORIGINS`, and set `COOKIE_DOMAIN=.example.com` + `COOKIE_SAMESITE=lax` on the API.
* Single-page app: configure your host to return `index.html` for unknown paths.

## Known limits
* Editing a product's images: images saved before are matched to the media library by file key; if one can't be matched you'll be asked to re-add it from the library.
* Blog, announcements and bookings screens will be added when those APIs exist.
