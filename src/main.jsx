import {Verify} from './Verify'
import {Tutor} from './Tutor'
import {useState,useRef,useEffect,useMemo} from 'react'
import {createRoot} from 'react-dom/client'
import {auth,watch,submit} from './cloud'
import {fresh} from '../functions/logic.mjs'
import {languages} from '../functions/courses.mjs'
import {keys,context,sound,playClip} from './shared'
import {Game,Results} from './game'
import {Home,Lessons,Lesson} from './Learning'
import {Games,Review} from './Practice'
import {Profile,Auth} from './Account'
import {Grammar,Builder} from './Grammar'
import {Language} from './Language'
import {Events} from './Events'
import {balance} from '../functions/events.mjs'
import {translator} from './i18n.mjs'
import {lexicon} from './lexicon.mjs'
import './style.css'
import './site.css'
import './updates.css'
import './games.css'
import './events.css'
import './layout.css'

function preference(key,fallback){
  try{
    const value=localStorage.getItem('naiwa.'+key)
    return languages.includes(value)?value:fallback
  }catch{return fallback}
}
const pages={home:Home,grammar:Grammar,builder:Builder,lessons:Lessons,lesson:Lesson,games:Games,play:Game,results:Results,review:Review,profile:Profile,auth:Auth,events:Events}
function App(){
  const [pending,verify]=useState(null)
  const [user,setUser]=useState(null),[root,setRoot]=useState(fresh)
  const [screen,setScreen]=useState({page:'home'}),[message,notify]=useState('')
  const [busy,setBusy]=useState(false),[ready,setReady]=useState(false)
  const [topic,setTopic]=useState(0),lock=useRef(false)
  const [ui,setUi]=useState(()=>preference('interface','en'))
  const [lang,setLang]=useState(()=>preference('course','zh'))
  const t=translator(ui)
  const pack=useMemo(()=>lexicon(lang,ui),[lang,ui])
  const state=lang==='zh'?root:{...(root.tracks?.[lang]||fresh()),name:root.name}
  const topics=Array.from({length:pack.words.length/10},(_,i)=>t('topic'+i))
  const units=pack.units.map((u,i)=>({...u,tip:lang==='zh'&&ui==='en'?u.tip:t('tip'+i),name:t('unit'+i),zh:translator(lang)('unit'+i)}))
  const page=pending&&screen.page!=='home'?'verify':!user&&screen.page!=='home'?'auth':screen.page
  const inRound=page==='play'||page==='builder'
  const target=useRef(null),tutorFocus=useRef(null)
  function go(page,props={}){
    sound.pause()
    notify('')
    setScreen({page,...props})
    window.scrollTo(0,0)
  }
  function navigate(page,action,props={}){
    if(lock.current)return
    if(inRound){
      target.current=()=>{if(action)action();go(page,props)}
      document.getElementById('leaveRound').showModal()
    }else{if(action)action();go(page,props)}
  }
  function switchLanguage(id,display){
    if(id===lang&&display===ui)return
    function apply(){
      try{
        localStorage.setItem('naiwa.interface',display)
        localStorage.setItem('naiwa.course',id)
      }catch{/* optional */}
      setUi(display)
      if(id!==lang){setLang(id);setTopic(0)}
    }
    if(id===lang)return apply()
    if(page==='events'){apply();return}
    navigate(inRound||page==='results'?'games':['lesson','grammar'].includes(page)?'lessons':page,apply)
  }
  useEffect(()=>{
    document.documentElement.lang=ui
    document.title='Naiwa · '+translator(ui)('learn',translator(ui)(lang))
  },[ui,lang])
  useEffect(()=>{
    if(!auth){setReady(true);return}
    let stop
    const off=auth.onAuthStateChanged(u=>{
      stop?.()
      const unverified=u&&!u.emailVerified
      verify(unverified?u:null)
      setUser(unverified?null:u);setReady(true);setTopic(0);setRoot(fresh())
      if(unverified)go('verify')
      else if(u){
        stop=watch(u,doc=>setRoot(doc||fresh()),()=>notify(translator(document.documentElement.lang)('sync')))
        go('profile')
      }else go('home')
    })
    return ()=>{stop?.();off()}
  },[])
  async function save(task){
    if(!user||lock.current)return
    lock.current=true;setBusy(true);notify('')
    try{
      const result=await submit({...task,lang})
      if(auth.currentUser?.uid===user.uid)return result
    }catch{notify(t('fail'))}
    finally{lock.current=false;setBusy(false)}
  }
  function choose(c){
    if(!user){go('auth');return false}
    setTopic(c);return true
  }
  const navPage=['lesson','grammar'].includes(page)?'lessons':inRound||page==='results'?'games':page
  const Page=pages[page]
  const count=keys(state.mistakes).length+keys(state.grammarMistakes||{}).length
  const say=(id,sentence=false)=>playClip(lang,id,sentence)
  return <context.Provider value={{...pack,tutorFocus,units,topics,t,ui,lang,say,switchLanguage,go,navigate,user,state,busy,save,notify,topic,choose,screen,ready,xp:root.xp||0,arena:root.arena||{},available:balance(root)}}>
    <header>
      <button className="brand" onClick={()=>navigate('home')} aria-label={'Naiwa '+t('home')}><i/><i/><span>Naiwa</span></button>
      <nav>{['lessons','games','events','review',user?'profile':'auth'].map(p=>
        <button key={p} className={navPage===p?'current':''} onClick={()=>navigate(p)}>{t(p)}{p==='review'&&<span id="count">{count||''}</span>}</button>)}</nav>
      <div className="languages"><Language/></div>
    </header>
    {message&&<div className="notice" role="status">{message} <button onClick={()=>notify('')} aria-label={t('close')}>×</button></div>}
    <main>{page==='verify'?<section className="panel auth"><Verify key={pending.uid} account={pending}/></section>:page==='home'?<Home key={lang}/>:<section className={'panel '+page}><Page key={lang+page+(screen.guideKey||'')} {...screen}/></section>}</main>
    {user&&<Tutor key={user.uid+lang+ui}/>}
    <dialog id="leaveRound" className="languageDialog"><section>
      <h2>{t('quit')}</h2><p>{t('lost')}</p>
      <form method="dialog" className="row"><button autoFocus>{t('cancel')}</button><button className="pill" onClick={()=>target.current?.()}>{t('exit')}</button></form>
    </section></dialog>
  </context.Provider>
}
document.addEventListener('pointermove',e=>{
  const style=document.documentElement.style
  style.setProperty('--eye',(e.clientX/innerWidth-.5)*50+'%')
  style.setProperty('--ey',(e.clientY/innerHeight-.5)*50+'%')
})
createRoot(document.getElementById('root')).render(<App/>)
