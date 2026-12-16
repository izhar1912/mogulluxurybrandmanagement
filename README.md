# MLBM — mogulluxurybrandmanagement.com

Static, multi-page site for Mogul Luxury Brand Management in "The Climb" identity.
No build step: upload the folder to Netlify (drag-and-drop) and it works.

## Pages
| File | Purpose |
|---|---|
| `index.html` | Home: preloader, hero (a 3D-tilted, moving wall of real project screens), selected work (8 featured), capabilities, process, Mogul Studios, team, CTA |
| `work.html` | All 22 projects with category filters |
| `work/<slug>.html` | Case study per project (hero, overview, recorded walkthrough of the site, mobile view, next project) |
| `services.html` | Six disciplines, Mogul Studios, ways to work together |
| `studio.html` | Standard, Why Mogul, who we serve, embedded partnership, team (Melody & Izhar), creators |
| `contact.html` | Inquiry form → same Google Sheet (Apps Script) as the previous site → `thank-you.html` |
| `privacy.html`, `terms.html`, `404.html` | Legal and error pages |

## How the work previews behave
1. Every project card is the same size and shows the site's homepage still (`images/work/<slug>-card.webp`).
2. On hover, the card dims slightly and a gold **Preview** button appears. On phones the button is always visible.
3. On click, a browser-style window opens and plays a recorded walkthrough of the site (`<slug>-preview.mp4`), with its real animations.
4. **"Visit the website" only appears when the project has a live link** (`data-url`). Projects without one show only "View case study".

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
- Files: `css/client-first.css` (tokens, fonts, utilities) and `css/mlbm.css` (components)

## Interactions
- **Menu:** the right-side drawer (`menu-drawer_component`) slides in, the page shifts and dims, and links stagger in. The active page is marked in gold.
- **Buttons:** the Arrow Reveal pattern (`button`), where a round arrow badge springs out on hover.
- **3D:** the hero wall of project screens is pure CSS 3D (perspective plus drifting columns), so it works everywhere without WebGL.
- **Motion:** GSAP + ScrollTrigger handle reveals, word-by-word headings, the pinned horizontal process and parallax. Lenis provides smooth scroll.
- **Accessibility:** all motion is reduced or off under `prefers-reduced-motion`. The site supports keyboard navigation and Esc to close the menu and modal.

Headings use one colour and style throughout. Every library is self-hosted in `js/vendor/`. Nothing loads from a CDN.

## ⚠️ Before launch
1. **Font licences.** `fonts/` contains PP Neue Montreal and PP Editorial Old converted from the *Free for Personal Use* files. That licence does not allow commercial or public use. Buy commercial **web** licences from pangrampangram.com and replace the WOFF2 files in `fonts/` with the licensed ones. Keep the same filenames, or update `css/client-first.css`.
2. **Form.** The form posts to the Apps Script endpoint from the previous site, using the same field names. Submit one test inquiry after deploying.
3. **Social image.** The social image is at `images/brand/og-image.jpg`, and the page URLs in `sitemap.xml` assume the domain `mogulluxurybrandmanagement.com`.
