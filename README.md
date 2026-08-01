# soramods website

Deployment-ready static site using clean directory URLs.

## Structure

- `index.html` — homepage (`/`)
- `contact/index.html` — contact page (`/contact/`)
- `otherwebsites/index.html` — directory page (`/otherwebsites/`)
- `otherwebsites.json` — directory data
- `assets/css/styles.css` — shared theme and responsive styling
- `assets/js/` — shared and page-specific scripts
- `assets/images/` — image assets

All internal assets use root-relative paths such as `/assets/css/styles.css`, so they work from every directory.

## Run locally

Use a static HTTP server from this directory:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080/`. Opening nested HTML files directly with `file://` is not supported because root-relative paths require a web server.

## Deployment

Upload the contents of this directory to the root of the hosting or GitHub Pages repository. The public URLs will be:

- `https://soramods.pl/`
- `https://soramods.pl/contact/`
- `https://soramods.pl/otherwebsites/`


## AdSense readiness additions (2026-08-01)

Added About, FAQ, Privacy Policy, Cookie Policy and Terms pages, global footer links, expanded homepage text, robots.txt, sitemap.xml and site.webmanifest.

Before enabling Google AdSense:
1. Replace this note with your actual public contact email on the Contact page if it is not already present.
2. Add the AdSense publisher code only after approval.
3. Use a Google-certified CMP for visitors in the EEA, UK and Switzerland before serving ads that use cookies or local identifiers. A custom visual cookie banner alone is not sufficient for Google's certified-CMP requirement.
4. Create ads.txt using the exact publisher ID supplied in your AdSense account; do not use a placeholder publisher ID.
5. Update Privacy and Cookie policies if you enable analytics, advertising, accounts, forms or any additional data collection.

The legal pages are a practical website template, not individual legal advice.
