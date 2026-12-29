import {courses, languages, pointsPerAnswer, wordCount} from './courses.mjs'
import {award,eventAction} from './events.mjs'
export const fresh=()=>({name:'',learned:[],cursor:0,notes:{},mistakes:{},history:[],total:0,correct:0})
export const valid=i=>Number.isInteger(i)&&i>=0&&i<60
const check=ok=>{if(!ok)throw new Error('Invalid request')}
export function change(previous,task,now=Date.now()){
  const root=structuredClone(previous||fresh())
  if(['joinCup','redeem','equip'].includes(task.op)){
    eventAction(root,task,now)
    return root
  }
  const lang=task.lang===undefined?'zh':task.lang
  check(languages.includes(lang))
  const {sentences,correctOrder,units}=courses[lang]
  const count=wordCount(lang)
  // Keep the old Mandarin document intact. Other courses never share a word ID space.
  const s=lang==='zh'||task.op==='profile'?root:((root.tracks??={})[lang]??=fresh())
  const inCourse=i=>valid(i)&&i<count
  const {op,id,text,answers,course,mode}=task
  if(op==='profile'){
    check(typeof text==='string'&&text.trim().length>0&&text.length<=32)
    s.name=text.trim()
  }else if(op==='favorite'){
    check(inCourse(id)&&(text===null||typeof text==='string'&&text.length<=240))
    if(text===null)delete s.notes[id]
    else s.notes[id]=text
  }else if(op==='progress'){
    check(inCourse(id))
    if(!s.learned.includes(id))s.learned.push(id)
    s.cursor=id%10===9?(id+1)%count:id+1
  }else{
    const grammar=mode==='builder'||mode==='grammarReview'
    check(op==='round'&&(grammar||['match','listen','fill','review'].includes(mode)))
    const review=mode==='review'||mode==='grammarReview'
    const size=grammar?5:10
    const mistakes=grammar?(s.grammarMistakes??={}):s.mistakes
    check(Array.isArray(answers)&&answers.length>0&&answers.length<=10)
    check(review||Number.isInteger(course)&&course>=0&&course<(grammar?units.length:count/10)&&answers.length===size)
    const seen=new Set(),errors=[]
    let streak=0,best=0
    for(const pair of answers){
      check(Array.isArray(pair)&&pair.length===2)
      const [q,a]=pair
      check(inCourse(q)&&!seen.has(q))
      if(grammar){
        const n=sentences[q]?.parts.length
        check(n&&Array.isArray(a)&&a.length===n&&new Set(a).size===n&&a.every(v=>Number.isInteger(v)&&v>=0&&v<n))
      }else check(valid(a)&&Math.floor(q/10)===Math.floor(a/10))
      check(review?!!mistakes[q]:Math.floor(q/size)===course)
      seen.add(q)
      const old=mistakes[q]
      if(grammar?!correctOrder(q,a):q!==a){
        streak=0
        errors.push(q)
        mistakes[q]={count:(old?.count||0)+1,streak:0,last:a}
      }else{
        best=Math.max(best,++streak)
        if(review&&++old.streak>=2)delete mistakes[q]
      }
    }
    const total=answers.length, score=total-errors.length
    if(mode==='builder'){
      s.grammarBest??={}
      s.grammarBest[course]=Math.max(s.grammarBest[course]||0,score)
    }
    const result={mode,lang,xp:score*pointsPerAnswer,best,course:review?null:course,score,total,errors,at:now}
    award(root,result)
    root.xp=(root.xp??0)+result.xp
    s.history.unshift(result)
    s.history=s.history.slice(0,5)
    s.correct+=score
    s.total+=total
  }
  return root
}
