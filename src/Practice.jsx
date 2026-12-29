import {useFocus} from './Tutor'
import {useState} from 'react'
import {keys,useStudy,Speak,Pill,Icon} from './shared'
import {GrammarMenu,GrammarReview} from './Grammar'
import {Star} from './Star'

function GameMark({mode}){
  return <svg className="gameMark" viewBox="0 0 52 52" fill="none" stroke="currentColor" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {mode==='match'&&<>
      <rect x="5" y="9" width="24" height="30" rx="5" transform="rotate(-14 17 24)" fill="var(--yellow)"/>
      <rect x="22" y="12" width="24" height="30" rx="5" transform="rotate(10 34 27)" fill="var(--paper)"/>
      <path d="m28 28 4 4 9-9"/>
    </>}
    {mode==='listen'&&<>
      <path d="M7 30v-6a19 19 0 0 1 38 0v6"/>
      <rect x="5" y="24" width="11" height="18" rx="5" fill="var(--yellow)"/>
      <rect x="36" y="24" width="11" height="18" rx="5" fill="var(--yellow)"/>
      <path d="M21 24v7m5-12v17m5-12v7"/>
    </>}
    {mode==='fill'&&<>
      <path d="M5 42h29m-24-8 3-11L34 3q3-2 6 1l5 5q2 2 0 5L24 34l-14 1Z" fill="var(--yellow)"/>
      <path d="m30 7 11 11M13 23l11 11M39 42h7"/>
    </>}
    {mode==='builder'&&<>
      <rect x="5" y="8" width="17" height="15" rx="4"/><rect x="28" y="8" width="19" height="15" rx="4" fill="var(--yellow)"/>
      <rect x="5" y="29" width="29" height="15" rx="4" fill="var(--yellow)"/><path d="M40 36h8m-4-4v8"/>
    </>}
  </svg>
}
export function Games({grammar=false}){
  const [builder,show]=useState(grammar)
  const {topic,choose,go,t,topics,lang,xp,hint}=useStudy()
  if(builder)return <>
    <button className="backLink" onClick={()=>show(false)}>← {t('all')}</button>
    <h2>{t('builder')}</h2><GrammarMenu practice/>
  </>
  return <>
    <div className="row gameHeading">
      <h2>{t('pick')}</h2>
      <span className="xpTotal" title={t('totalXP')}><Icon name="bolt"/>{xp} XP</span>
    </div>
    <div className="gamePick">
      <div className="gameScene">
        <div className="row"><strong>{t(lang)}</strong><small>{t('hint',t(hint))}</small></div>
        <label>{t('topic')}
          <span className="topicSelect"><select value={topic} onChange={e=>choose(Number(e.target.value))}>
            {topics.map((name,c)=><option key={c} value={c}>{name}</option>)}
          </select><Icon name="down"/></span>
        </label>
        <img src="/naiwa.png" alt=""/>
      </div>
      <div className="gameList">
        {['match','listen','fill','builder'].map(mode=>
          <button className="gameRow" key={mode} onClick={()=>mode==='builder'?show(true):go('play',{mode})}>
            <GameMark mode={mode}/>
            <span><strong>{t(mode)}</strong><small>{t(mode+'Help')}</small></span>
            <Icon name="up"/>
          </button>)}
        <p>{t('xpRule')}</p>
      </div>
    </div>
  </>
}

export function Review({grammar=false,favorites=false}){
  const {go,state,save,busy,t,words,lang}=useStudy()
  const [tab,setTab]=useState(grammar?2:favorites?1:0),fav=tab===1
  const ids=keys(fav?state.notes:state.mistakes)
  useFocus('study',{topic:t(tab===2?'grammar':fav?'favorites':'mistakes'),prompt:tab===2?t('grammar'):ids.slice(0,8).map(i=>words[i].term).join(' / ')})
  return <><h2>{t('review')} · {t(lang)}</h2>
    <div className="tabs">{['mistakes','favorites','grammar'].map((key,i)=><button key={key} className={tab===i?'active':''} onClick={()=>setTab(i)}>{t(key)} · {keys(i===2?(state.grammarMistakes||{}):i?state.notes:state.mistakes).length}</button>)}</div>
    {tab===2?<GrammarReview/>:<>
    {ids.length===0?<><p className="muted">{t(fav?'noFav':'empty')}</p><Pill onClick={()=>go(fav?'lessons':'games')}>{t(fav?'lessons':'games')}</Pill></>:
    !fav&&<><p className="muted">{t('twice')}</p><Pill onClick={()=>go('play',{mode:'review',pool:shuffleForReview(ids,state)})}>{t('reviewWrong')}</Pill></>}
    {ids.map(id=>{
      const w=words[id],m=state.mistakes[id]
      return <div key={id} className="entry"><div className="row"><Speak id={id}>{[w.term,w.reading,w.meaning].filter(Boolean).join(' · ')}</Speak><Star id={id}/></div>
      {fav?<form onSubmit={e=>{e.preventDefault();save({op:'favorite',id,text:e.target.note.value.trim()})}}>
      <input aria-label={t('note')+' '+w.term} name="note" defaultValue={state.notes[id]} placeholder={t('note')} maxLength={240}/><button disabled={busy}>{t('save')}</button></form>:
      <p className="muted">{t('missed')} {m.count} · {t('review')} {m.streak}/2</p>}</div>
    })}</>}
  </>
}
function shuffleForReview(ids,state){
  return ids.sort((a,b)=>state.mistakes[b].streak-state.mistakes[a].streak||Math.random()-.5).slice(0,10)
}
