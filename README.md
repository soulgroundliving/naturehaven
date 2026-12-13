# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

## Nature Haven search and measurement

The deployed public pages, sitemap, robots.txt, and llms.txt provide crawlable project facts. Run npm run build and npm run test:seo before release. IndexNow is opt-in after production deploy: npm run seo:indexnow -- / /residence. Pass only changed sitemap routes; the command verifies the live public ownership key before submitting.

Vercel Analytics and Speed Insights run after analytics consent. Vercel custom events (line_contact_click) are optional: set VITE_VERCEL_CUSTOM_EVENTS=true only when the current plan includes them and their use has been approved.

To use Google Analytics 4, configure an existing GA4 web data stream and set VITE_GA_MEASUREMENT_ID to its G- measurement ID in the deployment environment. Disable enhanced measurement (especially outbound clicks and form interactions) and Google Signals/advertising features in that stream before enabling the integration. The site loads the tag only after the refreshed analytics consent; it sends explicit page views and LINE contact-click intent without the deep-link message. Test with GA4 DebugView and verify consent refusal and withdrawal before activating in production. Google Tag Manager is unnecessary for this direct integration.

Google Search Console, Bing Webmaster Tools, OpenSEO, and directory listings are managed in their own account dashboards. Submit sitemap.xml and verify the production host from the authorized account. Do not publish an office listing until the business qualifies.
