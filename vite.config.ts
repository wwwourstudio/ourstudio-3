import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import { createHash } from 'node:crypto';
import { AXIOM_PLAN_BLOB, TEMPLATE_SHA } from './src/plannerContract.ts';
import path from 'path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import {stageBuildMarker,STAGE_BUILD_MARKER} from './src/server/renderStageContract';

// The upstream file also contains a Node CLI. Verify both inputs before
// adapting its pure planner for browsers, leaving the server pins untouched.
function browserPlanner(): Plugin {
  const file = path.resolve(import.meta.dirname, 'src/server/axiom/plan.mjs')
  const templates = path.join(path.dirname(file), 'saved-templates.json')
  return {
    name: 'ourstudio-browser-planner',
    enforce: 'pre',
    load(id) {
      if (id !== file + '?browser') return
      this.addWatchFile(file)
      this.addWatchFile(templates)
      const bytes = fs.readFileSync(file)
      const blob = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex')
      if (blob !== AXIOM_PLAN_BLOB || createHash('sha256').update(fs.readFileSync(templates)).digest('hex') !== TEMPLATE_SHA)
        this.error('Unexpected Axiom planner or website templates')
      return bytes.toString('utf8').split('if(process.argv[1]')[0]
        .replace('import { pathToFileURL } from "node:url";', '')
        .replace('Buffer.byteLength(json)', 'new TextEncoder().encode(json).byteLength')
    },
  }
}

export default defineConfig(({mode,command}) => {
  const env=loadEnv(mode,process.cwd(),'VITE_');
  // AI Studio review attachments are private repository review material, never static assets.
  // Fail closed even if a later sync reintroduces this reserved directory.
  if(fs.existsSync(path.resolve(import.meta.dirname,'public/assets/aistudio')))throw Error('Review attachments must stay outside public/assets/aistudio');
  // Vite exposes these exact prefixed values to the compiled browser bundle.
  // Reject stage values in a normal build before hashing an artifact.
  if(command==='build'&&mode!=='staging'&&Object.entries(env).some(([key,value])=>value&&(key==='VITE_OURSTUDIO_FIREBASE_TARGET'||key.startsWith('VITE_OURSTUDIO_STAGING_'))))throw Error('Staging configuration requires the staging build mode');
  const localOnly=mode==='owner-local';
  let resolvedOutDir=path.resolve(import.meta.dirname,localOnly?'dist-local':'dist');
  const ownerLocalPlugins:Plugin[]=localOnly?[{name:'owner-local-no-external-fonts',enforce:'pre',transform(source,id){if(id.endsWith('/src/index.css'))return source.replace(/^@import[^\n]*fonts\.googleapis\.com[^\n]*\n/m,'')},generateBundle(){this.emitFile({type:'asset',fileName:'owner-local-build.json',source:JSON.stringify({schema:'owner-local-build-v1',firebase:false})})}}]:[];
  const marker=command==='build'&&mode==='staging'?stageBuildMarker(env,mode):null;
  const stagePlugins:Plugin[]=marker?[{name:'emit-ourstudio-staging-build-marker',generateBundle(){this.emitFile({type:'asset',fileName:STAGE_BUILD_MARKER,source:JSON.stringify(marker)})}}]:[];
  return {
    plugins: [
      browserPlanner(),
      ...ownerLocalPlugins,
      react(),
      tailwindcss(),
      ...stagePlugins,
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        configResolved(config){resolvedOutDir=path.resolve(config.root,config.build.outDir)},
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = resolvedOutDir;
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    build: {outDir:localOnly?'dist-local':'dist',rolldownOptions:{output:{codeSplitting:{groups:[
      {name:'firebase-sdk',test:/node_modules[\\/](?:@firebase[\\/]|firebase[\\/])/,entriesAware:true},
      {name:'editor-data',test:/[\\/]src[\\/](?:builder-data|site-modules|dependency-map)[\\/](?!blueprint\.ts)/,entriesAware:true},
      {name:'editor-graph',test:/[\\/]src[\\/](?:matrixGraphDraft|sourceModuleGraph|sourceProjectGraph|elementGraph|generalDojoGraph|dojoComponentGraph)(?:[\\/]|\.)/,entriesAware:true},
      {name:'editor-ui',test:/[\\/]src[\\/](?:(?:components[\\/](?:siteBranding|editInspector|builder|authModal)[\\/])|(?:EditInspector|SiteBrandingCard|ThinkingTodo|WorkspaceEditor|DependencyMapView)\.)/,entriesAware:true}
    ]}}}},
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, 'src'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      hmr: false,
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
