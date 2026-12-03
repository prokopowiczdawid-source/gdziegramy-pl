import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'openfreemap-rewrite-proxy',
      configureServer(server) {
        server.middlewares.use('/openfreemap', async (req, res) => {
          try {
            const upstreamUrl = `https://tiles.openfreemap.org${req.url || ''}`;
            const upstream = await fetch(upstreamUrl);
            const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
            res.statusCode = upstream.status;
            res.setHeader('Content-Type', contentType);
            res.setHeader('Access-Control-Allow-Origin', '*');

            if (contentType.includes('application/json')) {
              const proto = (req.headers['x-forwarded-proto'] as string) || 'http';
              const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:5173';
              const originBase = `${proto}://${host}/openfreemap`;
              const text = await upstream.text();
              const rewritten = text.replaceAll('https://tiles.openfreemap.org', originBase);
              res.end(rewritten);
            } else {
              const buf = Buffer.from(await upstream.arrayBuffer());
              res.end(buf);
            }
          } catch {
            res.statusCode = 502;
            res.end('Upstream tile error');
          }
        });
      }
    }
  ],
  optimizeDeps: {
    exclude: ['maplibre-gl']
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
    proxy: {
      '/photon-api': {
        target: 'https://photon.komoot.io',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/photon-api/, '')
      }
    }
  }
});
