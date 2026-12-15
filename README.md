# robbertvanderburg.github.io

Personal academic website of Robbert van der Burg, PhD candidate in the Department of Mathematics at Vrije Universiteit Amsterdam. It is built with [Jekyll](https://jekyllrb.com/) and hosted on GitHub Pages.

**Live site:** <https://robbertvanderburg.github.io>

## Pages

| Page | Source | Content |
| --- | --- | --- |
| Home | `index.html` | Profile banner, two research projects and the three newest news items |
| Publications | `publications.html` | Searchable paper list rendered from `_data/publications.yml` |
| News & talks | `news.html` | All news items from `_data/news.yml`, grouped by year |
| Academic CV | `cv.html` | Research, talks, teaching and education, with a PDF download |

## File overview

```
├── _config.yml                     # Title, author details, profile links, hidden papers, plugins
├── index.html, publications.html, news.html, cv.html
│
├── _layouts/default.html           # Template around every page: head, navigation, footer, scripts
├── _includes/
│   ├── storm-profile.html          # Homepage banner: name, role, portrait
│   ├── profile-links.html          # VU, Mosaic, LinkedIn and Google Scholar buttons
│   ├── nav.html, footer.html       # Navigation bar with theme switch, and footer
│   ├── activity.html               # One news item
│   └── paper*.html                 # One publication: authors, links, citation
│
├── _data/
│   ├── news.yml                    # News items and talks, newest first
│   ├── education.yml               # Degrees on the CV
│   ├── publications.yml            # AUTO-GENERATED, do not edit by hand
│   └── preprint_dois.yml           # arXiv DOIs that Semantic Scholar may lack
│
├── _sass/_portfolio.scss           # Homepage sections below the banner
├── assets/
│   ├── css/style.scss              # Colours, typography and shared layout, light and dark
│   ├── css/storm-profile.css       # Homepage banner
│   ├── js/                         # Theme, project buttons, paper search, animations, links
│   ├── fonts/, images/             # Local fonts with their licences, photographs, favicon
│   └── downloads/                  # CV as PDF, generated from the CV page
│
├── scripts/
│   ├── fetch_publications.py       # Semantic Scholar → _data/publications.yml
│   ├── export-cv.cjs               # CV page → PDF
│   └── generate_research_network.py  # Draws the network behind the homepage name
├── tests/                          # Browser tests and link checker
├── .github/workflows/
│   └── update-publications.yml     # Runs fetch_publications.py every day
│
├── *.pdf                           # Talk slides, linked from news items
├── googlec7394654ebbf34ba.html     # Google Search Console verification, keep it
├── robots.txt                      # Points search engines to sitemap.xml
├── Gemfile, package.json           # Ruby and Node dependencies
└── DESIGN.md, PRODUCT.md, DEPLOYMENT.md  # Design system, site goals, deployment and rollback
```

## Updating content

`main` is the live site: every push to it goes online. To go back to the original website, see [production deployment and rollback](DEPLOYMENT.md).

### News

Add an entry at the **top** of `_data/news.yml`:

```yaml
- date: 2026-04-01
  category: Seminar
  title: Talk title
  text: "Summary of the talk."
  venue: Seminar name
  slides: /My_Talk.pdf
  links:
    - {label: Read the preprint, url: "https://doi.org/10.48550/arXiv.2603.26414"}
```

`venue`, `slides` and `links` are optional.

- Wrap `text` in double quotes and use single quotes inside the HTML.
- A YAML syntax error (for example a stray `"`) **breaks the whole site build**. Check the file before pushing; see [Checking your changes](#checking-your-changes).
- The homepage shows the three newest items. On phones and upright tablets it leaves out the text and venue, so give each item a title that makes sense on its own. The News page shows everything.

### Talk slides and other files

Put the PDF in the repository root and set the entry’s `slides` field to its root-relative path. An entry with slides also appears under talks in the CV, so [refresh the CV download](#cv-download) afterwards.

### Publications

Publications update **automatically**. Every day at 04:17 UTC, the GitHub Action in `.github/workflows/update-publications.yml` runs `scripts/fetch_publications.py`. The script pulls your papers from [Semantic Scholar](https://www.semanticscholar.org/author/2491518526) (author ID in `_config.yml` under `author.semantic_scholar`) and writes them to `_data/publications.yml`. If the list changed, the action commits the file and the site rebuilds. Because the list is part of the static HTML, search engines see every paper.

- **Run it now:** on GitHub, open **Actions → Update publications → Run workflow**.
- **Run it locally:**
  ```bash
  pip install requests pyyaml
  python scripts/fetch_publications.py
  ```
  Then commit `_data/publications.yml`.
- Newly posted papers can take a few days to show up on Semantic Scholar. Wrong or missing details should be corrected there.
- **Hide a paper:** add its Semantic Scholar paper ID (the last part of a `semanticscholar.org/paper/...` URL) to `semantic_scholar_exclude` in `_config.yml`. Better still, remove it from your claimed author page on Semantic Scholar.
- The anonymous Semantic Scholar API is rate limited, so the script retries on errors. If runs keep failing, [request a free API key](https://www.semanticscholar.org/product/api#api-key-form) and add it as a repository secret named `S2_API_KEY` (**Settings → Secrets and variables → Actions**); the workflow picks it up automatically.
- **Missing DOI:** if Semantic Scholar has no DOI for a preprint, add its arXiv number and DOI to `_data/preprint_dois.yml`.
- Don't edit `_data/publications.yml` by hand, because the next run overwrites it.
- GitHub pauses scheduled actions in repositories with no activity for 60 days. If that happens, re-enable the workflow from the Actions tab.

### Bio, research interests, CV

- **Research introduction and projects:** edit `index.html`.
- **Name, role and portrait in the banner:** edit `_includes/storm-profile.html`. Images go in `assets/images/`. Search engines get a separate portrait, `robbert-portrait.webp`, through the structured data at the top of `index.html`.
- **Education:** edit `_data/education.yml`.
- **Research and teaching on the CV:** edit `cv.html` and copy the pattern of the existing entries.
- **Email, affiliation and profile links:** edit the `author` fields in `_config.yml`. The VU, Mosaic, LinkedIn and Google Scholar buttons disappear when their field is empty.

### CV download

The PDF behind “Download CV” is generated from the CV page. Refresh it after changing the CV, adding a talk with slides, or editing the print styling:

```bash
JEKYLL_ENV=production bundle exec jekyll build
npm run cv:pdf
```

Commit the PDF together with its receipt, `scripts/cv-export.json`. To see whether the PDF is still up to date, run the build and then `npm run cv:pdf -- --check`. Both commands need the [test setup](#checking-your-changes).

### Styling

`assets/css/style.scss` defines the shared light and dark palettes, `assets/css/storm-profile.css` the homepage banner, and `_sass/_portfolio.scss` the rest of the homepage. [DESIGN.md](DESIGN.md) describes the design system and the layout at each screen width. Each research project shows a credited location photograph.

The Utrecht cover and project images are WebP versions of Omegium’s photograph, released under CC0. [Powerlines in fog in Utrecht](https://commons.wikimedia.org/wiki/File:Powerlines_in_fog_in_Utrecht.jpg)

The Badhoevedorp photograph and thumbnail are cropped and resized WebP versions of Milliped’s aerial photograph. Both versions use the original CC BY-SA 4.0 license. [Original photograph](https://commons.wikimedia.org/wiki/File:Aerial_photograph_of_KnooppuntBadhoevedorpNov2018.jpg) · [License](https://creativecommons.org/licenses/by-sa/4.0/)

## Local development

Requires Ruby (3.x) with Bundler, and Node.js for `npm run dev`, the tests and the CV download.

```bash
bundle install
npm run dev
```

Open <http://localhost:4000>. The preview refreshes on save. You can also start it directly with `bundle exec jekyll serve --livereload`. The built site goes to `_site/`, which git ignores.

To preview on a phone on the same Wi-Fi, run `bundle exec jekyll serve --host 0.0.0.0` and open `http://<your computer's IP address>:4000`.

Changes to `_config.yml` only take effect after you restart `jekyll serve`.

### Checking your changes

```bash
# Check that the news file is valid YAML
ruby -ryaml -rdate -e 'YAML.load_file("_data/news.yml", permitted_classes: [Date]); puts "ok"'

# Full production build: fails loudly on errors
JEKYLL_ENV=production bundle exec jekyll build
```

The browser tests check every page for layout, accessibility and interaction problems at 15 screen sizes, in light and dark mode. They start their own local server.

```bash
# Once
npm ci
npx playwright install

# All browsers, or only Chromium
npm test
npm test -- --project=chromium
```

## Deployment

GitHub Pages builds and deploys the site automatically on every push to `main`. If a deploy fails, see the **Actions** tab of the repository (the "pages build and deployment" run).
