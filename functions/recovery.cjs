const {onCall,HttpsError}=require('firebase-functions/v2/https')
const {getAuth}=require('firebase-admin/auth')
const {getFirestore}=require('firebase-admin/firestore')
const {randomBytes,createHash,scrypt,timingSafeEqual}=require('node:crypto')
const derive=require('node:util').promisify(scrypt)
const hash=text=>createHash('sha256').update(text).digest('hex')
const denied=()=>new HttpsError('permission-denied','Recovery unavailable.')
const invalid=()=>new HttpsError('invalid-argument','Check the form.')
const interval=900000
function normalize(values){
  if(!Array.isArray(values)||values.length!==3||values.some(v=>typeof v!=='string'||v.length>100))throw invalid()
  const answers=values.map(v=>v.normalize('NFKC').trim().replace(/\s+/gu,' ').toLowerCase())
  if(answers.includes('')||new Set(answers).size===1)throw invalid()
  return answers
}
async function record(answers,ids){
  const salt=randomBytes(16).toString('hex')
  const proof=await derive(JSON.stringify(answers),salt,32)
  return {ids,salt,proof:proof.toString('hex'),version:2,failures:0,until:0}
}
async function limit(db,ip){
  const ref=db.doc('recoveryLimits/'+hash(ip))
  await db.runTransaction(async tx=>{
    const old=(await tx.get(ref)).data(),now=Date.now()
    const count=old?.end>now?old.count:0
    if(count>=60)throw new HttpsError('resource-exhausted','Try later.')
    tx.set(ref,{count:count+1,end:count?old.end:now+interval})
  })
}
exports.recovery=onCall({region:'asia-southeast1',maxInstances:2,concurrency:4,memory:'256MiB',timeoutSeconds:30},async req=>{
  const {action,email,password,ids,answers}=req.data||{}
  if(!['register','challenge','answers','enroll'].includes(action)||typeof email!=='string'||email.length>254||!/^\S+@[^@\s]+$/.test(email))throw invalid()
  if(action==='register'&&(typeof password!=='string'||password.length<6||password.length>128))throw invalid()
  const db=getFirestore(),auth=getAuth()
  if(!((await db.doc('settings/demo').get()).get('end')>Date.now()))throw denied()
  await limit(db,req.rawRequest.ip||'unknown')
  if(action==='register'||action==='enroll'){
    if(!Array.isArray(ids)||ids.length!==3||new Set(ids).size!==3||ids.some(i=>!Number.isInteger(i)||i<0||i>=10))throw invalid()
    const data=await record(normalize(answers),ids)
    if(action==='enroll'){
      if(!req.auth?.token.email_verified||req.auth.token.email!==email)throw denied()
      const ref=db.collection('recovery').doc(req.auth.uid)
      await db.runTransaction(async tx=>{
        const existing=await tx.get(ref)
        if(!existing.exists||existing.get('version')===2)throw denied()
        tx.set(ref,data)
      })
      return {ok:true}
    }
    let uid
    try{
      uid=(await auth.createUser({email,password,disabled:true})).uid
      await db.doc('recovery/'+uid).create(data)
      await auth.updateUser(uid,{disabled:false})
      return {ok:true}
    }catch(e){
      if(uid){
        await auth.deleteUser(uid)
        await db.doc('recovery/'+uid).delete()
      }
      if(e.code==='auth/email-already-exists')throw new HttpsError('already-exists','Account exists.')
      if(e.code==='auth/invalid-email')throw invalid()
      throw new HttpsError('unavailable','Registration failed.')
    }
  }
  const user=await auth.getUserByEmail(email).catch(e=>{
    if(e.code==='auth/user-not-found'||e.code==='auth/invalid-email')return null
    throw e
  })
  const ref=user&&!user.disabled?db.collection('recovery').doc(user.uid):null
  const old=ref?(await ref.get()).data():null
  if(action==='challenge'){
    // Previously enrolled accounts use Firebase email until they replace their old answers.
    if(old&&old.version!==2)return {legacy:true}
    if(old)return {ids:old.ids}
    const seed=hash(email.toLowerCase())
    const pool=Array.from({length:10},(_,i)=>i)
    return {ids:[0,1,2].map(i=>pool.splice(parseInt(seed.slice(i*2,i*2+2),16)%pool.length,1)[0])}
  }
  const normalized=normalize(answers)
  const proof=await derive(JSON.stringify(normalized),old?.salt||hash(email),32)
  if(!old||old.version!==2||old.until>Date.now())throw denied()
  const valid=timingSafeEqual(proof,Buffer.from(old.proof,'hex'))
  await db.runTransaction(async tx=>{
    const state=(await tx.get(ref)).data()
    if(!state||state.salt!==old.salt||state.until>Date.now())throw denied()
    const n=valid?0:state.failures+1
    tx.update(ref,n>=5?{failures:0,until:Date.now()+interval}:{failures:n})
  })
  if(!valid)throw denied()
  // The client requests the Firebase email. Answers never authorize a password change.
  return {ok:true}
})
exports.checkSession=async(tx,db,auth)=>{
  if(auth.token.email_verified!==true)throw denied()
  const info=await tx.get(db.doc('recovery/'+auth.uid))
  if(!info.exists||info.get('pending')||auth.token.auth_time<(info.get('after')||0))
    throw new HttpsError('permission-denied','Sign in again.')
  return info.get('version')===2
}
