/* ==========================================================================
   framedax — project list
   This is the ONLY file you edit to add, remove or reorder projects.
   The home page shows the first 5 (skipping any with home: false); the Work page shows all.

   Fields
   - title     Project name shown on the tile and in the viewer
   - type      Short description, e.g. "SaaS launch video"
   - category  One or more of CATEGORIES below, e.g. ['SaaS & product', 'Motion'] (Work filters)
   - home      Set to false to keep a project off the home page (e.g. Claude Fable)
   - ratio     The clip's shape, so it shows uncropped: '16 / 9' (1920×1080) or '1 / 1' (1080×1080), '9 / 16' for vertical
   - tools     e.g. "Ae (editing) · Pr (SFX)"
   - length    e.g. "0:42"
   - video     Path or URL to the .mp4 (e.g. "assets/video/project-01.mp4"
               or your Cloudflare R2 URL). Leave "" to show a placeholder.
   - poster    Optional still image shown before the video loads
   - mark      Optional watermark/handle shown on the clip (e.g. 'd9xfna') — a framedax flow-editing alias
   ========================================================================== */

window.FRAMEDAX_CATEGORIES = ['SaaS & product', 'Motion', 'Flow edits'];

window.FRAMEDAX_PROJECTS = [
  { title: 'Claude Fable', type: 'Personal project', category: ['SaaS & product'], tools: 'Ae (editing) · Pr (SFX)', length: '0:22', video: 'assets/video/showreel.mp4', poster: 'assets/img/showreel-poster.jpg', ratio: '16 / 9', home: false },
  { title: 'Claude',       type: 'Personal project · AI product ad',          category: ['SaaS & product'], tools: 'Ae (editing) · Pr (SFX)', length: '0:10', video: 'assets/video/claude.mp4',      poster: 'assets/img/claude.jpg', ratio: '16 / 9' },
  { title: 'Discord UI',   type: 'Personal project · UI animation',           category: ['SaaS & product'], tools: 'Ae (editing) · Pr (SFX)',      length: '0:20', video: 'assets/video/discord-ui.mp4',  poster: 'assets/img/discord-ui.jpg', ratio: '1 / 1' },
  { title: 'Drake',        type: 'Cinematic music edit',   category: ['Motion'],     tools: 'Pr (editing + SFX)',      length: '0:08', video: 'assets/video/drake.mp4',       poster: 'assets/img/drake.jpg', ratio: '1 / 1' },
  { title: 'Swiggy',       type: 'Personal project · Brand flow edit',        category: ['SaaS & product'],     tools: 'Pr (editing + SFX)',      length: '0:06', video: 'assets/video/swiggy.mp4',      poster: 'assets/img/swiggy.jpg', ratio: '1 / 1' },
  { title: 'Gemini',       type: 'Personal project · AI product spotlight',   category: ['SaaS & product'], tools: 'Ae (editing) · Pr (SFX)',      length: '0:08', video: 'assets/video/gemini.mp4',      poster: 'assets/img/gemini.jpg', ratio: '16 / 9' },
  { title: 'ChatGPT',      type: 'Personal project · Product teaser',         category: ['SaaS & product'], tools: 'Ae (editing) · Pr (SFX)', length: '0:06', video: 'assets/video/chatgpt.mp4',     poster: 'assets/img/chatgpt.jpg', ratio: '16 / 9' },
  { title: 'Claude Ad',    type: 'Personal project · AI brand ad',            category: ['SaaS & product'], tools: 'Ae (editing) · Pr (SFX)', length: '0:07', video: 'assets/video/claude-ad.mp4',   poster: 'assets/img/claude-ad.jpg', ratio: '16 / 9' },
  { title: 'Pinterest',    type: 'Personal project · Platform edit',          category: ['SaaS & product'],     tools: 'Pr (editing + SFX)',      length: '0:07', video: 'assets/video/pinterest.mp4',   poster: 'assets/img/pinterest.jpg', ratio: '16 / 9' },
  { title: 'Welcome to Derry', type: 'Cinematic flow edit',   category: ['Flow edits'],     tools: 'Ae (editing) · Pr (SFX)',      length: '0:14', video: 'assets/video/welcome-to-derry.mp4', poster: 'assets/img/welcome-to-derry.jpg', ratio: '1700 / 1080', mark: 'd9xfna' },
  { title: 'Night Ride', type: 'Cinematic flow edit',   category: ['Flow edits'],     tools: 'Ae (editing) · Pr (SFX)',      length: '0:09', video: 'assets/video/cc-edit-02.mp4', poster: 'assets/img/cc-edit-02.jpg', ratio: '4 / 3', mark: 'd9xfna' },
  { title: 'Pixelated Kisses', type: 'Cinematic flow edit', category: ['Flow edits'], tools: 'Ae (editing) · Pr (SFX)', length: '0:24', video: 'assets/video/pixelated-kisses.mp4', poster: 'assets/img/pixelated-kisses.jpg', ratio: '4 / 3', mark: 'd9xfna' },
  { title: 'Bounce Test',  type: 'Motion study',           category: ['Motion'],         tools: 'Ae (editing) · Pr (SFX)',      length: '0:05', video: 'assets/video/bounce-test.mp4', poster: 'assets/img/bounce-test.jpg', ratio: '1 / 1' }
];
