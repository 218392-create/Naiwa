import assert from 'node:assert/strict'
import {role,summarize,accountCount} from '../functions/access.cjs'
import {change,fresh} from '../functions/logic.mjs'
import {nextCombo} from '../src/combo.mjs'
const test=async(name,fn)=>{await fn();console.log('PASS',name)}
await test('Verified allowlist only',()=>{
  const emails=['admin@example.com']
  assert.equal(role({email:'ADMIN@example.com',email_verified:true},emails),'admin')
  assert.equal(role({email:emails[0]},emails),'verify')
  assert.equal(role({email:'student@example.com',email_verified:true},emails),'student')
})
await test('Counts, review exclusion, active players, midnight reset and pagination',async()=>{
  const row=(mode,id,at)=>({get:key=>({mode,at})[key],ref:{parent:{parent:{id}}}})
  const now=Date.UTC(2026,11,29,16)
  const rows=[row('match','a',now),row('builder','a',now),row('review','b',now),row('fill','c',now-8*86400000)]
  const usage={get:key=>({day:Math.floor((now+28800000)/86400000)-1,count:8})[key]}
  assert.deepEqual(summarize(rows,usage,3,now),{games:3,accounts:3,requests:0,active:1,asOf:now,counts:{match:1,fill:1,builder:1,listen:0}})
  assert.equal(summarize([],usage,3,now-1).requests,8)
  assert.equal(await accountCount({listUsers:async(_,cursor)=>cursor?{users:[1]}:{users:[1,2],pageToken:'next'}}),3)
})
await test('Favorites CRUD',()=>{
  const save=(s,text)=>change(s,{op:'favorite',id:2,text})
  const created=save(fresh(),'')
  assert.equal(created.notes[2],'')
  const updated=save(created,'practice')
  assert.equal(updated.notes[2],'practice')
  assert.throws(()=>save(updated,'x'.repeat(241)))
  assert.equal(2 in save(updated,null).notes,false)
})
await test('Combo and reset',()=>{
  assert.equal([true,true,true].reduce(nextCombo,0),3)
  assert.equal(nextCombo(3,false),0)
})
await test('Server ignores submitted score',()=>{
  const answers=Array.from({length:10},(_,i)=>[i,i||1])
  assert.equal(change(fresh(),{op:'round',mode:'match',course:0,answers,score:10}).history[0].score,9)
})
