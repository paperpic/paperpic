# Contributing to PaperPic

Thanks for your interest in contributing. This guide covers how to set up the project and what a pull request needs.

## Before you start

- Report bugs and request features in [issues](https://github.com/paperpic/paperpic/issues/new/choose).
- Ask questions in [Discussions](https://github.com/paperpic/paperpic/discussions).
- Report security problems privately, never in a public issue. See the [security policy](SECURITY.md).
- For larger changes, open an issue first so we can agree on the approach.
- By taking part in this project you agree to follow the [code of conduct](CODE_OF_CONDUCT.md).

## Setup

You need Node.js 26 and pnpm 12. Other Node.js versions fail at install time.

```sh
git clone https://github.com/<your-user>/paperpic.git
cd paperpic
pnpm install
```

`pnpm install` also sets up the git hooks.

## Project structure

| Path                  | Contents                                                      |
| --------------------- | ------------------------------------------------------------- |
| `packages/core`       | `@paperpic/core`: framework-agnostic viewer and editor        |
| `packages/vue`        | `@paperpic/vue`: Vue 3 wrapper around `@paperpic/core`        |
| `packages/react`      | `@paperpic/react`: React 19 wrapper around `@paperpic/core`   |
| `packages/nuxt`       | `@paperpic/nuxt`: Nuxt 4 module that sets up `@paperpic/vue`  |
| `apps/docs`           | Documentation site, built with VitePress                      |
| `playgrounds/vanilla` | Local playground to develop `@paperpic/core`, not deployed    |
| `playgrounds/vue`     | Local playground to develop `@paperpic/vue`, not deployed     |
| `playgrounds/react`   | Local playground to develop `@paperpic/react`, not deployed   |
| `playgrounds/nuxt`    | Local Nuxt app to develop `@paperpic/nuxt`, not deployed      |
| `playgrounds/shared`  | Page, controls, config and samples the playgrounds share      |
| `playgrounds/bench`   | Benchmarks of the image processing, not deployed              |
| `starters`            | Projects to try PaperPic in StackBlitz, outside the workspace |
| `docs/spec`           | Component spec, and the measurements behind its decisions     |

## Architecture

`@paperpic/core` holds the component in plain TypeScript, and each framework package is a thin wrapper around it.

- **No DOM access at import time.** Use `window` and `document` only once an instance is created, so the packages can load during server-side rendering.
- **`destroy()` releases everything.** It removes every listener, observer and worker the instance created. Creating and destroying must be repeatable, because a framework can mount a component twice.
- **Events report user actions and their results only.** A result can come later, such as the document that Straighten finds. `setOptions()` does not emit `change`, so two-way bindings such as `v-model` do not loop.
- **Wrappers hold no business logic.** A wrapper creates the instance on mount, forwards prop changes, translates events and destroys the instance on unmount. Anything else belongs in `@paperpic/core`.
- **Image processing stays pure.** Code in `packages/core/src/processing` works on pixel arrays, so it can be tested without a browser.
- **The public API documents itself.** Every public export has JSDoc, and error messages say how to fix the problem, because the published types are what developers and their AI tools read first.
- **Each layer has its folder.** The [component spec](../docs/spec/paperpic-component.md#architecture) lists the layers of `packages/core/src` and what each one may import.
- **One name per idea.** Code names the tools by their ids, such as `finish` and `perspective`, and their labels, such as Clean up and Straighten, appear only in texts. A part that exists in two layers keeps its name in both, such as `tools/crop.ts`, which chooses the rectangle, and `processing/crop.ts`, which cuts the pixels.
- **Comments say what the code cannot.** Write one for a reason, a limit of a browser or a step that is hard to follow, and leave out the ones that repeat the code or the JSDoc beside them.
- **Tests sit next to the source.** Each module with logic has its test beside it with the same name, such as `processing/crop.test.ts` for `processing/crop.ts`. Only modules of types, data or exports, such as `types.ts`, `labels.ts` and `index.ts`, have none. The test of a tool, such as `tools/finish.test.ts`, covers it from the operation to the preview. The integration tests follow a feature of the whole component through every layer, from the buttons to the pipeline, so they belong to no single module. They live in `src/test/integration/`, with one file per topic or tool, such as `history.test.ts` and `crop.test.ts`. Helpers that several tests share, such as `openViewer()`, `stubCanvas()` and `toolHost()`, live in `src/test/`, which only tests import and the coverage leaves out.

## Scripts

| Command               | What it does                                                                  |
| --------------------- | ----------------------------------------------------------------------------- |
| `pnpm dev`            | Starts the vanilla playground, with hot reload of the packages' source        |
| `pnpm dev:vue`        | Starts the Vue playground, with hot reload of the packages' source            |
| `pnpm dev:react`      | Starts the React playground, with hot reload of the packages' source          |
| `pnpm dev:nuxt`       | Builds the packages and starts the Nuxt playground against their `dist`       |
| `pnpm dev:dist`       | Builds the packages and starts the vanilla playground against their `dist`    |
| `pnpm dev:vue:dist`   | Builds the packages and starts the Vue playground against their `dist`        |
| `pnpm dev:react:dist` | Builds the packages and starts the React playground against their `dist`      |
| `pnpm dev:docs`       | Starts the docs site                                                          |
| `pnpm dev:bench`      | Starts the benchmarks of the image processing                                 |
| `pnpm dev:bench:host` | Starts the same page for other devices on your network, to measure on a phone |
| `pnpm test`           | Runs all tests (`pnpm test:watch` for watch mode)                             |
| `pnpm test:coverage`  | Runs all tests with a coverage report in `coverage/`                          |
| `pnpm test:e2e`       | Builds the packages and runs the smoke tests in Chromium, Firefox and WebKit  |
| `pnpm typecheck`      | Type-checks every package                                                     |
| `pnpm lint`           | Runs ESLint and Stylelint                                                     |
| `pnpm lint:fix`       | Fixes lint and formatting problems                                            |
| `pnpm build`          | Builds every package and checks each published one with publint and attw      |

CI runs lint, typecheck, test, build and the smoke tests on every pull request.

The smoke tests (`playgrounds/vanilla/e2e`) load the vanilla playground in real browsers, against the built packages, from the development server and from a production build. They cover what the unit tests cannot see in happy-dom: the canvas, the gestures and the bundled worker. Those of `playgrounds/nuxt/e2e` do the same in a Nuxt app, which loads the packages through `@paperpic/nuxt` and renders the page on the server. Install the browsers once with `pnpm --filter playground-vanilla exec playwright install chromium firefox webkit`.

`pnpm dev:bench:host` exposes the development server, and files of the repository, to your whole network. Use it only on a network you trust, and stop it when you finish. Photos you choose in the benchmarks stay in the browser, so never add real documents to the repository.

## Making changes

1. Create a branch from `development`.
   If you push to this repository instead of a fork, the branch name must start with a type, such as `feat/zoom-controls` or `fix/rotation-angle`.
2. Commit using [Conventional Commits](https://www.conventionalcommits.org/), for example `feat(vue): add zoom controls`.
   - Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.
   - Optional scopes: `core`, `vue`, `react`, `nuxt`, `docs`, `playground`.
   - A git hook checks each commit message, and another one fixes lint problems in staged files.
3. If your change affects `@paperpic/core`, `@paperpic/vue`, `@paperpic/react` or `@paperpic/nuxt`, add a changeset:

   ```sh
   pnpm changeset
   ```

   Pick the bump type and write a short summary for the changelog. Changes to docs, tests or tooling do not need one.

4. Open a pull request against `development`.

## Styles

The CSS that the packages ship lives in `packages/core/src/styles` and follows these rules:

- Plain CSS, without preprocessors or CSS Modules, because some class names are public and must stay stable.
- `index.css` only imports the other files: the tokens, and one file per part of the interface. Each part takes the name of its module or folder, such as `toolbar.css` for `ui/toolbar.ts` and `panels.css` for `ui/panels/`. Its media queries go at the end. The one for the hover of a button is an exception, because the pressed and disabled states after it must override it.
- Every rule goes inside `@layer paperpic`, so a consumer's CSS wins without specificity fights.
- Customization goes through `--paperpic-*` custom properties, declared in `tokens.css`. Renaming or removing one is a breaking change.
- Color tokens take their light and dark values from `light-dark()`, so they follow the `color-scheme` of the page. The ones that the canvas paints over the image have one value, because they sit on the photo. `render/colors.ts` reads them, and repeats their values for a page without the stylesheet.
- A token that derives from another goes as a fallback where it is used, such as `var(--paperpic-color-border, var(--paperpic-color-text))`. Declared on `:root` with `var()`, it would resolve there and miss an override on an ancestor.
- The classes in the [CSS reference](../apps/docs/src/en/reference/css-tokens.md) are public, and so are the values of `data-paperpic-control`, which are keys of the labels, and the state attributes of the root, such as `data-paperpic-status`. Renaming or removing one is a breaking change. The other classes can change.
- Classes are `paperpic` or start with `paperpic-`. Stylelint enforces this and the custom property names in `packages/core` and `packages/vue`.
- Features must work in [Baseline Widely Available](https://web.dev/baseline) browsers. Each `tsdown.config.ts` lists their versions as its `target`, because tsdown's own `baseline-widely-available` is older and lacks `light-dark()`.

`pnpm dev`, `pnpm dev:vue` and `pnpm dev:react` inject the styles directly. Use `pnpm dev:dist`, `pnpm dev:vue:dist` or `pnpm dev:react:dist` to check the `style.css` that consumers import.

## Translating the docs

The docs site is available in 10 languages, and the [docs spec](../docs/spec/docs-site.md) describes its pages and style. English, in `apps/docs/src/en`, is the source of truth. Each other language has:

- a folder with the same file names, such as `apps/docs/src/es`;
- a file with its interface texts and sidebar titles, such as `apps/docs/.vitepress/config/locales/es.json`;
- a glossary, such as `apps/docs/glossary/es.md`.

Every page exists in every language. A pull request that adds a page, or changes what one says, updates every language, and `pnpm test` fails when a language misses a page. Machine translation followed by a quick review is fine.

To add a page to a sidebar, list it in `apps/docs/.vitepress/config/sidebar.ts` and give it a title in the `pages` of each language file.

When you translate:

- Use the words of the glossary, and name each control exactly as the component labels it in that language, in `apps/docs/.vitepress/theme/components/paperpic-labels.ts`.
- Keep code in English: option, method, event and prop names, CSS classes and custom properties, and package and file names.
- When another page links to a heading, give the heading a fixed id, such as `## Saving the result {#saving}`, so the link works in every language.

## Pull requests

- The title must follow Conventional Commits, and its subject must not start with an uppercase letter. A check validates it, and a workflow adds the type's [gitmoji](https://gitmoji.dev) after the colon, so you never type it.
- Pull requests are squash merged, so the title becomes the commit message in `development`.
- All checks must pass and all review threads must be resolved before merging.
