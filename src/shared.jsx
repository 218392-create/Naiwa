import {createContext,useContext} from 'react'
import {clipPath} from './lexicon.mjs'
export const context=createContext()
export const useStudy=()=>useContext(context)
export const lessonIds=c=>Array.from({length:10},(_,i)=>c*10+i)
export const pad=n=>String(n).padStart(2,'0')
export const keys=obj=>Object.keys(obj).map(Number)
export const sound=new Audio()
export function playClip(lang,id,sentence=false){
  sound.src=clipPath(lang,id,sentence)
  return sound.play().then(()=>true,()=>false)
}
export function shuffle(items){
  const a=[...items]
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
}
export function Icon({name='next'}){
  const d={globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',down:'M6 9l6 6 6-6',bolt:'M14 2 4 14h7l-1 8 10-12h-7z',mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',next:'M4 12h16m-7-7 7 7-7 7',up:'M5 19 19 5M6 5h13v13',prev:'M20 12H4m7-7-7 7 7 7',sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 4q7 8 0 16',heart:'M12 21C0 13 0 8 4 5Q8 2 12 7Q16 2 20 5C24 8 24 13 12 21Z',tick:'M3 12l6 6L21 5'}
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" aria-hidden="true"><path d={d[name]}/></svg>
}
export function Speak({id,children}){
  const {t,say,words}=useStudy()
  return <button className="sound" aria-label={t("listenWord")+" "+words[id].term} onClick={()=>say(id)}><Icon name="sound"/>{children}</button>
}
export function Pill({children,onClick,disabled,up=false}){
  return <button className="pill" disabled={disabled} onClick={onClick}>{children}<Icon name={up?'up':'next'}/></button>
}
export function Cover({topic}){
  return <div className="cover" style={{backgroundPosition:(topic%3)*50+'% '+Math.floor(topic/3)*100+'%'}}/>
}
export function Bar({title,current,total}){
  return <><div className="row"><span>{title}</span><span>{pad(current)} / {pad(total)}</span></div><div className="track"><div style={{width:100*current/total+'%'}}/></div></>
}
