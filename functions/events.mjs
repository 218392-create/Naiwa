export const modes=['match','listen','fill','builder']
export const dailyBonus=30, cupBonus=80
export const prizes={classic:0,scout:30,starKid:80,royal:150}
export const badges=['debut','ace','tenStreak','dailyWin','cupWin']

// Malaysia time (UTC+8). A new cup opens on Monday at 00:00.
const dayMs=86400000,offset=8*3600000
export function calendar(now=Date.now()){
  const day=Math.floor((now+offset)/dayMs)
  const week=day-(day+3)%7
  const mode=modes[day%4]
  const course=Math.floor(day/4)%6
  return {day,week,mode,course,target:mode==='builder'?3:6,
    midnight:(day+1)*dayMs-offset,deadline:(week+7)*dayMs-offset}
}
export const cupScore=entry=>Object.values(entry?.scores||{}).reduce((sum,n)=>sum+n,0)
export const cleared=entry=>modes.filter(mode=>entry?.scores[mode]>0).length
export const balance=root=>(root.xp||0)-(root.arena?.spent||0)
export function eventAction(root,task,now){
  const a=root.arena??={}
  const {week}=calendar(now)
  if(task.op==='joinCup'){
    if(task.week!==week)throw Error('Expired event')
    if(a.entry?.week!==week)a.entry={week,scores:{}}
    return
  }
  const id=task.prize
  if(typeof id!=='string'||!Object.hasOwn(prizes,id))throw Error('Unknown prize')
  const owned=a.owned??=['classic']
  if(!owned.includes(id)){
    if(task.op!=='redeem'||balance(root)<prizes[id])throw Error('Locked prize')
    a.spent=(a.spent||0)+prizes[id]
    owned.push(id)
  }
  a.wearing=id
}

// Called only after grading a complete round, never with client-supplied scores.
export function award(root,result){
  const {mode,course,score,total,best,at}=result
  if(!modes.includes(mode))return
  const a=root.arena??={},earned=a.earned??=[]
  const unlock=id=>{
    if(earned.includes(id))return
    earned.push(id)
    ;(result.unlocked??=[]).push(id)
  }
  unlock('debut')
  if(score===total)unlock('ace')
  if(best>=10)unlock('tenStreak')
  const today=calendar(at)
  if(today.mode===mode&&today.course===course){
    result.dailyTarget=today.target
    if(a.daily?.day!==today.day)a.daily={day:today.day,best:0}
    a.daily.best=Math.max(score,a.daily.best)
    if(!a.daily.won&&score>=today.target){
      a.daily.won=true
      result.dailyBonus=dailyBonus
      unlock('dailyWin')
    }
  }
  const entry=a.entry
  if(entry?.week===today.week){
    const scores=entry.scores
    scores[mode]=Math.max(scores[mode]||0,result.xp)
    result.cupScore=cupScore(entry)
    if(!entry.won&&cleared(entry)===modes.length){
      entry.won=true
      result.cupBonus=cupBonus
      unlock('cupWin')
    }
  }
  result.xp+=(result.dailyBonus||0)+(result.cupBonus||0)
}

// Return only the front runners and the requesting player's own rank.
// Equal scores share a rank. The label is a pseudonym, never an email or UID.
export function standings(players,uid){
  const sorted=[...players].sort((a,b)=>b.score-a.score||a.label.localeCompare(b.label))
  let rank=0
  const rows=sorted.map(({id,label,score,prize},i)=>{
    if(i===0||sorted[i-1].score!==score)rank=i+1
    return {label,score,rank,prize:prize||'classic',me:id===uid}
  })
  return {top:rows.slice(0,10),mine:rows.find(row=>row.me)||null,count:rows.length}
}
