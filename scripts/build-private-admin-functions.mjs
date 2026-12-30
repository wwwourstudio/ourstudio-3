import {build} from 'esbuild'
import {copyFile,mkdir} from 'node:fs/promises'
await mkdir('functions',{recursive:true})
await build({entryPoints:['functions/entry.ts'],outfile:'functions/index.mjs',bundle:true,platform:'node',format:'esm',target:'node22',packages:'external',legalComments:'none',sourcemap:false})
await copyFile('src/server/neoSourceLeaf.worker.mjs','functions/neoSourceLeaf.worker.mjs')
