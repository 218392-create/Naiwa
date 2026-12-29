// Local fixtures only. Run after npm run seed on a fresh demo emulator.
const assert=require('node:assert/strict')
const {createRequire}=require('node:module')
const backend=createRequire(require.resolve('../functions/package.json'))
process.env.FIREBASE_AUTH_EMULATOR_HOST='127.0.0.1:9099'
process.env.FIRESTORE_EMULATOR_HOST='127.0.0.1:8080'
const app=backend('firebase-admin/app').initializeApp({projectId:'demo-naiwa'})
const auth=backend('firebase-admin/auth').getAuth(app)
const db=backend('firebase-admin/firestore').getFirestore(app)
const password='LocalDemo7!'
async function account(name,verified=true){
  const email=name+'@example.test'
  const {uid}=await auth.createUser({email,password,emailVerified:verified})
  await db.doc('recovery/'+uid).create({fixture:true})
  const response=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-naiwa',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})
  })
  const {idToken}=await response.json()
  assert.ok(idToken)
  const headers={Authorization:'Bearer '+idToken,'Content-Type':'application/json'}
  async function call(action,extra={},op='admin'){
    const r=await fetch('http://127.0.0.1:5001/demo-naiwa/asia-southeast1/study',{
      method:'POST',headers,body:JSON.stringify({data:{op,action,...extra}})
    })
    const body=await r.json()
    if(body.error)throw Object.assign(Error(body.error.message),{code:body.error.status})
    return body.result
  }
  return {uid,email,headers,call}
}
async function test(){
  const owner=await account('owner'),student=await account('student'),pending=await account('pending',false)
  const config=db.doc('settings/admin')
  await config.create({emails:[owner.email,pending.email]})
  const denied={code:'PERMISSION_DENIED'}
  for(const [person,access] of [[owner,'admin'],[student,'student']]){
    assert.deepEqual(await person.call('access'),{access})
    if(person!==owner)await assert.rejects(person.call('stats',{role:'admin'}),denied)
    for(const action of ['users','editor'])await assert.rejects(person.call(action),denied)
    await assert.rejects(person.call('create',{},'library'),{code:'INVALID_ARGUMENT'})
  }
  await assert.rejects(pending.call('access'),denied)
  await assert.rejects(pending.call('play',{},'favorite'),denied)
  const before=await owner.call('stats')
  assert.equal(before.accounts,3)
  assert.equal(before.games,0)
  assert.equal(before.requests,0)
  const round={lang:'zh',mode:'match',course:0,roundId:crypto.randomUUID(),
    answers:Array.from({length:10},(_,i)=>[i,i])}
  const receipt=await student.call('play',round,'round')
  assert.equal(receipt.score,10)
  assert.deepEqual(await student.call('play',round,'round'),receipt)
  const after=await owner.call('stats')
  assert.equal(after.games,1)
  assert.equal(after.active,1)
  assert.equal(after.counts.match,1)
  assert.ok(!JSON.stringify(after).includes(student.email))
  await config.update({emails:[pending.email]})
  await assert.rejects(owner.call('stats'),denied)
  await config.update({emails:[owner.email,pending.email]})
  console.log('PASS emulator roles, revocation, aggregate counts, deduplication and removed endpoints')
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>backend('firebase-admin/app').deleteApp(app))
