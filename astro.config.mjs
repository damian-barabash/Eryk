import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://eryk.barabashflow.pl',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  integrations: [
    react(),
    sitemap({ i18n: { defaultLocale: 'pl', locales: { pl: 'pl-PL', en: 'en' } } }),
  ],
  prefetch: false,
});
