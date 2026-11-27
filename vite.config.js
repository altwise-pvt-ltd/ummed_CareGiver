import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig(({ mode }) => {
  // API_PROXY_TARGET has no VITE_ prefix, so it is only used here and never bundled.
  const env = loadEnv(mode, process.cwd(), '');
  const apiTarget = env.API_PROXY_TARGET || 'https://localhost:7163';

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    // In dev, /api calls go through Vite to the backend. The browser sees one origin,
    // so the SameSite=Strict refresh cookie works and no CORS setup is needed.
    server: {
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
          secure: false, // accept the local ASP.NET dev certificate
          cookieDomainRewrite: '',
        },
      },
    },
  };
});
