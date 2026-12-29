import {useState} from 'react'
import {nextCombo} from './combo.mjs'
import {Icon,useStudy} from './shared'
import {pointsPerAnswer} from '../functions/courses.mjs'
let audio
export function effectsOff(){
  try{return localStorage.getItem('naiwa.effects')==='off'}catch{return false}
}
export function tone(kind){
  if(effectsOff())return
  try{
    audio??=new AudioContext()
    if(audio.state==='suspended')audio.resume().catch(()=>{})
    const notes={combo:[523,659,784],hit:[523,784],miss:[294,220],win:[523,659,784,1047],tile:[440]}[kind]
    notes.forEach((hz,i)=>{
      const start=audio.currentTime+i*.082,osc=audio.createOscillator(),gain=audio.createGain()
      osc.frequency.value=hz
      gain.gain.setValueAtTime(0,start)
      gain.gain.linearRampToValueAtTime(kind==='tile'?.024:.055,start+.01)
      gain.gain.exponentialRampToValueAtTime(.0001,start+.18)
      osc.connect(gain).connect(audio.destination)
      osc.start(start);osc.stop(start+.2)
    })
  }catch{/* The visible result is also announced. */}
}
export function useFeedback(){
  const {t}=useStudy()
  const [count,set]=useState(0),[last,mark]=useState(null),[points,score]=useState(0)
  const [muted,mute]=useState(effectsOff)
  function answer(ok,first=true){
    const n=first?nextCombo(count,ok):count
    if(first&&ok)score(p=>p+pointsPerAnswer)
    set(n);mark(old=>({ok,gain:first&&ok,number:(old?.number||0)+1}))
    if(!muted)tone(!ok?'miss':first&&n%3===0?'combo':'hit')
  }
  function toggle(){
    try{localStorage.setItem('naiwa.effects',muted?'on':'off')}catch{/* optional */}
    mute(!muted)
    if(muted)tone('hit')
  }
  const bar=<div className="row streak">
    <span key={last?.number} role="status" className={last?(last.ok?'hit':'miss'):''}>
      {t(count>=3?'combo':'streak')} × {count}
    </span>
    <strong aria-live="polite">{points} XP{last?.gain&&<i key={last.number} aria-hidden="true">+{pointsPerAnswer}</i>}</strong>
    <button aria-label={t('effects')} aria-pressed={!muted} onClick={toggle}>
      <Icon name={muted?'mute':'sound'}/>{t(muted?'off':'on')}
    </button>
  </div>
  return {bar,answer}
}
