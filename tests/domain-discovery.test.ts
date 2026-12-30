import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseGoDaddyAvailability,discoverGoDaddyAvailability} from '../src/server/domainDiscovery.ts'
const hostname='example.com'
const fixture={domain:hostname,available:true,definitive:true,inventory:'REGISTRY',prices:[{term:'YEAR',period:1,price:{currencyCode:'USD',value:1299},renewalPrice:{currencyCode:'USD',value:2299}}]}
test('indicative availability is not a registration quote or settled receipt',()=>{
 assert.deepEqual(parseGoDaddyAvailability(hostname,fixture),{status:'available',hostname,registrationMinor:1299,renewalMinor:2299,currency:'USD'})
 assert.deepEqual(parseGoDaddyAvailability(hostname,{...fixture,prices:[{term:'YEAR',period:1,price:{currencyCode:'USD',value:1299}}]}),{status:'available',hostname,registrationMinor:1299,renewalMinor:null,currency:'USD'})
})
test('unavailable and registered are distinct; positive evidence is required',()=>{
 const payload={...fixture,available:false}
 assert.equal(parseGoDaddyAvailability(hostname,payload).status,'unavailable')
 assert.equal(parseGoDaddyAvailability(hostname,payload,true).status,'registered')
 assert.equal(parseGoDaddyAvailability(hostname,fixture,true).status,'unknown')
})
test('missing, nondefinitive, inconsistent or premium responses abstain',()=>{
 for(const response of [null,{}, {domain:hostname,available:false}, {...fixture,definitive:false}, {...fixture,domain:'example.net'}, {...fixture,inventory:'AFTERMARKET'}, {...fixture,prices:[]}, {...fixture,prices:[fixture.prices[0],fixture.prices[0]]}, {...fixture,prices:[{...fixture.prices[0],fees:[]}]}, {...fixture,prices:[{...fixture.prices[0],renewalPrice:{currencyCode:'EUR',value:10}}]}])assert.equal(parseGoDaddyAvailability(hostname,response).status,'unknown')
 assert.equal(parseGoDaddyAvailability('https://example.com',fixture).status,'unknown')
})

test('read-only adapter pins the endpoint, rejects missing credentials, redirect and non-success; no retry',async()=>{
 let calls=0
 const mock:typeof fetch=async (input,init)=>{calls++;const url=new URL(String(input));assert.equal(url.origin,'https://api.godaddy.com');assert.equal(url.pathname,'/v3/domains/check-availability');assert.equal(url.searchParams.get('domain'),hostname);assert.equal(url.searchParams.get('optimizeFor'),'ACCURACY');assert.equal(init?.method,'GET');assert.equal(init?.redirect,'error');assert.equal(new Headers(init?.headers).get('Authorization'),'Bearer synthetic-test-token');return Response.json(fixture)}
 assert.equal((await discoverGoDaddyAvailability(hostname,'',mock)).status,'unknown');assert.equal(calls,0)
 assert.equal((await discoverGoDaddyAvailability(hostname,'synthetic-test-token',mock)).status,'available');assert.equal(calls,1)
 for(const status of [401,403,429,500])assert.equal((await discoverGoDaddyAvailability(hostname,'synthetic-test-token',async()=>{calls++;return Response.json({}, {status})})).status,'unknown')
 assert.equal(calls,5)
 assert.equal((await discoverGoDaddyAvailability(hostname,'synthetic-test-token',async()=>new Response('x'.repeat(65537),{headers:{'content-type':'application/json'}}))).status,'unknown')
 assert.equal((await discoverGoDaddyAvailability(hostname,'synthetic-test-token',async()=>{throw Error('redirect refused')})).status,'unknown')
})
