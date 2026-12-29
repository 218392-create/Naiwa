import {useFocus} from './Tutor'
import {effectsOff,tone,useFeedback} from './Feedback'
import React,{useEffect,useRef,useState} from 'react'
import {useStudy,lessonIds,Pill,Icon,Bar,shuffle,sound} from './shared'
import {Mark} from './EventArt'

export function Game({mode,pool}){
  const {topic,save,go,busy,t,topics}=useStudy()
  const fx=useFeedback()
  const [roundId]=useState(()=>crypto.randomUUID())
  const [queue]=useState(()=>shuffle(pool||lessonIds(topic)))
  const [answers,set]=useState([])
  const [i,step]=useState(0)
  const title=t(mode)+' · '+(pool?t('review'):topics[topic])
  async function next(batch){
    const complete=[...answers,...batch]
    if(complete.length===queue.length){
      const result=await save({op:'round',roundId,mode,course:topic,answers:complete})
      if(result)go('results',{result})
    }else{
      sound.pause();set(complete);step(i+1);window.scrollTo(0,0)
    }
  }
  if(mode==='match')return <Match fx={fx} key={i} title={title} page={i} ids={queue.slice(i*5,i*5+5)} onDone={next}/>
  const id=queue[i]
  return <><Bar title={title} current={i+1} total={queue.length}/>
    {fx.bar}<Question fx={fx} key={id} id={id} fill={mode==='fill'}
    submit={a=>next([[id,a]])} busy={busy} last={i+1===queue.length}/></>
}

function Question({fx,id,fill,submit,busy,last}){
  const {t,words,say,lang}=useStudy()
  const w=words[id]
  const [choice,pick]=useState(null)
  const [failed,fail]=useState(false),[visible,reveal]=useState(false),[playing,play]=useState(false)
  const [options]=useState(()=>shuffle([id,...shuffle(lessonIds(Math.floor(id/10)).filter(j=>j!==id)).slice(0,2)]))
  const label=j=>fill?(words[j].form||words[j].term):words[j].meaning
  useFocus(choice===null?'attempt':'feedback',{mode:fill?'fill':'listen',
    prompt:fill?w.gap+' — '+w.translation:'Audio word: '+w.term,
    options:options.map(label).join(' / '),picked:choice===null?undefined:label(choice),
    status:choice===null?undefined:choice===id?'correct':'incorrect',
    answer:choice===null?undefined:w.term+' · '+w.meaning,example:choice===null?undefined:w.example})
  async function replay(){
    play(true)
    if(!await say(id)){fail(true);play(false)}else fail(false)
  }
  useEffect(()=>{
    const end=()=>play(false)
    sound.addEventListener('ended',end)
    if(!fill)replay()
    return ()=>sound.removeEventListener('ended',end)
  },[id,fill])
  return <div className="question"><div className="card">
    {fill?<><small>{w.translation}</small><p lang={lang} className="sentence">{choice===null?w.gap:w.example}</p></>:<>
      <p>{t('heard')}</p><button aria-label={t('listenWord')} className={'pill listen '+(playing?'talking':'')} onClick={replay}><Icon name="sound"/></button>
      {(failed||visible)&&<div role="status">{visible?w.term:<>{t('audioFail')} <button onClick={()=>reveal(true)}>{t('show')}</button></>}</div>}
    </>}
  </div>
  <div className="grid">{options.map(j=><button key={j} disabled={choice!==null}
    className={'choice '+(choice===null?'':j===id?'good':choice===j?'bad':'')}
    onClick={()=>{fx.answer(j===id);pick(j);if(fill)say(id)}}>{fill?(words[j].form||words[j].term):words[j].meaning}</button>)}</div>
  {choice!==null&&<div className="feedback row" aria-live="polite">
    <span>{t(choice===id?'correct':'wrong')}<br/>{[w.term,w.reading,w.meaning].filter(Boolean).join(' · ')}</span>
    <Pill disabled={busy} onClick={()=>submit(choice)}>{t(busy?'saving':last?'result':'next')}</Pill></div>}
  </div>
}
function Match({fx,ids,title,page,onDone}){
  const {words,t,say,busy}=useStudy()
  const [right]=useState(()=>shuffle(ids))
  const [picked,pick]=useState(null),[bad,mark]=useState(null)
  const [first,record]=useState([]),[matched,complete]=useState([])
  const done=matched.length===ids.length
  useFocus(done?'summary':'attempt',{mode:'match',prompt:picked===null?'Match these words':words[picked].term,
    options:ids.filter(i=>!matched.includes(i)).map(i=>words[i].term).join(' / ')+' ↔ '+right.filter(i=>!matched.includes(i)).map(i=>words[i].meaning).join(' / '),
    picked:bad===null?undefined:words[bad].meaning,status:bad!==null?'incorrect, retry':matched.length+' / '+ids.length})
  function pair(j){
    if(picked===null)return
    const initial=!first.some(([q])=>q===picked)
    fx.answer(j===picked,initial)
    // Keep the actual order of first attempts so the server can reproduce the streak.
    if(initial)record([...first,[picked,j]])
    if(j===picked){complete([...matched,j]);pick(null);mark(null)}
    else mark(j)
  }
  return <><Bar title={title} current={page*5+matched.length} total={10}/>{fx.bar}
    <p aria-live="polite">{t(done?'matched':bad!==null?'retry':picked===null?'first':'second')}</p>
    <div className="grid pairs">{ids.map((id,k)=><React.Fragment key={id}>
      <button className={'choice '+(matched.includes(id)?'good':picked===id?'selected':'')} aria-pressed={picked===id}
        disabled={matched.includes(id)} onClick={()=>{pick(id);say(id);mark(null)}}>{words[id].term}</button>
      <button disabled={matched.includes(right[k])||picked===null}
        className={'choice '+(matched.includes(right[k])?'good':bad===right[k]?'bad':'')}
        onClick={()=>pair(right[k])}>{words[right[k]].meaning}</button>
    </React.Fragment>)}</div>
    <div className="feedback">{done&&<Pill disabled={busy} onClick={()=>onDone(first)}>{t(busy?'saving':page?'result':'next')}</Pill>}</div></>
}
function Laugh(){
  const ref=useRef(null)
  function replay(){
    const video=ref.current
    video.muted=effectsOff();video.currentTime=0
    video.play().catch(()=>{if(video.isConnected){video.muted=true;video.play().catch(()=>{})}})
  }
  useEffect(()=>{
    const video=ref.current
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)replay()
    return ()=>video.pause()
  },[])
  return <button className="laugh" aria-label="Replay Naiwa" onClick={replay}><video ref={ref} src="/laugh.webm" poster="/laugh-poster.png" playsInline preload="auto"/></button>
}
export function Results({result}){
  const {go,t,words,sentences}=useStudy()
  const {score,total,errors,mode,course}=result
  const grammar=mode==='builder'||mode==='grammarReview'
  const review=course===null
  useFocus('summary',{mode,status:score+' / '+total,review:errors.map(i=>grammar?sentences[i].text:words[i].term).join(' / ').slice(0,420)})
  const perfect=score===total
  useEffect(()=>{tone(perfect?'win':'combo')},[perfect])
  return <div className="scoreSheet">
    <div className="row"><h2>{t(perfect?'perfect':score>=total*.8?'great':'done')}</h2><span>{t(mode)}</span></div>
    <div className="scoreBoard">
      <div><small>{t('hits')}</small><strong>{score} / {total}</strong>
        <span className="earned">+{result.xp??score*10} XP</span>
      </div>
      {perfect?<Laugh/>:<img alt="" src="/naiwa.png"/>}
    </div>
    <div className="row scoreStats">
      <span>{t('accuracy')} <b>{Math.round(score/total*100)}%</b></span>
      <span>{t('topStreak')} <b>× {result.best??'—'}</b></span>
    </div>
    {!perfect&&<p className="retryWords">{errors.map(i=>grammar?sentences[i].text:words[i].term).join(' / ')}</p>}
    <div className="eventResults">
      {result.dailyTarget&&<span>{t('daily')} · {Math.min(score,result.dailyTarget)} / {result.dailyTarget}{result.dailyBonus?' +'+result.dailyBonus+' XP':''}</span>}
      {result.cupBonus&&<span>{t('cupComplete')} +{result.cupBonus} XP</span>}
      {result.cupScore!=null&&<button onClick={()=>go('events',{tab:'leaderboard'})}><Mark name="leaderboard"/>{t('cupScore')} · {result.cupScore} <Icon name="up"/></button>}
      {result.unlocked?.length>0&&<button onClick={()=>go('profile',{tab:'badges'})}><Mark name="badges"/>{t('newBadge')} · {result.unlocked.map(id=>t(id)).join(' / ')} <Icon name="up"/></button>}
      <button onClick={()=>go('events')}><Mark name="challenges"/>{t('events')} <Icon name="up"/></button>
    </div>
    <div className="row resultButtons">
      <button onClick={()=>go('games')}>{t('all')}</button>
      {!review&&!perfect&&<button onClick={()=>go('review',{grammar})}>{t('reviewWrong')}</button>}
      {review?<Pill onClick={()=>go('review',{grammar})}>{t('review')}</Pill>:
        <Pill onClick={()=>grammar?go('builder',{unit:course}):go('play',{mode})}>{t('again')}</Pill>}
    </div>
  </div>
}
