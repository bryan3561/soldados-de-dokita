import { defineConfig } from 'astro/config';

export default defineConfig({
  trailingSlash: 'always',
  build: { format: 'directory' },
  redirects: {
    '/cambios/': '/novedades/',
    '/videos/': '/novedades/#videos',
    '/consumibles/': '/preparacion/',
    '/addons/': '/preparacion/#addons',
  },
});
