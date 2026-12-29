import {useFocus} from './Tutor'
import {tone,useFeedback} from './Feedback'
import {useState} from 'react'
import {useStudy,sound,shuffle,Pill,Icon,Bar,pad,keys} from './shared'
import './grammar.css'

function Example({id}){
  const {sentences,say,t}=useStudy()
  const row=sentences[id]
  return <button className="exampleAudio" onClick={()=>say(id,true)} aria-label={t('listenWord')+' '+row.text}>
    <Icon name="sound"/><span>{row.text}<small>{row.en}</small></span>
  </button>
}
export function GrammarMenu({practice=false}){
  const {go,state,t,units}=useStudy()
  return <><p className="muted">{t(practice?'patternPlay':'patternInfo')}</p>
    <div className="patterns">{units.map((u,i)=><button className="pattern" key={i} onClick={()=>go(practice?'builder':'grammar',{unit:i})}>
      <span className="row"><span>{pad(i+1)} · {u.zh}</span><Icon name="up"/></span>
      <strong>{u.name}</strong><small>{u.pattern}</small>
      <span className="best">{state.grammarBest?.[i]!=null?t('best')+' · '+state.grammarBest[i]+' / 5':t(practice?'play':'lessons')}</span>
    </button>)}</div></>
}
export function Grammar({unit}){
  const {go,t,units,sentences}=useStudy(),u=units[unit]
  useFocus('study',{topic:u.name,prompt:u.pattern,example:sentences.filter(q=>q.unit===unit).map(q=>q.text).join(' / ')})
  return <><button onClick={()=>go('lessons',{grammar:true})}>← {t('grammar')}</button>
    <h2 className="unitTitle">{u.name}</h2>
    <div className="rule"><strong>{u.pattern}</strong><p>{u.tip}</p></div>
    {sentences.filter(q=>q.unit===unit).map(q=><Example key={q.id} id={q.id}/>)}
    <Pill onClick={()=>go('builder',{unit})}>{t('builder')}</Pill></>
}
export function GrammarReview(){
  const {state,go,t,units,sentences}=useStudy()
  const missed=state.grammarMistakes||{},ids=keys(missed)
  if(!ids.length)return <><p className="muted">{t('empty')}</p><Pill onClick={()=>go('games',{grammar:true})}>{t('builder')}</Pill></>
  return <><p className="muted">{t('twice')}</p>
    <Pill onClick={()=>go('builder',{pool:shuffle(ids).slice(0,5)})}>{t('reviewWrong')}</Pill>
    {ids.map(id=><div key={id} className="entry">
      <Example id={id}/><p className="muted">{t('missed')} {missed[id].count} · {t('review')} {missed[id].streak}/2</p>
      <button onClick={()=>go('grammar',{unit:sentences[id].unit})}>{units[sentences[id].unit].name} ↗</button>
    </div>)}</>
}
export function Builder({unit,pool}){
  const {save,go,busy,sentences,t,units}=useStudy()
  const fx=useFeedback()
  const [roundId]=useState(()=>crypto.randomUUID())
  const [queue]=useState(()=>shuffle(pool||sentences.filter(q=>q.unit===unit).map(q=>q.id)))
  const [answers,set]=useState([])
  const id=queue[answers.length]
  async function next(order){
    const complete=[...answers,[id,order]]
    if(complete.length<queue.length){sound.pause();window.scrollTo(0,0);set(complete);return}
    const result=await save({op:'round',roundId,mode:pool?'grammarReview':'builder',course:unit??null,answers:complete})
    if(result)go('results',{result})
  }
  return <><Bar title={pool?t('grammarReview'):units[unit].name} current={answers.length+1} total={queue.length}/>
    {fx.bar}<Arrange fx={fx} key={id} id={id} next={next} busy={busy} last={answers.length===queue.length-1}/></>
}
function Arrange({fx,id,next,busy,last}){
  const {sentences,units,t,correctOrder,say}=useStudy()
  const row=sentences[id],u=units[row.unit]
  const [tiles]=useState(()=>{
    const a=shuffle(row.parts.map((_,i)=>i))
    return correctOrder(id,a)?a.reverse():a
  })
  const [order,set]=useState([]),[checked,check]=useState(false)
  const right=checked&&correctOrder(id,order)
  useFocus(checked?'feedback':'attempt',{mode:'builder',topic:u.name,prompt:row.en,
    options:tiles.map(i=>row.parts[i]).join(' / '),picked:order.map(i=>row.parts[i]).join(' / '),
    status:checked?(right?'correct':'incorrect'):undefined,answer:checked?row.text:undefined})
  return <div className="arrange">
    <p>{t('builder')} · {u.zh}</p><h2>{row.en}</h2>
    <div className="tray" aria-label={t('tray')} aria-live="polite">
      {!order.length&&<span>{t('tray')}</span>}
      {order.map(i=><button key={i} disabled={checked} onClick={()=>set(order.filter(v=>v!==i))}>{row.parts[i]}</button>)}
      {order.length===tiles.length&&row.text.slice(-1)}
    </div>
    {!checked?<><div className="tiles">{tiles.map(i=><button key={i} disabled={order.includes(i)} onClick={()=>{tone('tile');set([...order,i])}}>{row.parts[i]}</button>)}</div>
    <div className="row"><button disabled={!order.length} onClick={()=>set([])}>{t('clear')}</button>
    <Pill disabled={order.length!==tiles.length} onClick={()=>{fx.answer(correctOrder(id,order));check(true);say(id,true)}}>{t('check')}</Pill></div>
    <p className="muted">{t('undoHint')}</p></>:
    <><div className="rule" role="status"><strong>{t(right?'correct':'wrong')}</strong>
      <Example id={id}/><b>{u.pattern}</b><p>{u.tip}</p></div>
      <Pill disabled={busy} onClick={()=>next(order)}>{t(busy?'saving':last?'result':'next')}</Pill></>}
  </div>
}
