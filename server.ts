import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import { createServer as createHttpServer } from 'node:http';
import path from 'path';
import { fileURLToPath } from 'url';
import { aiRouter } from './src/server/aiRoutes.ts';
import { createPrivateDojoStagingRouter } from './src/server/privateDojoStaging.ts';
import { createGithubRepositoryRouter } from './src/server/githubRepositoryRoutes.ts';
import {createDomainRegistrarRouter} from './src/server/domainRegistrarRoutes.ts';
import {configuredDomainRegistrar} from './src/server/configuredDomainRegistrar.ts';
import { createReleaseRouter } from './src/server/releaseRoutes.ts';
import {createAccountSecurityRouter} from './src/server/accountSecurityRoutes.ts';
import { createAdminRouter } from './src/server/adminRoutes.ts';
import { createAxiomFoundationRouter } from './src/server/axiomFoundationRoutes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  const localCompanion=process.argv.includes('--owner-local-companion');
  const bindHost=localCompanion?'127.0.0.1':'0.0.0.0';
  if(localCompanion){
    const marker=path.join(__dirname,'dist-local','owner-local-build.json');
    if(!isProd||!fs.existsSync(marker)||fs.readFileSync(marker,'utf8')!==JSON.stringify({schema:'owner-local-build-v1',firebase:false}))throw Error('Build the isolated owner-local bundle first: npm run build -- --mode owner-local');
    app.use((_req,res,next)=>{res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; frame-src 'self' blob: data:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");next()});
    const {createOwnerLocalMotion}=await import('./src/server/ownerLocalMotion.ts');app.use('/api/owner-local-dojo',createOwnerLocalMotion());}
  // Dojo's current status-only boundary declines generation before parsing private bodies.
  app.use('/api/ai', aiRouter);
  if(!localCompanion){
  app.use('/api/axiom', createAxiomFoundationRouter()); // additive read-only pins, frontier planner & descriptor
  app.use('/api/private-dojo', createPrivateDojoStagingRouter().router); // no canonical staging authority installed
  app.use('/api/release', createReleaseRouter());
  app.use('/api/account-security',createAccountSecurityRouter());
  app.use('/api/admin', createAdminRouter()); // deny-only until dedicated verified authority is installed
  app.use('/api/github-connection', createGithubRepositoryRouter());
  app.use('/api/domains',createDomainRegistrarRouter(configuredDomainRegistrar(process.env))); // explicit read-only provider; customer checkout external
  }
  app.use('/api', express.json({ limit: '15mb' }));
  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    // Vite 8 keeps its development transport even when HMR is disabled.
    // Share the HTTP listener so managed preview proxies need only one port;
    // the injected client selects the current page's host, scheme and port.
    const httpServer = createHttpServer(app);
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: { server: httpServer } },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    httpServer.listen(PORT, bindHost, () => {
      console.log(`OurStudio Builder listening on http://0.0.0.0:${PORT}`);
    });
    return;
  } else {
    const distPath = path.resolve(__dirname, localCompanion?'dist-local':'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, bindHost, () => {
    console.log(`OurStudio Builder listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
