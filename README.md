# Combined Astro Study Website (`topic-01` + `topic-02`)

A unified static Astro website combining:

- **Root (`/`)**: Bilingual overview page summarizing both topics with live quiz/question counts and quick links.
- **Topic 01 (`/topic-01/`)**: Originally `yoyo-study-games-main` — high school English vocabulary fill-in-the-blank quizzes (`/topic-01/quizzes/[slug]/`).
- **Topic 02 (`/topic-02/`)**: Originally `poc-multi-choice-quizzes-astro-main` — interactive multiple-choice reading comprehension quizzes (`/topic-02/quizzes/[slug]/`), restyled to match `yoyo-study-games-main`'s visual design.

## Folder Structure

```text
combined-astro-site/
├── astro.config.mjs
├── package.json
├── tsconfig.json
├── public/
│   ├── .nojekyll
│   └── favicon.svg
├── scripts/
│   └── validate-quizzes.mjs
└── src/
    ├── content.config.ts
    ├── styles/
    │   └── global.css
    ├── layouts/
    │   ├── HubLayout.astro
    │   └── QuizLayout.astro
    ├── components/
    │   └── topic-02/
    │       ├── PassagePanel.astro
    │       └── QuizApp.astro
    ├── scripts/
    │   └── topic-02/
    │       └── quiz-engine.ts
    ├── data/
    │   ├── topic-01/
    │   │   └── quiz-01.json .. quiz-06.json
    │   └── topic-02/
    │       └── quizzes/
    │           └── quiz-01.json .. quiz-02.json
    └── pages/
        ├── index.astro
        ├── topic-01/
        │   ├── index.astro
        │   └── quizzes/
        │       └── [slug].astro
        └── topic-02/
            ├── index.astro
            └── quizzes/
                └── [slug].astro
```

## Commands

Requires Node.js >= 22.23.4.

```bash
npm install
npm run dev           # Start local dev server
npm run validate:data # Validate all topic-01 and topic-02 JSON files
npm run check         # Validate data + run astro check
npm run build         # Build static site into dist/
npm run preview       # Preview the built static site
```

To deploy under a subpath (such as GitHub Pages), set `BASE_PATH` (and optionally `SITE_URL`):

```bash
BASE_PATH=/your-repo-name npm run build
```
