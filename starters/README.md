# PaperPic starters

Small Vite and Nuxt projects that show a sample receipt in PaperPic, let the user pick a photo of their own, and show the type and size of the edited image when the user applies the edit. Each one installs the latest PaperPic from npm.

| Starter                  | Package           | Open in StackBlitz                                                                                            |
| ------------------------ | ----------------- | ------------------------------------------------------------------------------------------------------------- |
| [JavaScript](javascript) | `@paperpic/core`  | [Open](https://stackblitz.com/github/paperpic/paperpic/tree/development/starters/javascript?file=src/main.ts) |
| [Vue](vue)               | `@paperpic/vue`   | [Open](https://stackblitz.com/github/paperpic/paperpic/tree/development/starters/vue?file=src/App.vue)        |
| [React](react)           | `@paperpic/react` | [Open](https://stackblitz.com/github/paperpic/paperpic/tree/development/starters/react?file=src/App.tsx)      |
| [Nuxt](nuxt)             | `@paperpic/nuxt`  | [Open](https://stackblitz.com/github/paperpic/paperpic/tree/development/starters/nuxt?file=app/app.vue)       |

## Start a project from one

Copy a starter into a new folder, then install and run it:

```sh
npx degit paperpic/paperpic/starters/vue my-app
cd my-app
npm install
npm run dev
```

Replace `vue` with `javascript`, `react` or `nuxt` for the other starters.

## For contributors

The starters are not part of the pnpm workspace, so they install `@paperpic/*` from npm as a user would, and StackBlitz can open each folder on its own. `pnpm lint` checks their code. When a release changes the API that a starter uses, update the starter in the same pull request.
