const {HttpsError}=require('firebase-functions/v2/https')
const modes=['match','listen','fill','builder']

function role(token,emails){
  if(!Array.isArray(emails)||!token.email||!emails.includes(token.email.toLowerCase()))return 'student'
  return token.email_verified===true?'admin':'verify'
}

function summarize(records,usage,accounts,now){
  const counts=Object.fromEntries(modes.map(mode=>[mode,0]))
  const active=new Set()
  let games=0
  for(const row of records){
    const mode=row.get('mode'),at=row.get('at')
    if(!modes.includes(mode))continue
    counts[mode]++
    games++
    if(at>=now-7*86400000&&at<=now)active.add(row.ref.parent.parent.id)
  }
  const day=Math.floor((now+28800000)/86400000)
  const requests=usage.get('day')===day?usage.get('count'):0
  return {accounts,games,active:active.size,requests,counts,asOf:now}
}

// Only the total leaves the server. Never return the Auth directory or game records.
async function accountCount(directory){
  let total=0,cursor
  do{
    const batch=await directory.listUsers(1000,cursor)
    total+=batch.users.length
    cursor=batch.pageToken
  }while(cursor)
  return total
}

async function manage(db,tx,auth,task,directory){
  const config=await tx.get(db.doc('settings/admin'))
  const access=role(auth.token,config.get('emails'))
  if(task.action==='access')return {access}
  if(access!=='admin'||task.action!=='stats')throw new HttpsError('permission-denied','Administrator statistics only.')
  const [rounds,usage,accounts]=await Promise.all([
    tx.get(db.collectionGroup('rounds').select('mode','at')),
    tx.get(db.doc('settings/tutorUsage')),
    accountCount(directory)
  ])
  return summarize(rounds.docs,usage,accounts,Date.now())
}
module.exports={role,manage,summarize,accountCount}
