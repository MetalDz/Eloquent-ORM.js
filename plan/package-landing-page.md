# Package Landing Page

## Goal

Create a lightweight, package-specific GitHub Pages landing page that introduces Eloquent ORM JS and directs visitors to the existing Mintlify documentation without copying it.

## Scope

- Add a responsive static page under `site/`, inspired by the supplied featured-project design.
- Include package metadata badges, an install command with copy interaction, links to npm/docs/GitHub, and an interactive code showcase for transactions, models, migrations, and service/controller patterns.
- Add a GitHub Actions workflow to deploy `site/` to GitHub Pages from `ai_master`.
- Link to the landing page from the repository README.
- Keep the existing Mintlify documentation URL and package homepage unchanged.

## Acceptance criteria

- The page is package-specific, mobile responsive, keyboard accessible, and uses no runtime dependencies.
- All documentation links lead to the canonical Mintlify site; the landing page does not duplicate guides.
- The install command can be copied with clear success/failure feedback.
- Code examples type smoothly, pause between cycles, can be selected or paused manually, and honor reduced-motion preferences.
- Showcase PostgreSQL row locking, the supplied User/Post/Comment models, PostgreSQL migrations, service/controller separation, and a MongoDB transaction.
- GitHub Actions uploads only the static `site/` directory.
- A focused Node test checks page structure, local assets, package links, and deployment workflow.

## Validation plan

- Run `node --test spec/package-landing-page.test.js`.
- Preview desktop and mobile layouts, verify the code showcase controls and cycle, and test the install-command copy interaction.
- Parse the Pages workflow YAML and run `git diff --check`.

## Completion

- Added the static package landing page, copy-to-clipboard interaction, package-specific links, and GitHub Pages deployment workflow.
- Added a looping, typewriter-style code panel with PostgreSQL transactions, the supplied application models and migrations, service/controller examples, and MongoDB transactions.
- Linked the page from the README and official Mintlify index without changing the package homepage or duplicating the guides.
- Documented the static site's security scope and Pages deployment behavior in `SECURITY.md`.
- The pivot migration excerpt is shown once; the supplied migration itself contains duplicate create/drop calls and was left unchanged.
- `node --test spec/package-landing-page.test.js`: passed (4 tests).
- Pages workflow YAML parsed successfully.
- `npm run docs:validate`: passed.
- `npm run docs:lint`: could not run because the local Mintlify CLI binary is missing from `node_modules`.
- Browser preview: verified automatic example cycling, tab and keyboard selection, manual playback, reduced-motion fallback, and no horizontal overflow at desktop and 390px mobile widths.
- Browser preview: verified successful install-command copy.
- `git diff --check`: passed.
