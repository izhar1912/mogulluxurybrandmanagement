# MLBM — mogulluxurybrandmanagement.com

Multi-page site for Mogul Luxury Brand Management in "The Climb" identity, with a private backend for form entries
and a password-protected admin page.

## What's in this package
| Path | What it is |
|---|---|
| `site/` | The website (published folder) |
| `site/admin/` | Admin page at **/admin**: password sign-in, entries, add/edit/delete, CSV export, change password |
| `netlify/functions/api.mjs` | Private relay at **/api**: the website and admin talk only to this, so the backend address never reaches the browser |
| `netlify.toml` | Tells Netlify to publish `site/` and deploy the relay |

The backend itself (`Code.gs` + `SETUP.md`) comes separately in **MLBM-Backend.zip**. Follow `SETUP.md` once to connect everything.

## Pages
| File | Purpose |
|---|---|
| `index.html` | Home: preloader, hero (a 3D-tilted, moving wall of real project screens), selected work (8 featured), capabilities, process, Mogul Studios, team, CTA |
| `work.html` | All 21 projects with category filters |
| `work/<slug>.html` | Case study per project (hero, overview, recorded walkthrough of the site, mobile view, next project) |
| `services.html` | Six disciplines, Mogul Studios, ways to work together |
| `studio.html` | Standard, Why Mogul, who we serve, embedded partnership, team (Melody & Izhar), creators |
| `contact.html` | Four-step project inquiry → saved privately → `thank-you.html` (no emails are sent) |
| `privacy.html`, `terms.html`, `accessibility.html`, `404.html` | Legal, accessibility statement and error pages |

## How the work previews behave
1. Every project card is the same size and shows the site's homepage still (`images/work/<slug>-card.webp`).
2. On hover, the card dims slightly and a gold **Preview** button appears. On phones the button is always visible.
3. On click, a browser-style window opens and plays a recorded walkthrough of the site (`<slug>-preview.mp4`), with its real animations.
4. **"Visit the website" only appears when the project has a live link** (`data-url`). Projects without one show only "View case study".

## Forms, popups and accessibility
- **Project inquiry (contact.html):** four steps, *About you → Your business → What you need → Timing & budget*, checked step by step.
  Answers save on the visitor's device as they type. If they leave part-way, their next visit shows a "You have an unfinished form"
  popup; **Yes, continue** takes them back to the exact step with their answers filled in, and **No** discards the draft. The draft is
  deleted once the inquiry is sent.
- **Email popup:** appears once per visit after about 16 seconds, at 45% scroll, or when the visitor moves to leave. It doesn't
  appear on the contact, legal or thank-you pages. After a dismissal it stays away for 14 days, and it never returns after a signup.
- **Accessibility menu:** the round button in the corner, or **Alt + A**. It includes How It Works, Oversized Widget, Contrast +,
  Highlight Links, Bigger Text, Text Spacing, Pause Animations, Hide Images, Dyslexia Friendly (OpenDyslexic, bundled with its
  licence), Cursor, Tooltips, Line Height, Text Align, Saturation, Reset All, Move/Hide Widget and a link to the Accessibility
  Statement. Settings are remembered on the device.
- **Where entries go:** inquiries and email signups are stored separately and are visible only on the admin page. Visitors never
  see where the data is kept.
- **Contact email:** info@mlbmrep.com everywhere.

## Adding or editing a project
Project data lives in one place: `projects.py` in the generator (supplied separately). Each project has
`slug, name, cat, industry, url, featured, summary, services, highlights`.
- Set `url=None` to hide the live-site button.
- Set `featured=True` to put a project on the homepage.
- Media per project: `<slug>-card.webp` (1200×750), `-hero.webp` (1280×800), `-mobile.webp` (390 wide, optional),
  and `-preview.mp4` (1280×800 walkthrough). Any screen recording of a site, exported at those sizes as H.264 MP4, can replace them.

To edit by hand without the generator, copy any `.work-card_component` block and change its `data-*` attributes,
then duplicate a `work/<slug>.html` page.

## Class naming — Client First
- Structure: `page-wrapper › main-wrapper › section_[name] › padding-global › container-large › padding-section-[size]`
- Components: `[name]_component`, with elements as `[name]_[element]` (e.g. `work-card_media`, `menu-drawer_link`)
- Utilities: `heading-style-h1…h5`, `text-size-*`, `text-style-*`, `text-color-*`, `background-color-*`, `margin-top-*`, `max-width-*`
- Variants: `is-[variant]` combo classes (e.g. `button is-gold is-small`)
- Files: `css/client-first.css` (tokens, fonts, utilities), `css/mlbm.css` (components) and `css/a11y.css` (accessibility menu)

## Interactions
- **Menu:** the right-side drawer (`menu-drawer_component`) slides in, the page shifts and dims, and links stagger in. The active page is marked in gold.
- **Buttons:** the Arrow Reveal pattern (`button`), where a round arrow badge springs out on hover.
- **3D:** the hero wall of project screens is pure CSS 3D (perspective plus drifting columns), so it works everywhere without WebGL.
- **Motion:** GSAP + ScrollTrigger handle reveals, word-by-word headings, the pinned horizontal process and parallax. Lenis provides smooth scroll.
- **Accessibility:** all motion is reduced or off under `prefers-reduced-motion`. The site supports keyboard navigation and Esc to close the menu and modal.

Headings use one colour and style throughout. Every library is self-hosted in `js/vendor/`. Nothing loads from a CDN.

## ⚠️ Before launch
1. **Font licences.** `fonts/` contains PP Neue Montreal and PP Editorial Old converted from the *Free for Personal Use* files. That licence does not allow commercial or public use. Buy commercial **web** licences from pangrampangram.com and replace the WOFF2 files in `fonts/` with the licensed ones. Keep the same filenames, or update `css/client-first.css`.
2. **Backend.** Connect it with `SETUP.md` (MLBM-Backend.zip), then submit one test inquiry and one email signup and check them on /admin.
3. **Social image.** The social image is at `images/brand/og-image.jpg`, and the page URLs in `sitemap.xml` assume the domain `mogulluxurybrandmanagement.com`.
