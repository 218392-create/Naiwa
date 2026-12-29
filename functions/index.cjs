const {initializeApp}=require('firebase-admin/app')
const {getFirestore}=require('firebase-admin/firestore')
const {onCall,HttpsError}=require('firebase-functions/v2/https')
const {manage}=require('./access.cjs')
const {getAuth}=require('firebase-admin/auth')
initializeApp()
const db=getFirestore()
const {createHash}=require('node:crypto')
exports.study=onCall({region:'asia-southeast1',minInstances:0,maxInstances:2,memory:'256MiB',timeoutSeconds:20},async request=>{
  if(!request.auth)throw new HttpsError('unauthenticated','Sign in to save your work.')
  const task=request.data
  if(!task||typeof task!=='object'||('uid' in task))throw new HttpsError('invalid-argument','Invalid request')
  const {change}=await import('./logic.mjs')
  const ref=db.collection('users').doc(request.auth.uid)
  const round=task.op==='round'
  if(round&&!/^[a-f0-9-]{36}$/.test(String(task.roundId)))throw new HttpsError('invalid-argument','Invalid round')
  return db.runTransaction(async tx=>{
    const enrolled=await require('./recovery.cjs').checkSession(tx,db,request.auth)
    if(task.op==='enrollment')return {enrolled}
    const window=await tx.get(db.doc('settings/demo'))
    if(!window.exists || !Number.isFinite(window.get('end')) || Date.now()>=window.get('end'))throw new HttpsError('failed-precondition','This demo has ended.')
    if(task.op==='admin')return manage(db,tx,request.auth,task,getAuth())
    if(task.op==='standings'){
      const {calendar,cupScore,standings}=await import('./events.mjs')
      const {week}=calendar()
      const joined=db.collection('users').where('arena.entry.week','==',week)
        .select('arena.entry.scores','arena.wearing')
      const {docs}=await tx.get(joined)
      const players=docs.map(doc=>({
        id:doc.id,score:cupScore(doc.get('arena.entry')),prize:doc.get('arena.wearing'),
        label:createHash('sha256').update(week+':'+doc.id).digest('hex').slice(0,6).toUpperCase()
      }))
      return standings(players,request.auth.uid)
    }
    const receipt=round?ref.collection('rounds').doc(task.roundId):null
    if(receipt){
      const saved=await tx.get(receipt)
      if(saved.exists){
        const prior=saved.data()
        if((prior.lang??'zh')!==(task.lang??'zh')||prior.mode!==task.mode)
          throw new HttpsError('invalid-argument','Round mismatch.')
        return prior
      }
    }
    const previous=(await tx.get(ref)).data()
    let state
    try{state=change(previous,task)}catch{throw new HttpsError('invalid-argument','Check your answers or refresh your review list.')}
    tx.set(ref,state)
    if(!receipt)return {saved:true}
    const result=task.lang&&task.lang!=='zh'?state.tracks[task.lang].history[0]:state.history[0]
    tx.create(receipt,result)
    return result
  })
})
exports.tutor=require('./tutor.cjs').tutor

exports.recovery=require('./recovery.cjs').recovery
