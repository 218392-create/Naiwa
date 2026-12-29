import {useFocus} from './Tutor'
import React,{useState,useRef,useEffect} from 'react'
import {lessonIds,pad,useStudy,Speak,Pill,Icon,Bar,Cover} from './shared'
import {title} from './title'
import {liquidTitle} from './liquid'
import {GrammarMenu} from './Grammar'
import {translator} from './i18n.mjs'
import {Star} from './Star'

const Logo=React.memo(function Logo(){
  const el=useRef(null)
  useEffect(()=>{
    const box=el.current.querySelector('.title')
    liquidTitle(box)
    return ()=>box.dispose()
  },[])
  return <div ref={el} className="wordmark" dangerouslySetInnerHTML={{__html:title()}}/>
})
export function Home(){
  const {go,state,choose,ready,user,lang,t,words,say}=useStudy()
  const [i,slide]=useState(0),w=words[i]
  const more=state.learned.length>0&&state.learned.length<words.length
  function rotate(dir){const j=(i+dir+10)%10;slide(j);say(j)}
  return <section className="home"><div className="stage">
    <div className="copy"><h1>{t('learn',t(lang))}<br/>{t('tag')}</h1>
    <Pill up disabled={!ready} onClick={()=>{
      if(!more)return go('lessons')
      const id=state.cursor
      if(choose(Math.floor(id/10)))go('lesson',{start:id})
    }}>{!user?t('loginStart'):more?t('continue'):t('start')}</Pill></div>
    <div className="frog"><img src="/naiwa.png" alt="Naiwa peeking over the letters"/></div>
    </div><Logo/>
    {user&&<div className="row foot"><Speak id={i}><span>{w.term}</span>{w.reading}<span>/</span>{w.meaning}</Speak>
    <div className="actions"><span className="counter">{pad(i+1)} / 10</span>
    {[-1,1].map(dir=><button className="circle" key={dir} aria-label={t(dir===1?'word':'prev')} onClick={()=>rotate(dir)}><Icon name={dir===1?'next':'prev'}/></button>)}</div></div>}
  </section>
}

export function Lessons({grammar=false}){
  const [tab,setTab]=useState(grammar?1:0)
  const {go,state,choose,t,lang,topics,ui,hint}=useStudy()
  return <><h2>{t('lessons')} · {t(lang)}</h2>
  <div className="tabs">{['vocabulary','grammar'].map((label,i)=><button key={label} className={i===tab?'active':''} onClick={()=>setTab(i)}>{t(label)}</button>)}</div>
  {tab?<GrammarMenu/>:<><p className="muted">{t('lessonsInfo')}</p>
  <div className="courses">{topics.map((name,c)=>{
    const n=lessonIds(c).filter(i=>state.learned.includes(i)).length
    return <button className="course" key={name} onClick={()=>choose(c)&&go('lesson',{start:c*10})}>
    <Cover topic={c}/><div className="courseBody"><div className="row"><span>{pad(c+1)} · {translator(ui===lang?hint:lang)('topic'+c)}</span><span>{n+' / 10'}</span></div>
    <strong>{name}</strong><div className="track"><div style={{width:n*10+'%'}}/></div></div></button>
  })}</div></>}</>
}

export function Lesson({start}){
  const {go,topic,save,busy,words,say,topics,t,lang}=useStudy()
  const [id,setId]=useState(start), w=words[id]
  useFocus('study',{topic:topics[topic]+' · '+w.term,prompt:w.term,answer:[w.reading,w.meaning].filter(Boolean).join(' / '),example:w.example+' — '+w.translation})
  useEffect(()=>{say(id)},[id])
  async function proceed(){
    if(await save({op:'progress',id})){
      if(id%10===9)go('games')
      else setId(id+1)
    }
  }
  return <><Bar title={topics[topic]} current={id%10+1} total={10}/>
  <div className="card"><Star id={id}/><div className="hanzi" lang={lang}>{w.term}</div><Speak id={id}>{w.reading||t('listenWord')}</Speak><p>{w.meaning}</p>
  <div className="example">{w.example}<br/><small>{w.translation}</small></div></div>
  <div className="row"><button disabled={busy} onClick={()=>id%10?setId(id-1):go('lessons')}>← {t(id%10?'prev':'lessons')}</button>
  <Pill disabled={busy} onClick={proceed}>{t(id%10===9?'finishPlay':'word')}</Pill></div></>
}

