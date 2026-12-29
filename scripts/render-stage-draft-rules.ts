// Source template remains deny-all. Never commit the owner-bound result.
import {readFileSync,realpathSync,writeFileSync} from 'node:fs'
import {dirname,resolve,relative,basename,isAbsolute} from 'node:path'
import {fileURLToPath} from 'node:url'
const marker='false /* OWNER_UID_BINDING */'
export function renderStageDraftRules(template:string,uid:string){
 if(!/^[A-Za-z0-9_-]{1,128}$/.test(uid)||template.split(marker).length!==2)throw Error('Exact valid owner binding and unbound template required.')
 return template.replace(marker,'request.auth.uid == '+JSON.stringify(uid))
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
 if(process.env.OURSTUDIO_RULES_TARGET!=='ourstudio-dojo-staging'||process.argv.length!==3||!isAbsolute(process.argv[2]))throw Error('Explicit staging target and private absolute output path required.')
 const destination=resolve(realpathSync(dirname(process.argv[2])),basename(process.argv[2]))
 const rel=relative(realpathSync(root),destination)
 if(!rel.startsWith('..'+(process.platform==='win32'?'\\':'/'))&&rel!=='..')throw Error('Owner-bound output must be outside repository.')
 const uid=readFileSync(0,'utf8').trim()
 const rules=renderStageDraftRules(readFileSync(resolve(root,'config/firestore.stage-draft.rules.template'),'utf8'),uid)
 writeFileSync(destination,rules,{flag:'wx',mode:0o600})
 console.log('Private owner-bound staging rules prepared; not deployed.')
}
