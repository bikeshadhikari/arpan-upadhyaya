# Dr. Arpan Upadhyaya: research website

Personal research website of Dr. Arpan Upadhyaya, family business researcher (PhD, succession management) and Principal of Apollo International College.

## Design system

| Token | Hex | Meaning |
|---|---|---|
| Midnight ink | `#0A1626` | Depth, stability, endurance |
| Navy | `#0F2136` / `#16304D` | Trust, institutional seriousness |
| Heritage brass | `#B88A44` / `#D6B475` | Things that last and gain patina over generations |
| Archival ivory | `#F6F1E6` / `#FBF8F2` | Scholarship, paper, calm |

**Motif:** tree growth rings. Each ring is a generation that held, which stands for resilience and continuity. It appears in the animated hero canvas, the logo mark, the section ornaments and the footer line.

**Type:** Fraunces (editorial serif, headings) + Inter (body).

## Structure

```
index.html                 page markup (sections 01–09)
assets/css/main.css        all styles, responsive, reduced-motion aware
assets/js/main.js          behaviour: rings canvas, three-circle model,
                           Readiness Lens, filters, contact form
assets/data/site.json      CONTENT: research areas, work, questions,
                           journey, contact config (edit this file)
assets/img/portrait.*      optimised portrait (from arpan.png)
```

### Sections
1. **Hero:** "Continuity is designed, not inherited." Animated growth rings, arch portrait, rotating research lens, key facts
2. **Perspective:** core belief and bio
3. **Family enterprise as a system:** interactive three-circle model (7 zones)
4. **Research agenda:** six lines of inquiry *(data-driven)*
5. **Guiding questions** *(data-driven)*
6. **Research & work:** filterable doctoral research and streams *(data-driven)*
7. **Succession Readiness Lens:** 8-item self-assessment with a live radar and score
8. **Leadership & practice:** six roles plus a career timeline *(data-driven)*
9. **Collaborate and Contact:** the cards prefill the contact topic

## Running locally

The content is loaded with `fetch`, so serve the folder over HTTP:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. The site works as-is on GitHub Pages.

## Content to supply

Edit `assets/data/site.json`:
- `config.email`, `linkedin`, `scholar`, `orcid`, `researchgate`. These appear automatically once they are filled in.
- `work[]`: add real publications (title, venue, year, link) once available.
- `journey[]`: add named previous institutions and dates.

## Back end (next phase): plan

The front end is already wired for it:
- **Contact:** set `config.contactEndpoint` (e.g. `/api/contact`). The form POSTs JSON `{name,email,org,topic,message,website}`, and `website` is a honeypot. Until it is set, the form falls back to email (if `config.email`) or WhatsApp.
- **Content API:** `GET /api/content` returns the same shape as `site.json`, so the front end only changes its fetch URL.

Proposed stack: Node.js (Express or Fastify) with SQLite/PostgreSQL:
- `POST /api/contact`: validate, rate-limit, store, email notification
- `GET /api/content`, `GET /api/publications`, `GET /api/insights`
- Authenticated admin to manage publications, insights/articles, talks and enquiries
- Optional: store anonymised Readiness Lens results (opt-in) for research
