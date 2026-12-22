# Dr. Arpan Upadhyaya: research website

Personal research website of Dr. Arpan Upadhyaya, family business researcher (PhD, succession management) and Principal of Apollo International College.

## Design: "Roots to Summit"

The site is one climb from roots to summit: the banyan, whose aerial roots become new trunks (succession, resilience), and the Himalaya at dawn (patience, pinnacle). Full direction and review sheets: `docs/outline-v3/`.

| Token | Hex | Meaning |
|---|---|---|
| Deodar | `#17251F` | Himalayan cedar: resilience |
| Granite | `#36403B` | Bedrock: foundation |
| Lichen | `#B5BEA4` | Slow growth, partnership: patience |
| Snowline | `#ECEFE8` | Clarity |
| Alpenglow | `#EFB394` / `#F7D9C2` | First light on the summit: pinnacle |
| Gurans | `#A3243A` | Nepal's national flower: heritage (used sparingly) |

**Type:** Bricolage Grotesque (headlines that "grow" from thin to bold), Literata (reading), Noto Serif Devanagari (Nepali).
**Motion:** GSAP + ScrollTrigger and Lenis, self-hosted in `assets/vendor/`. Reduced-motion users get the finished state.

## Structure

```
index.html            home page; each section has data-section, each menu link data-menu (for the admin, next phase)
assets/css/site.css   all styles, responsive
assets/js/site.js     banyan hero, scroll scenes, research network, Readiness Lens, role toggle, routes, contact
assets/vendor/        gsap, ScrollTrigger, lenis
assets/img/           mark and interim portrait (to be replaced by the new shoot)
```

### Home sections
1. Hero: the living banyan (cursor is the light)
2. The question: belief statement, words settle into the three-circle model
3. Research network: four roots, ten lines of inquiry
4. Doctoral study: four questions, horizontal scroll
5. Readiness Lens: four sliders grow a tree
6. Researcher and principal: role toggle and career rings
7. Writing and research
8. Four ways to work together
9. Summit: contact (opens WhatsApp until the email form is built)

## Admin dashboard and maintenance mode

The site has an admin dashboard at **/admin**. Phase 1 includes:

- **Maintenance mode.** One switch puts the whole site under maintenance. The heading, message and small note on the maintenance page are editable, with a live desktop and mobile preview.
- While maintenance is on, a signed-in admin still sees the full site. Vercel preview deployments always show the full site.
- The site **starts under maintenance** until it is switched off from the dashboard.

### One-time setup on Vercel

1. **Admin password:** Project, then Settings, then Environment Variables. Add `ADMIN_PASSWORD`. Optional: `ADMIN_USERNAME` (default `admin`) and `SESSION_SECRET` (long random text).
2. **Storage:** Project, then the Storage tab, then Create Database, then **Upstash for Redis** (free). Connect it to this project. Vercel adds `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
3. **Redeploy** the latest production deployment.

Until storage is connected, the site uses the built-in defaults (maintenance on) and the dashboard cannot save.

### How it works

Built with Next.js (App Router).

```
app/                       pages: home, /writing, /writing/[slug], not found; app/api/** route handlers
components/                the page markup (server components) and Boot (loads the animation scripts)
proxy.js                   runs before every page: shows the maintenance page (HTTP 503) when on
lib/api/                   API logic: session (sign in/out), contact form, admin content/writings/media/messages
lib/                       shared code: auth, storage (Upstash REST), content defaults, maintenance page
public/assets/             styles, images and the hero/section scripts (banyan.js, site.js)
public/admin/              the dashboard (static, no build step)
scripts/dev-local.js       local dev with an in-memory store:  ADMIN_PASSWORD=x npm run dev:local
scripts/test.js            end-to-end checks against the production build:  npm run build && npm test
```

## Back end: next phase (after the front end is approved)

Built on the same pieces as maintenance mode (Vercel functions + Upstash Redis, Vercel Blob for images):
- **Pages and sections:** turn each `data-section` on or off, reorder, edit text
- **Menu:** add, rename, reorder, enable or disable `data-menu` links
- **Media:** upload and replace photos
- **Publications and insights:** add papers and essays with citations and PDFs
- **Messages:** contact form inbox (replaces the WhatsApp hand-off), with email notification
- **Site settings:** contact details, social links, SEO
