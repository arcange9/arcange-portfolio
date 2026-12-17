# Arcange Personal Portfolio

[![Portfolio quality checks](https://github.com/arcange9/arcange-portfolio/actions/workflows/portfolio-ci.yml/badge.svg)](https://github.com/arcange9/arcange-portfolio/actions/workflows/portfolio-ci.yml)

A responsive, full-stack developer portfolio and content-management platform for **Mukamyi Izere Arcange**. The project includes a public portfolio, a separate authenticated admin application, and an API backed by MongoDB.

The visual identity uses an obsidian-black interface with emerald and amber accents, compact content previews, dedicated content pages, motion effects and a custom desktop cursor.

## Live applications

| Application | URL |
|---|---|
| Public portfolio | [arcange-portfolio.vercel.app](https://arcange-portfolio.vercel.app) |
| Admin dashboard | [arcange-portfolio-admin.vercel.app](https://arcange-portfolio-admin.vercel.app) |
| Backend API | [arcange-portfolio-api.onrender.com](https://arcange-portfolio-api.onrender.com) |
| API health check | [`/api/health`](https://arcange-portfolio-api.onrender.com/api/health) |

The public website and admin dashboard are separate Vercel applications. The API is deployed separately.

## Project structure

```text
arcange-portfolio/
├── apps/
│   ├── web/          # Public React + Vite portfolio
│   ├── admin/        # Authenticated React + Vite CMS dashboard
│   └── api/          # Express REST API and MongoDB models
├── packages/         # Shared workspace packages
├── docs/             # Project documentation
├── scripts/          # Project scripts
├── .github/
│   └── workflows/    # GitHub Actions quality checks
├── package.json      # npm workspace and root scripts
└── README.md
```

## Main features

### Public portfolio

- Dedicated pages for About, Skills, Projects, Education, Experience, Achievements, Certificates and Contact.
- Compact homepage previews with links to the full content pages.
- Skills grouped into areas such as Programming Languages, Web Development, AI & Machine Learning, Databases, Embedded Systems & IoT, Digital Electronics, Computer Hardware, Design & CAD, Desktop Applications, Developer Tools and Operating Systems.
- Technology logos and category filters on the skills page.
- Project browsing with category filters and search.
- Complete contact details, configured social links and the contact form on the homepage.
- Responsive layouts for desktop, tablet and mobile screens.
- Three.js hero visuals, animated sections and 3D card interactions.
- A custom animated orbital cursor on devices with a fine pointer. It is disabled for touch devices and users who prefer reduced motion.
- An animated CSS-3D loading experience.
- Admin-configurable theme colors, section visibility, section order, preview counts and motion settings.

### Admin dashboard

The separate admin application provides content-management tools for:

- Profile and biography.
- Projects and technologies.
- Skills, categories, logo identifiers and publication status.
- Education and experience.
- Achievements and certificates.
- Social links.
- CVs and media.
- Website settings, page sections, theme and motion controls.
- Contact-message inbox.
- Portfolio analytics.
- Audit logs, content revisions and Trash.
- JSON content backup.

Admin access supports Google OAuth when configured and private access-token sign-in. Both methods are restricted to the configured authorized Admin email.

### Backend API

The API provides:

- Public portfolio content.
- Authenticated content-management endpoints.
- Google OAuth and private access-token session handling.
- MongoDB-backed session storage.
- Image and document upload endpoints.
- Contact-message submission and admin inbox endpoints.
- Analytics and audit records.
- Content revision, restore and Trash operations.
- Website settings validation.
- API and database health reporting.

Uploaded images are limited to 5 MB and supported image formats. CV document uploads support PDF and DOCX files up to 10 MB. Managed media is stored in Supabase Storage.

## Technology stack

| Area | Technologies |
|---|---|
| Public frontend | React, Vite, Framer Motion, Three.js, Lucide React |
| Admin frontend | React, Vite, Lucide React |
| Backend | Node.js, Express |
| Database and sessions | MongoDB, Mongoose, connect-mongo |
| Authentication | Passport.js, Google OAuth 2.0, private access-token sign-in |
| Security | Helmet, CORS allowlisting, CSRF protection, rate limiting, secure sessions |
| Media storage | Supabase Storage |
| Public/admin hosting | Vercel |
| API hosting | Render |
| Automation | GitHub Actions |

## Public page routes

The public application supports these paths:

| Page | Route |
|---|---|
| Home | `/` |
| About | `/about` |
| Skills | `/skills` |
| Projects | `/projects` |
| Education | `/education` |
| Experience | `/experience` |
| Achievements | `/achievements` |
| Certificates | `/certificates` |
| Contact | `/contact` |

Vercel rewrite rules send these page requests to the React application so direct visits and browser refreshes work.

## Getting started

### Requirements

- Node.js 22 or a compatible modern Node.js release.
- npm with workspace support.
- A MongoDB database for the API.
- A private random Admin access token configured on the API host.
- Supabase Storage credentials if you need to upload images or CV documents.

### 1. Clone and install

```bash
git clone https://github.com/arcange9/arcange-portfolio.git
cd arcange-portfolio
npm install
```

### 2. Configure the API

Copy `apps/api/.env.example` to `apps/api/.env` and set the values for your development environment.

Required API variables:

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | MongoDB connection string |
| `SESSION_SECRET` | Long, random session-signing secret |
| `ADMIN_EMAIL` | The single authorized Admin email address (`mukamyiizerearcange@gmail.com`) |
| `ADMIN_ACCESS_TOKEN` | Private sign-in token; at least 32 characters, stored only in the API host's secret environment settings |
| `API_URL` | Public API base URL used by the service and optional OAuth callback |

Other API settings:

| Variable | Purpose |
|---|---|
| `PORT` | API listening port; defaults to `5000` |
| `NODE_ENV` | Set to `development` locally and `production` when deployed |
| `WEB_URL` | Public website origin allowed by CORS |
| `ADMIN_URL` | Separate admin application origin allowed by CORS and used after login |
| `UPLOAD_DIR` | Local upload directory setting |
| `SUPABASE_URL` | Supabase project URL for managed uploads |
| `SUPABASE_SECRET_KEY` | Server-only Supabase secret key |
| `SUPABASE_STORAGE_BUCKET` | Storage bucket name; defaults to `portfolio-images` |

Supabase variables are needed for managed image and document uploads. Never expose the Supabase secret key in frontend code.

For local development, the API normally listens on `http://localhost:5000`. Set `WEB_URL` and `ADMIN_URL` to the actual local origins used by your Vite development servers.

### 3. Configure the frontend applications

The public website and admin application both read `VITE_API_URL`.

Create `apps/web/.env.local`:

```env
VITE_API_URL=http://localhost:5000
```

Create `apps/admin/.env.local`:

```env
VITE_API_URL=http://localhost:5000
```

For production, set `VITE_API_URL` to:

```text
https://arcange-portfolio-api.onrender.com
```

### Render API environment checks

The Render API service needs these private environment variables:

- `ADMIN_EMAIL`: the authorized Admin email address.
- `ADMIN_ACCESS_TOKEN`: optional at API startup, but required for token login; when configured it must contain at least 32 characters.
- `API_URL`: optional on Render; the API uses Render's `RENDER_EXTERNAL_URL` when this is omitted.
- `WEB_URL` and `ADMIN_URL`: optional for the standard Vercel domains; production defaults are `https://arcange-portfolio.vercel.app` and `https://arcange-portfolio-admin.vercel.app`. Set these only when using custom domains.
- `MONGODB_URI` and `SESSION_SECRET`: required for the database-backed Admin account and sessions.
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`: set both to enable Google sign-in. Leave both unset to disable it.

Do not put the access token or Google client secret in Vite frontend variables or commit them to Git. If the token is missing or shorter than 32 characters, token sign-in is disabled while the API and correctly configured Google sign-in can still run. Missing core server settings such as the database URI or session secret will still prevent the API from starting.

The Admin login now displays an API-connection error separately from an explicit Google-disabled status. This makes a failed/unavailable API deployment distinguishable from missing Google OAuth configuration.

### 4. Configure Admin token sign-in

The Admin dashboard offers two sign-in methods: Google OAuth when the API has `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, or the private access-token form. Both methods are restricted to `ADMIN_EMAIL`. The token is checked by the API and is never placed in frontend code, committed to Git, or stored in browser local storage.

Generate a fresh random token locally with Node.js:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Set these values in Render → your API service → Environment:

- `ADMIN_EMAIL=mukamyiizerearcange@gmail.com`
- `ADMIN_ACCESS_TOKEN` = the newly generated token

The token must be at least 32 characters. Keep it private and do not commit it to `.env.example`, GitHub, or frontend environment variables. The login endpoint rate-limits failed attempts, uses a constant-time token comparison, rotates the server session after sign-in, and uses the existing CSRF protection for Admin actions.

For local development, put the same two variables in your untracked `apps/api/.env` file. Never use a token that has been shared in a chat or public place; generate a fresh one.

Google OAuth is optional and can be enabled by setting both `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` on the API host. If enabled, register `https://arcange-portfolio-api.onrender.com/api/auth/google/callback` (or `{API_URL}/api/auth/google/callback` when using a custom API URL) as its authorized redirect URI. Render provides `RENDER_EXTERNAL_URL` and runs Node services in production mode by default, so the standard service URL is detected automatically.

### 5. Run the applications

Run each command in a separate terminal from the repository root:

**Public website**

```bash
npm run dev
```

**Admin dashboard**

```bash
npm run dev:admin
```

**API**

```bash
npm run dev:api
```

Vite may select another available port if its default port is already in use. Set the corresponding `WEB_URL` and `ADMIN_URL` values to the actual development origins.

## Build and quality checks

Build the frontend workspaces from the repository root:

```bash
npm run build
```

The GitHub Actions workflow `.github/workflows/portfolio-ci.yml` runs on pull requests to `main` and relevant pushes. It:

1. Installs the npm workspace dependencies.
2. Builds the public website and admin dashboard.
3. Runs Node.js syntax checks on the API source files.

The API package currently uses `npm start` for production and `npm run dev` for watch-mode development.

## Deployment

### Vercel — public website

- Project root directory: `apps/web`
- Build command: `npm run build`
- Output directory: `dist`
- Set `VITE_API_URL` to the deployed API URL.

### Vercel — admin dashboard

- Project root directory: `apps/admin`
- Build command: `npm run build`
- Output directory: `dist`
- Set `VITE_API_URL` to the same deployed API URL.

### Render — API

- Deploy the API from `apps/api` using the repository's workspace-aware install configuration.
- Start command: `npm start`
- Configure the required API environment variables in Render.
- Set `WEB_URL` and `ADMIN_URL` to the deployed Vercel origins.
- Set `API_URL` to the public Render API origin.
- Configure Google OAuth's authorized redirect URI to `{API_URL}/api/auth/google/callback`.

After deployment, check:

```text
https://arcange-portfolio-api.onrender.com/api/health
```

A healthy response reports `ok: true` and `database: "connected"`.

## Security notes

- Do not commit `.env`, `.env.local`, Admin access tokens, OAuth secrets, database credentials or Supabase secret keys.
- Keep Supabase secret credentials on the server only. Never prefix them with `VITE_`.
- Admin routes require an authenticated session for the configured Admin email. Token sign-in is rate-limited; access tokens are compared in constant time and kept server-side.
- State-changing admin requests use CSRF protection.
- Sessions are stored in MongoDB.
- The API uses request rate limits, security headers and origin checks.
- Uploaded files are validated by content signatures and size limits.

## Contributing

1. Create a feature branch from `main`.
2. Make focused changes and preserve existing CMS data and API contracts.
3. Run `npm run build` locally.
4. Open a pull request against `main`.
5. Check the GitHub Actions quality workflow before merging.

## License

No license is currently specified in this repository. Contact the repository owner before reusing or redistributing project code.
