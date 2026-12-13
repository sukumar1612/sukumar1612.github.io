# sukumar1612.github.io

Source for my personal site, served by GitHub Pages at https://sukumar1612.github.io.

The site tells one story in five parts: preventive healthcare, through wearables, the apps I've built for it (Goodbot, then Empowering at NUS HIRL), the data pipeline that became the base for longevity models, and an invitation to follow along, tangents included.

Plain HTML, CSS and JavaScript, no build step. Edit the files, commit, push to `main`, and the change is live in about a minute.

- `index.html` is the page. `css/site.css` holds the palette, type and layout. `js/site.js` runs the signals chart, the pipeline stages and the picture-slot fallbacks.
- `assets/` is for the portrait and app screenshots; see `assets/README.md` for the expected file names.
- `404.html` is served for unknown paths.
- `.nojekyll` tells GitHub Pages to serve the files as they are instead of running them through Jekyll.

To preview locally:

    python3 -m http.server 8000

then open http://localhost:8000.
