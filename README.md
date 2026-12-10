# EON Technology: Company Website, Catalogue & Dealer Portal

The website of **EON Technology Pvt. Ltd.**, a value-added technology distributor in Nepal. It is the public company profile and product catalogue, an admin panel to run it, and private workspaces for the sales team, customer support and dealers.

| Part | What it is |
| --- | --- |
| **Website** | Home, About, Services, Corporate pages, Solutions, product catalogue (by category and by brand), product pages, contact and enquiry forms |
| **Admin panel** (`/admin`) | Products and stock, categories, brands, page content, orders, POS, reports, staff, dealers and sales team, customer enquiries |
| **Sales portal** (`/sales`) | A sales person's own dealers, their chats (with files) and the stock list |
| **Support desk** (`/support`) | Customer enquiries from the website, with replies by email |
| **Dealer chat** | A dealer signs in on the website and chats with their assigned sales person from the floating message button |

---

## Contents

1. [Tech stack](#tech-stack)
2. [Project layout](#project-layout)
3. [Run it locally](#run-it-locally)
4. [Configuration](#configuration)
5. [Users and permissions](#users-and-permissions)
6. [Main features](#main-features)
7. [API overview](#api-overview)
8. [Testing](#testing)
9. [Deployment](#deployment)
10. [Security](#security)
11. [Maintenance commands](#maintenance-commands)
12. [Troubleshooting](#troubleshooting)

---

## Tech stack

**Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS 3, TanStack Query (cached in the browser), React Router 6, shadcn/ui and Radix, lucide icons, GSAP and Motion for animation, react-helmet-async for SEO tags. Headings use **Manrope** and body text uses **Inter**.

**Backend:** Django 5.2, Django REST Framework, JWT in HTTP-only cookies, WhiteNoise for static files, Celery and Redis for background work (AI replies), PostgreSQL in production and SQLite in development.

**Server:** `server.ts` (Express) serves the built site on port **3300** and proxies `/api`, `/media`, `/django-admin` and `/sitemap.xml` to Django on port **8800**. In development it also runs Vite and starts Django for you.

---

## Project layout

```
.
├── server.ts                 Express server: serves the site and proxies to Django
├── src/                      React app
│   ├── frontend/             Public pages (Index, BrandPage, ProductDetailPage, CorporatePage, ContactPage, …)
│   │   └── components/       Header, Footer, ProductCard, ProductOverview, section components
│   ├── admin/                Admin panel pages (Products, Brands, DealerNetwork, CustomerQueries, …)
│   ├── dealers/              Sales portal, support desk, dealer chat, floating message button
│   ├── api/                  API clients (axios), one file per area
│   ├── hooks/ lib/ types/    Shared hooks, helpers (roles, product spec parser), TypeScript types
│   └── App.tsx               Routes; pages are lazy-loaded and pre-fetched in the background
├── backend/
│   ├── fixitall_backend/     Django settings and URLs
│   ├── account/              Users, login and logout, roles, permission helpers (permissions.py)
│   ├── efrontend/            Public store API: products, categories, brands, page content, orders
│   ├── eadmin/               Admin API: product CRUD, uploads, reports, activity log, settings
│   ├── dealers/              Dealers, sales/support team, dealer chat and files, enquiries, stock
│   ├── chatapp/              Live chat sessions and AI replies (Celery)
│   ├── company/              Company profile and theme
│   └── videos/               Video content
├── docker-compose.yml        Production stack: app, PostgreSQL, Redis
├── Dockerfile
├── DEPLOYMENT.md             Full server set-up guide
└── .github/workflows/main.yml   Deploys to the server on every push to main
```

---

## Run it locally

**You need:** Node.js 20 or newer and Python 3.12.

```bash
# 1. Frontend dependencies
npm install

# 2. Backend virtual environment and dependencies
cd backend
python -m venv venv
venv/Scripts/activate           # Windows (Git Bash: source venv/Scripts/activate)
# source venv/bin/activate      # macOS / Linux
pip install -r requirements.txt

# 3. Settings: copy the example and fill in what you need
cp .env.example .env

# 4. Database
python manage.py migrate
python manage.py createsuperuser
cd ..

# 5. Start everything (Vite + Express on :3300, Django on :8800)
npm run dev
```

Open **http://localhost:3300**. The admin panel is at `/admin` (sign in with an admin account) and Django's own admin is at `/django-admin`.

> On Windows with Git Bash, prefix Django commands with `MSYS_NO_PATHCONV=1` if a path argument gets rewritten.

---

## Configuration

Settings come from environment variables (`backend/.env` locally, the server `.env` in production). The ones that matter most:

| Variable | Purpose |
| --- | --- |
| `DJANGO_SECRET_KEY` | **Required in production.** The server refuses to start with the built-in development key. Generate one with `python -c "import secrets; print(secrets.token_urlsafe(50))"` |
| `DJANGO_DEBUG` | `True` or `False`. If it isn't set, debug is **on** in development and **off** when `NODE_ENV=production` (the Docker image) |
| `DJANGO_ALLOWED_HOSTS` | Comma-separated host names, e.g. `eontechnology.com.np,www.eontechnology.com.np` |
| `COOKIE_SECURE` | Set to `True` once the site runs on HTTPS, so session and CSRF cookies are only sent over HTTPS. Login cookies already turn secure automatically on HTTPS |
| `CORS_ALLOWED_ORIGINS` | Only needed if the frontend is served from a different domain from the API |
| `PRIVATE_MEDIA_ROOT` | Where dealer chat files are stored (default `backend/private_media`, never publicly served) |
| `POSTGRES_*` | Database connection (production). Without it, SQLite is used |
| `EMAIL_*` | SMTP for verification emails and enquiry replies |
| `GEMINI_API_KEY` | AI replies in live chat and the requirement finder |
| `REDIS_URL`, `CELERY_*` | Cache and background tasks |

See `backend/.env.example` for the complete list.

**Theme colour.** The site colour comes from the company record (Admin → Company Settings → theme colour) and is applied over the stylesheet. The brand colour is **`#C87A24`**.

---

## Users and permissions

Every account has a role. The role decides where the user lands after signing in and what the API lets them do. The checks run on the **server**; the frontend only hides what a user can't use.

| Role | Signs in to | Can do |
| --- | --- | --- |
| `superadmin`, `company_admin`, `staff` | `/admin` | Everything in the admin panel |
| `sales` | `/sales` | See and chat with **only their own dealers**, download those dealers' files, view the stock list (active products only) |
| `support` | `/support` | Read and answer customer enquiries |
| `dealer` | Website | Chat with their assigned sales person, send photos, PDFs and other files, share products into the chat |
| `customer` | Website | Send enquiries and see their own enquiries and replies |
| Visitor (not signed in) | Website | Browse, send an enquiry from the contact page or the floating button |

Admins create sales, support and dealer accounts in **Admin → Dealers & Sales Team**. Deactivating a dealer also disables their login.

The permission helpers live in `backend/account/permissions.py` (`is_store_admin`, `IsStoreAdmin`) and `backend/dealers/permissions.py` (`IsAdminOrSales`, `IsAdminOrSupport`, `can_access_dealer`). Frontend role helpers are in `src/lib/roles.ts`.

---

## Main features

### Catalogue
- **Categories** form a tree (category → series → model). The sidebar shows the tree with product counts and lets you open models directly.
- **Brand pages** (`/brand/<slug>`) show only that brand's products, and the sidebar lists only the categories and models the brand actually has.
  - The brown banner at the top shows the brand logo, its description and an optional **banner image** (Admin → Brands → *Brand Page Banner Image*).
  - On scroll the banner sticks under the menu as a compact bar.
- **Product pages** have an Overview tab (about the product, key features, an "At a glance" box, assurances), a Specifications tab and a Downloads tab. Imported spec lines such as `General - Processor: X` are cleaned up automatically (`src/lib/productContent.ts`).
- **Stock control.** Admin → Products shows stock badges (in stock, low at 5 or fewer, out of stock) and a **Shown on website** switch. Switched-off products disappear from the public site and from the sales stock list.

### Enquiries and messaging
- **Contact page and floating button.** Visitors choose an enquiry type:
  - Distributorship Inquiry For Nepal
  - Product Inquiry
  - Service Inquiry
  - Corporate Sales
  - Dealership Inquiry
  - Enterprise Sales
  - Customer Sales

  Enquiries arrive in **Admin → Customer Enquiries** and on the **support desk**, where they can be filtered by type. Replies are emailed to the customer.
- **Dealer chat.** When a dealer presses **Enquire** on a product, the site asks *"Ask your sales person about this product?"*. On confirm, the product is posted into the chat as a card (photo, name, link) with an optional note.
  - Files can be dragged in: photos, PDF, Office documents, ZIP and so on, up to 25 MB each and 10 per message.
  - Files are stored privately and can only be downloaded by the dealer, their sales person and admins.
- **Message button after sign-in.** Admins, sales staff and support staff get a button to their own inbox, with an unread count.

### Content
- Home page sections, the About page, Services and Corporate pages are edited in **Admin → Home Page Settings** and **Admin → Corporate Pages**. No code changes are needed.
- SEO: every page sets its title and description. There is a dynamic `/sitemap.xml` and a `robots.txt`.

---

## API overview

All endpoints are under `/api/`. Authentication uses an HTTP-only JWT cookie set at login.

| Area | Base path | Examples |
| --- | --- | --- |
| Accounts | `/api/account/` | `register/`, `login/`, `logout/`, `profile/`, `check-admin/` |
| Store (public) | `/api/store/` | `products/?brand=acer&category=laptops`, `products/<slug>/`, `categories/`, `brands/`, `home-content/` |
| Admin | `/api/admin/` | `products/`, `brands/`, `upload/`, `orders/`, `reports/…`, `activity/` |
| Dealers & enquiries | `/api/dealers/` | `me/`, `dealers/`, `dealers/<id>/messages/`, `files/<msg>/<i>/`, `team/`, `stock/`, `queries/` |
| Chat | `/api/chat/` | Live chat sessions and messages |

Notes:
- Write endpoints in `/api/admin/` require an admin role.
- Public forms (enquiries, sign-up, uploads by visitors) are rate-limited.

---

## Testing

```bash
# Frontend
npx tsc --noEmit -p tsconfig.app.json   # type check
npx eslint src                          # lint
npm test                                # unit tests (Vitest)
npx vite build                          # production build

# Backend
cd backend
python manage.py check
python manage.py test                   # Django tests (accounts, permissions, dealers, chat, store API)
```

The dealer tests (`backend/dealers/tests.py`) cover:
- sales people seeing only their own dealers;
- private file downloads;
- deactivating a dealer;
- enquiries;
- stock totals;
- hidden inactive products;
- the role returned by `/api/dealers/me/`.

---

## Deployment

**A push to `main` deploys automatically.** The GitHub Actions workflow (`.github/workflows/main.yml`) connects to the server over SSH, backs up the database, rebuilds the Docker stack and runs the migrations. Work on a separate branch and merge to `main` only when you want it live.

**Fast deploys.** The image is built in layers that Docker reuses:
- A normal code change rebuilds only the app code, usually a few minutes.
- npm packages are reinstalled only when `package-lock.json` changes; Python packages only when `backend/requirements.txt` changes.
- The live site keeps running during the build and swaps to the new version at the end.

Install new packages with `npm install <pkg>` (not pnpm), so `package-lock.json` stays in sync; the build uses `npm ci`.

GitHub secrets the workflow needs: `SSH_PASSWORD`, `DJANGO_SECRET_KEY`, and optionally `SSH_HOST`, `SSH_USER`, `GEMINI_API_KEY`.

Docker volumes keep data between deploys:
- `postgres_data`: the database;
- `media_data`: public uploads;
- `private_media_data`: dealer chat files;
- `static_data`, `redis_data`.

For a first-time server set-up, HTTPS and nginx, see **[DEPLOYMENT.md](DEPLOYMENT.md)**.

---

## Security

What is in place:

- **Server-side permissions** on every endpoint. Sales staff can't reach admin APIs or other sales people's dealers; dealers can only open their own chat.
- **Private files:**
  - Dealer attachments are stored outside the public media folder and are streamed only after a permission check.
  - Uploads are limited by file type, size (25 MB) and count.
- **Uploads:**
  - Visitors can upload only a small allowlist of file types, and are rate-limited.
  - Admin image fields accept only site paths or `http(s)` links.
- **Authentication:**
  - JWT is kept in HTTP-only cookies, which are marked secure automatically on HTTPS.
  - Passwords for new staff accounts need at least 8 characters.
- **Rate limits** on login, sign-up, public forms, uploads and the activity log.
- **Production safety:**
  - Debug is off by default in the Docker image.
  - The server won't start without a real `DJANGO_SECRET_KEY`.
  - Error pages don't show code.
- **Demo data:** the seed commands (`seed_data`, `seed_products`, and others), which create demo accounts with simple passwords, refuse to run outside development.
- **Secrets stay out of git:** `.env` files, databases, `media/` and `private_media/` are all ignored.

Recommended next steps:
- Put the site on **HTTPS** (see DEPLOYMENT.md).
- Then set `COOKIE_SECURE=True`, and consider `SECURE_SSL_REDIRECT` and HSTS.
- Afterwards, run `python manage.py check --deploy`; the remaining warnings only go away once HTTPS is on.

---

## Maintenance commands

Run these from `backend/` (on the server, inside the app container: `docker compose -p eon-deploy exec app sh -c 'cd /app/backend && python manage.py …'`).

| Command | What it does |
| --- | --- |
| `python manage.py migrate` | Apply database changes (runs automatically on deploy) |
| `python manage.py update_site_copy --dry-run` | Show which Services and Corporate pages would get the rewritten text |
| `python manage.py update_site_copy --theme-color` | Apply the rewritten Services and Corporate text and set the theme colour to `#C87A24`. Text only: images and links are kept |
| `python manage.py createsuperuser` | Create an admin account |
| `python manage.py restore_all_data` | Restore page content from `all_page_data_json/` (**overwrites** current content) |

---

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Buttons and highlights are purple or indigo | The company theme colour is wrong. Set it to `#C87A24` in Company Settings, or run `update_site_copy --theme-color` |
| "Cannot access 'lazy' before initialization" | An import was placed below code in `App.tsx`. Keep every `import` at the top of the file |
| Images missing in production | Check the `media_data` volume and that `/media/` reaches Django through `server.ts` |
| Server refuses to start: *Set DJANGO_SECRET_KEY* | Add `DJANGO_SECRET_KEY` to the server `.env` (or the GitHub secret) |
| Dealer doesn't see the message button | The account must have the `dealer` role **and** a dealer profile (create dealers in Admin → Dealers & Sales Team) |
