import destinations from '../functions/destinations.json'
import {useLayoutEffect,useRef,useState} from 'react'
import {useStudy,Icon,keys} from './shared'
import {askTutor} from './cloud'
import './tutor.css'

// Only explicit lesson fields are shared. No DOM scraping or profile serialization.
export function useFocus(stage,focus){
  const {tutorFocus}=useStudy()
  useLayoutEffect(()=>{
    tutorFocus.current={stage,focus}
    return ()=>{tutorFocus.current=null}
  })
}

export function Tutor(){
  const {lang,ui,state,words,screen,t,tutorFocus,sentences}=useStudy()
  const [session,set]=useState(null)
  const dialog=useRef(null),launcher=useRef(null)
  useLayoutEffect(()=>{
    const button=launcher.current
    let frame
    function place(){
      cancelAnimationFrame(frame)
      frame=requestAnimationFrame(()=>{
        const controls=[...document.querySelectorAll('main button,main input,main select')].map(el=>el.getBoundingClientRect())
        const rect=button.getBoundingClientRect()
        let y=innerHeight-18-rect.height
        while(y>100&&controls.some(c=>c.width&&c.right>rect.left-4&&c.bottom>y-4&&c.top<y+rect.height+4))y-=rect.height+8
        button.style.bottom=y>100?(innerHeight-y-rect.height)+'px':'18px'
      })
    }
    const observer=new ResizeObserver(place)
    observer.observe(document.querySelector('main'))
    const changes=new MutationObserver(place)
    changes.observe(document.querySelector('main'),{childList:true,subtree:true})
    addEventListener('resize',place)
    addEventListener('scroll',place,{passive:true})
    place()
    return ()=>{
      observer.disconnect();changes.disconnect();cancelAnimationFrame(frame)
      removeEventListener('resize',place);removeEventListener('scroll',place)
    }
  },[])
  function open(){
    const {stage='study',focus={}}=tutorFocus.current||{}
    const review=stage==='attempt'?undefined:[
      ...keys(state.mistakes).slice(0,4).map(id=>words[id]?.term),
      ...keys(state.grammarMistakes||{}).slice(0,2).map(id=>sentences[id]?.text)
    ].filter(Boolean).join(' / ')
    const info={stage,focus:{page:screen.page,topic:screen.page==='profile'?t(screen.tab||'progress'):undefined,review,...focus}}
    set(info)
    dialog.current.showModal()
  }
  return <>
    <button ref={launcher} className="askNaiwa" onClick={open} aria-label={t('askNaiwa')} title={t('askNaiwa')} aria-haspopup="dialog">
      <span className="tutorFace"/><b>AI</b>
    </button>
    <dialog className="tutor" ref={dialog} aria-label={t('askNaiwa')} onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
      {session&&<Chat key={JSON.stringify([lang,ui,session])} session={session} close={()=>dialog.current.close()}/>}
    </dialog>
  </>
}

function Chat({session,close}){
  const {lang,ui,t,navigate,busy}=useStudy()
  const [help,toggle]=useState(false)
  function visit(id){
    if(busy||!Object.hasOwn(destinations,id))return
    close()
    const [page,tab]=destinations[id]
    if(page==='settings'){
      document.querySelector('header .languages button')?.click()
      return
    }
    navigate(page,null,{tab,grammar:tab==='grammar'||tab==='builder',favorites:id==='favorites',guideKey:crypto.randomUUID()})
  }
  const {stage,focus}=session
  const [items,update]=useState([]),[text,write]=useState(''),[error,fail]=useState('')
  const [pending,wait]=useState(false),[quota,count]=useState(null)
  const end=useRef(null),lock=useRef(false)
  const status={correct:t('correct'),incorrect:t('wrong'),'incorrect, retry':t('retry')}[focus.status]||focus.status
  const quick=stage==='attempt'?'aiHint':stage==='feedback'?'aiWhy':stage==='summary'||!focus.prompt?'aiPlan':'aiExplain'
  useLayoutEffect(()=>{end.current?.scrollIntoView({block:'nearest'})},[items,pending,error])
  async function send(value){
    const question=value.trim()
    if(!question||lock.current)return
    toggle(false);lock.current=true
    fail('');wait(true);write('')
    const history=items.slice(-4).map(line=>line.text.slice(0,800))
    update([...items,{text:question}])
    try{
      const {reply,remaining,destination}=await askTutor({question,history,lang,ui,...session})
      update([...items,{text:question},{text:reply,destination}]);count(remaining)
    }catch(e){
      update(items);write(question)
      fail(t(e.code==='functions/resource-exhausted'?'aiLimit':'aiError'))
    }finally{lock.current=false;wait(false)}
  }
  return <section>
    <header className="tutorHead">
      <span className="tutorFace"/>
      <div><strong>{t('askNaiwa')}</strong><small>DeepSeek Flash · {t(lang)}</small></div>
      <button aria-label={t('close')} onClick={close}>×</button>
    </header>
    <div className="tutorTopic">{[focus.topic||t(focus.mode||focus.page),status].filter(Boolean).join(' · ')}</div>
    <div className="chatLog" role="log" aria-live="polite">
      {!items.length&&<p>{t(stage==='attempt'?'aiQuiz':'aiHi')}</p>}
      {items.map(({text:line,destination},i)=><div key={i}>
        <p className={i%2?'':'mine'}>{line}</p>
        {i===items.length-1&&Object.hasOwn(destinations,destination)&&<button className="guideLink" disabled={busy||pending}
          onClick={()=>visit(destination)}>{destinations[destination].map(key=>t(key)).join(' › ')} <Icon name="next"/></button>}
      </div>)}
      {pending&&<p>{t('wait')}</p>}
      {error&&<p role="alert">{error}</p>}
      <div ref={end}/>
    </div>
    <div className="suggestions">
      <button className="guideToggle" aria-expanded={help} onClick={()=>toggle(!help)} disabled={pending}>{t(help?'close':'aiGuide')}</button>
      {(help?['aiAvatar','aiReview','aiCup','aiSwitch','aiPoints']:[quick,stage==='attempt'?'aiMethod':'aiPractice']).map(id=>
      <button key={id} disabled={pending} onClick={()=>send(t(id))}>{t(id)}</button>)}</div>
    <form onSubmit={e=>{e.preventDefault();send(text)}}>
      <input aria-label={t('askNaiwa')} value={text} maxLength={400} disabled={pending} placeholder={t('aiPlaceholder')} onChange={e=>write(e.target.value)}/>
      <button disabled={!text.trim()||pending} aria-label={t('aiSend')}><Icon name="next"/></button>
    </form>
    <small className="aiNote">{t('aiPrivacy')} {quota!==null&&t('aiLeft',quota)}</small>
  </section>
}
