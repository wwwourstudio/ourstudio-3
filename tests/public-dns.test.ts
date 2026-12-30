import assert from 'node:assert/strict'
import {lookupPublicDns,validPublicHostname} from '../src/publicDns.ts'
const response=(body:unknown)=>new Response(JSON.stringify(body),{headers:{'content-type':'application/json'}})
const fixture={Status:0,TC:false,Question:[{name:'example.com.',type:16}],Answer:[{name:'example.com.',type:16,data:'"one" "two"'},{name:'other.com.',type:16,data:'"unsafe"'}]}
let calls=0
const fake=async(url:URL,opts:RequestInit)=>{calls++;assert.equal(url.origin,'https://dns.google');assert.equal(url.searchParams.get('name'),'example.com');assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error');return response(fixture)}
assert.deepEqual(await lookupPublicDns('example.com','TXT',fake as typeof fetch),['onetwo'])
for(const h of ['http://example.com','127.0.0.1','localhost','a.internal','foo.test','x/y.com','a..com','a.com.']){assert(!validPublicHostname(h));await assert.rejects(lookupPublicDns(h,'TXT',fake as typeof fetch))}
assert.equal(calls,1)
for(const bad of [{...fixture,TC:true},{...fixture,Status:3},{...fixture,Question:[{name:'other.com.',type:16}]},{...fixture,Answer:[{name:'example.com.',type:16,data:42}]}])assert.deepEqual(await lookupPublicDns('example.com','TXT',async()=>response(bad)),[])
assert(validPublicHostname('_acme-challenge.example.com',true));console.log('PASS 14 DoH validation/mismatch controls')
