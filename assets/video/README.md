# Videos

Put your clips here, or host them on Cloudflare R2 and use the R2 URLs instead.

- `showreel.mp4` — the hero showreel on the home page (16:9, plays muted on loop).
  Until this file exists, the animated placeholder is shown.
- Project clips — any name you like, e.g. `project-01.mp4`. Point to them from
  `assets/js/projects.js` (the `video` field).

Tips
- Export H.264 MP4, 1080p, keep each file under ~50 MB.
- Add a `poster` image (first frame as .jpg) in `projects.js` for a faster first paint.
- Cloudflare Pages has a 25 MB per-file limit, so larger clips should live on R2.
