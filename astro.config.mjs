import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://erykploplis.com',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  integrations: [
    react(),
    sitemap({ filter: (u) => !u.includes('/admin/'), i18n: { defaultLocale: 'pl', locales: { pl: 'pl-PL', en: 'en' } } }),
  ],
  prefetch: false,
});
