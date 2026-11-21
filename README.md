# Quizen

Online tests for schools, colleges and companies. Teachers and HR teams create timed assessments (by hand or drafted with AI), assign them to classes or teams, and see results and question-level analytics the moment people submit.

One codebase serves three kinds of organization. The interface speaks each one's language: a school sees *teachers, students, classes and tests*, a college sees *faculty, batches and exams*, and a company sees *assessors, employees, teams and assessments*.

## Features

**For people taking tests**
- Assigned work on the dashboard: to do, in progress, done and missed, with due dates
- Answer-sheet player: keyboard shortcuts, a question navigator, flag-for-review and autosave
- Server-timed attempts. The clock lives on the server, the test auto-submits at the deadline, and late answers are ignored
- Result page with a per-question review and explanations, when the author allows it

**Exam integrity**
- **Per-question timer.** Questions are served one at a time, each with its own countdown. The server sends only the current question, so nobody can read ahead, and it rejects answers that arrive after that question's time. There's no going back.
- **Tab-switch rule**, chosen per assessment:
  - *Off*: switches aren't tracked.
  - *Flag*: the score stands, and the result and leaderboard show the switch count.
  - *Deduct*: a set percentage comes off per switch, which also lowers the rank.
  - *Auto-submit*: the test is submitted after N switches.
- The browser reports when someone leaves the page (tab or app switch, or the window losing focus for over a second). The server counts the switches and applies the rule.
- Each attempt keeps a copy of the rules it started under, so editing the quiz later can't change results already earned.

**For teachers, assessors and admins**
- Multi-tenant organizations with roles (owner, admin, instructor, member) and groups (classes, batches, teams)
- Invite by email in bulk, or share a join code or link; optionally restrict sign-up to email domains (`@school.edu`)
- Assessment builder with points per question, explanations, time limits, pass marks, attempt limits, question and option shuffling, opening and due dates, and controls for when answers are revealed and whether a leaderboard is shown
- Audience control: whole organization, specific groups or people, link-only, public library, or private
- AI question drafting with Google Gemini; the output is validated against the same schema as hand-written questions
- Analytics: participation and completion (who hasn't taken it yet), pass rate, median, score distribution, and item analysis (% correct and the distribution of option picks per question)
- CSV export of results, protected against spreadsheet formula injection
- Questions lock once results exist, so existing scores are never corrupted. Duplicate an assessment to make a new version.

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 (App Router, React Server Components, Route Handlers, Middleware) |
| UI | React 19, Tailwind CSS v4 with design tokens, a custom component kit, no UI library |
| Data | MongoDB with Mongoose (indexes for every hot query path, aggregation pipelines for analytics) |
| Auth | Signed JWT (`jose`) in an httpOnly, SameSite cookie, with server-side session revocation |
| Validation | Zod schemas shared by the API, the AI output check and the tests |
| AI | Google Gemini (`@google/generative-ai`) |
| Email | Nodemailer (SMTP) |
| Quality | Vitest unit tests, ESLint, GitHub Actions CI, Docker (standalone output) |

## Architecture

```
app/
  (marketing)/         landing page, public quiz library (/explore)
  (auth)/              login, register, password reset, invite + join-code acceptance
  (app)/               signed-in area with sidebar: dashboard, assessments, results,
                       people, groups, settings, account, onboarding
  take/                distraction-free test player and leaderboard
  api/                 thin route handlers -> services
lib/
  services/            business logic (orgs, quizzes, attempts, analytics, auth, ai)
  context.js           resolves user + active org + role once per request
  permissions.js       role-based access control
  terminology.js       per-organization vocabulary
  scoring.js           pure grading/statistics (unit tested)
  validation.js        Zod schemas
  api.js, errors.js    consistent error handling for every route
models/                User, Organization, Membership, Group, Invite, Quiz, Attempt
components/ui/         design system (Button, Field, Card, Bubble, Modal, Tabs, ...)
middleware.js          route protection + cross-origin write blocking
```

**Request flow.** Server Components call the service layer directly for reads. Client components send writes through `/api/*` route handlers. Every route handler is wrapped by `handler()`, which connects to the database, maps `ApiError`/`ZodError` to clean JSON responses, and logs unexpected errors without leaking internals.

**Multi-tenancy.** Every organization-scoped document carries `org`. Access is resolved from the user's `Membership` in the *resource's* organization, not from client input. A user can belong to several organizations and switch between them, and still keeps a personal space.

**Attempts.** Starting a test creates an `Attempt` with a server-side deadline (the time limit, capped by the due date). Answers autosave; submission is graded on the server; attempts left open past their deadline are auto-finalised with whatever was saved.

## Security

- Session cookie is `httpOnly`, `SameSite=Lax`, and `Secure` in production; tokens carry no roles. Roles are read from the database on every request.
- Changing or resetting a password, or choosing "sign out of all devices", bumps `sessionVersion` and invalidates existing sessions.
- Middleware blocks cross-origin `POST/PUT/PATCH/DELETE` requests (CSRF defence in depth).
- Rate limits on sign-in (per IP and per account), registration, password reset, join codes, invites and AI generation.
- Timing-safe login: the same bcrypt work is done for unknown emails, so registered addresses can't be enumerated.
- Correct answers never reach test takers before the reveal rules allow it.
- Security headers: CSP, HSTS, `X-Frame-Options`, `nosniff`, `Referrer-Policy` and `Permissions-Policy`.
- Invite and reset tokens are stored only as SHA-256 hashes, and both expire.

## Mobile app

A React Native (CLI, TypeScript) app for Android and iOS lives in [mobile/](mobile/README.md). It uses this API with token sign-in (`X-Client: mobile` plus a Bearer token, stored in the device keychain). Its integration tests run the real app UI against this server: `npm run test:mobile`.

## SEO

- `robots.txt` and `sitemap.xml` are generated from `APP_URL` ([app/robots.js](app/robots.js), [app/sitemap.js](app/sitemap.js)). The sitemap lists the home page, the audience pages, Explore, category pages and every public quiz, and refreshes hourly. Preview and non-production deployments send `Disallow: /` so they never get indexed.
- Audience landing pages (`/for/schools`, `/for/colleges`, `/for/companies`) target the searches each buyer makes. They're pre-rendered, with FAQ and breadcrumb structured data.
- Structured data (JSON-LD): Organization, WebSite with a site search box, SoftwareApplication, FAQPage, BreadcrumbList, and `Quiz` on public quiz pages. Answers are never included.
- Each public quiz gets its own title, description, canonical URL and generated share image (`/take/[id]/opengraph-image`).
- Signed-in pages, auth utilities, leaderboards (they contain people's names) and internal search results are `noindex`.
- Covered by `e2e/seo.spec.mjs`.

**`APP_URL` must be the production URL at build time.** robots.txt, the sitemap and canonical URLs are baked in during `next build`.

After deploying, add the site to Google Search Console and Bing Webmaster Tools, then submit `https://<your-domain>/sitemap.xml`.

## Getting started

```bash
npm install
cp .env.example .env.local     # fill in MONGODB_URI, JWT_SECRET, APP_URL
npm run dev
```

Open http://localhost:3000. Without SMTP settings, invite and reset emails are printed to the terminal.

### Upgrading an existing v1 database

```bash
npm run migrate -- --dry-run   # see what will change
npm run migrate                # convert users, quizzes and results -> attempts
```

The migration is idempotent and leaves the old `results` collection in place.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` / `npm start` | Production build / serve |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | Browser end-to-end and SEO tests (Playwright, in-memory MongoDB; builds first) |
| `npm run lint` | ESLint |
| `npm run migrate` | v1 to v2 data migration |

## Deployment

- **Vercel:** set the environment variables from `.env.example` and deploy. [vercel.json](vercel.json) pins server functions to Mumbai (`bom1`) to sit next to the MongoDB Atlas cluster. Every page makes several database queries, so if the database moves, change this region to match.
- **Docker:** `docker build -t quizen . && docker run -p 3000:3000 --env-file .env.local quizen`. The image runs as a non-root user and has a health check against `/api/health`.

For several instances, move the in-memory rate limiter (`lib/rate-limit.js`) to Redis or Upstash. The function signature stays the same.

## License

MIT
