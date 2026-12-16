# Changelog

## [2.0.2] - 2026-12-16

### Added
- `favicon.ico` at the site root for browsers that ask for it.
- License section in the README: code is MIT, content is not licensed for reuse.

### Changed
- TESDA courses in Education are now a bulleted list.
- Experience on phones: the company history (Contact Solutions, OfficePartners360, iQor) shows one company per line, logo beside the name, with down arrows between them.
- Company history arrows on desktop now use the accent red, matching the phone layout.
- Wording: "ad hoc" without the hyphen, "Antivirus / Virus Removal", and "Philippine Standard Time (PST, UTC+8)" in Services.
- Changelog and README wording: "count up on their own" and "testimonials carousel".
- 404 page keeps only the basics: the homepage description and share tags were removed.
- Structured data `sameAs` lists profiles only: GitHub Sponsors, Buy Me a Coffee and PayPal links removed (they stay in `FUNDING.yml`).
- README lists everything still updated by hand, and the structure tree is complete.

### Removed
- Unused `favicon-32.png` and `icon.svg`.
- Unused `.sub` and `.prose--spaced` styles left from the old Capabilities section.

### Fixed
- Highlights now count up on desktop. The count used to start while the row was still fading in and finished before it was visible. Each number now counts up smoothly from 0, slowing as it lands, with the boxes starting one after another and a small pop when each one arrives.

## [2.0.1] - 2026-12-14

### Added
- HubSpot in Skills (CRM), on the site, `cv.pdf` and `resume.pdf`.
- GitHub Sponsor in the `sameAs` structured data.

### Changed
- Rebuilt `cv.pdf` and `resume.pdf` with the updated CRM list.

## [2.0.0] - 2026-12-13

### Added
- Download CV button next to Download Resume, and `cv.pdf`.
- Timeline under the iQor entry showing Contact Solutions, OfficePartners360 and iQor with their logos.
- Client names and logos on each Experience role (Magellan Jets, Fly Louie, Ultimate Medical Academy).
- Company logos beside each testimonial.
- Mobile number icon in the footer.
- Services hub button linking to JAHub, with an availability note.
- Highlights that count up on their own: years since March 2019, US clients, projects and testimonials.
- Copyright range from the year the site went public to the current year.
- `ProfilePage` structured data with `sameAs` profiles, and `profile` Open Graph name fields.
- New site icon (48px, 192px and 180px) made from the JAHub favicon.
- New covers for the Left or Right?, JAHub and Personal Website project cards.

### Changed
- Header uses the CV name, title and location, with a new tagline. Get in touch sits below the download buttons, and both download buttons are the same size.
- Menu and sections follow the CV: Summary, Experience, Projects, Skills, Education, Testimonials, Services.
- Summary, Experience, Projects, Skills and Education use the CV wording. Languages moved into Skills and certifications into Education.
- Project cards follow the CV order, with descriptions of similar length, tags on the left and Source on the right.
- Location is aligned under the dates in Experience and Education.
- Testimonials are ordered by latest company, then highest rank. The carousel id is now `testimonial-carousel`.
- Services rewritten as a weekend side service for Cebu City and nearby, with remote support available anywhere.
- Meta descriptions, JSON-LD employer, share image and sitemap date updated.

### Removed
- Old section anchors `#profile`, `#expertise`, `#endorsements` and `#capabilities`.
- Skills, claims and wording that are not on the CV, including real estate.
- Old site icon (`icon.svg`) and 32px favicon.

### Fixed
- The menu no longer pushes the page sideways on tablet-width screens.

## [1.0.0] - 2026-12-06

### Added
- Initial portfolio with light and dark themes, project cards, testimonials carousel, capabilities, experience, education and resume download.

[2.0.2]: https://github.com/juliusalfeche/resume/compare/v2.0.1...v2.0.2
[2.0.1]: https://github.com/juliusalfeche/resume/compare/v2.0.0...v2.0.1
[2.0.0]: https://github.com/juliusalfeche/resume/compare/v1.0.0...v2.0.0
[1.0.0]: https://github.com/juliusalfeche/resume/releases/tag/v1.0.0
