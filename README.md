# framedax — website

Static site: plain HTML, CSS and JavaScript. No build step, no frameworks.

## File structure

```
framedax-site/
├── index.html            Home — hero, showreel, work, services, process, FAQ, contact CTA
├── work.html             Work — filters, project grid, project viewer
├── contact.html          Contact — email, socials, project brief form
├── vercel.json           Vercel cache rules
└── assets/
    ├── css/
    │   ├── base.css      Shared: colours, grid, nav, buttons, reveal animation, loader, footer
    │   ├── home.css      Home page sections
    │   ├── work.css      Work page grid + viewer
    │   └── contact.css   Contact page + form
    ├── js/
    │   ├── projects.js   ← YOUR PROJECTS LIVE HERE (edit this to add work)
    │   ├── main.js       Shared: scroll reveal + page-transition loader
    │   ├── home.js       Home: work strip, showreel player, FAQ
    │   ├── work.js       Work: filters, grid, viewer
    │   └── contact.js    Contact: copy email, brief form
    ├── img/
    │   ├── logo.svg
    │   └── favicon.svg
    └── video/            Showreel + project clips (or use R2 URLs)
```

## Adding a project

Open `assets/js/projects.js` and add a line:

```js
{ title: 'Nova launch', type: 'SaaS launch film', category: 'SaaS & product', tools: 'Ae', length: '0:45', video: 'assets/video/nova.mp4', poster: '' },
```

- The **home page** shows the first 5 projects, so order matters.
- The **Work page** shows all of them. `category` must match one of `FRAMEDAX_CATEGORIES` for the filters.
- Leave `video` empty to show the placeholder tile.

## Showreel

Drop `showreel.mp4` into `assets/video/`, or change the `src` on the `<video class="reel-video">` in `index.html` to your R2 URL. Until a video loads, the animated placeholder shows.

## Animation settings

- **Smooth scrolling**: [Lenis](https://github.com/darkroomengineering/lenis) 1.1.13, loaded from unpkg in each page. Tune `duration` in `startLenis()` in `assets/js/main.js`. If it can't load, the site falls back to normal scrolling.
- **Scroll reveal** (fade + soft blur + rise): `--appear: 1.2s` and the `--ease-out` curve at the top of `assets/css/base.css`. Per-element delays use `style="--d:120ms"`.
- **Hero drift + showreel scale-in**: `buildScrollMotion()` in `assets/js/home.js`.
- **Footer sheen**: `animation: sheen 14s` in `assets/css/base.css`.
- **Page loader**: `LOADER_MS = 100` in `assets/js/main.js` (logo animation before leaving). Pages are prefetched on hover, so the whole switch takes about 0.2s.
- Everything respects the visitor's "reduce motion" setting.

## Contact form setup (one-time)

The contact form uses [Web3Forms](https://web3forms.com) — free, no backend.

1. Go to web3forms.com, enter `framedaxx@gmail.com` and get your **Access Key** by email.
2. The key is already set in `assets/js/contact.js` (`WEB3FORMS_KEY`). To change it, replace it there.
3. Done. Every brief arrives in your inbox; hitting Reply goes straight to the visitor.

If sending ever fails (or the key is missing), visitors see a popup pointing them to your Instagram (@framedax_).

## Still to fill in

- X URL: search the files for `href="#" target="_blank"`. It appears in each page's footer, and twice more on the Contact page (links list + round icon buttons).
- FAQ placeholders in `index.html`: `[X–Y] days`, `[N] rounds`, `[YOUR RATE]`.
- Real project titles, clips and lengths in `projects.js`.

## Preview locally

Open `index.html` directly, or run a tiny server from this folder (better for video):

```
npx serve .
```

## Deploy (Cloudflare Pages)

1. Push this folder to a GitHub repo.
2. Cloudflare dashboard → Workers & Pages → Create → Pages → connect the repo.
3. Build command: *(none)*. Output directory: `/` (the repo root).
4. Videos over 25 MB: upload to an R2 bucket with public access, and use those URLs in `projects.js` and for the showreel.

## Videos: full + preview
Every clip exists twice:
- `assets/video/<name>.mp4` — full quality (plays in the viewer and the showreel)
- `assets/video/preview/<name>.mp4` — light 720p copy (plays in the Work grid and home cards)
If a preview is missing, the site falls back to the full file automatically.
