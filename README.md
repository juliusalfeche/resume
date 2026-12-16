# Julius Alfeche | Portfolio

Official portfolio and interactive resume of **Julius Alfeche**, a Data and Operations Analyst based in Cebu City, Philippines.

👉 **Live site:** https://juliusalfeche.com

![Julius Alfeche | Data & Operations Analyst](assets/img/og-cover.png)

## What's on the site

- **Header** with the CV name and title, **Download CV** and **Download Resume** buttons, a contact button, and four highlights that count up on their own from the page's own content.
- **Summary, Experience, Projects, Skills, Education, Testimonials and Services** as simple sections that open one at a time, in the same order and wording as the CV.
- **Experience** shows each client with its logo, and a timeline of the company's acquisitions.
- **Projects** shown as a grid of cards. The whole card is a link.
- **Testimonials** in a swipeable carousel that loops forever and moves on by itself every 8 seconds, with a red bar showing the wait. It pauses whenever you hover, touch, or focus it with the keyboard. You can also swipe, drag with the mouse, use the arrow keys, the buttons, or tap a photo.
- **Services** with availability, and a link to the services hub on the JAHub forum.
- **Light and dark theme.** Dark (the same palette as the DLBB forum and QuakesPH) is the default; the choice is remembered on the device.
- A print layout that opens every section automatically.
- Works with the keyboard and screen readers, and respects the "reduce motion" setting.

## Security and privacy

- **No third-party requests at all.** No CDN, no web fonts, no analytics, no cookies, no trackers. Icons are inline SVG and fonts are the device's own.
- A strict **Content Security Policy** (`default-src 'none'`, scripts and styles only from this site, no inline scripts).
- All outside links use `rel="noopener noreferrer"`.
- Images are optimized (the portrait is only 28 KB).

## Keeping it up to date

- **Counts and years update themselves.** The highlights count the projects, testimonials and client roles on the page, and the years come from the March 2019 start date. The footer shows the copyright range from 2025 to the current year.
- **Still done by hand:** the "over 7 years" wording in the meta descriptions, the structured data description in `index.html` and the PDFs, and the date in `sitemap.xml`.

## Project structure

```
resume/
├── index.html           the whole page
├── 404.html             friendly "page not found"
├── cv.pdf               the downloadable CV
├── resume.pdf           the downloadable resume
├── CHANGELOG.md         what changed, by version
├── favicon.ico          tab icon for browsers that ask for it at the site root
├── CNAME                custom domain
├── LICENSE              MIT, for the code (see License below)
├── .github/FUNDING.yml  sponsor links
├── robots.txt, sitemap.xml
└── assets/
    ├── css/style.css    all styling, palette at the top
    ├── js/
    │   ├── theme.js         sets the theme before the page paints
    │   ├── main.js          starts everything
    │   ├── sections.js      sections that slide open and shut, smooth glide to a section, printing
    │   ├── carousel.js      the testimonials carousel (looping, swipeable)
    │   ├── effects.js       count-up numbers, years, reveal on scroll, active menu link
    │   └── theme-toggle.js  the light/dark button
    ├── img/             portrait, logos, client photos, project covers, social cover
    └── icons/           favicon and app icons
```

## License

The code is released under the [MIT License](LICENSE). The content is not covered by it and is not licensed for reuse: the portrait, resume and CV text, testimonials and client photos, and company and client logos belong to their owners.
