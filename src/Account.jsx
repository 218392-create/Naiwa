import {Recovery} from './Recovery'
import {useState,useEffect} from 'react'
import {keys,useStudy,Pill,Bar} from './shared'
import {auth,login,logout,recovery,submit} from './cloud'
import {Avatar} from './EventArt'
import {Admin} from './Admin'
import {Badges,Rewards} from './Events'
import {Language} from './Language'

export function Profile({tab='progress'}){
  const {user,state,go,busy,save,notify,t,words,topics,units,xp,lang,arena}=useStudy()
  const [editing,edit]=useState(false)
  const [legacy,setLegacy]=useState(false)
  useEffect(()=>{
    if(user)submit({op:'enrollment'}).then(r=>setLegacy(!r.enrolled)).catch(()=>{})
  },[user])
  if(legacy&&user)return <><Recovery details={{email:user.email}} exit={()=>setLegacy(false)}/><button onClick={logout}>{t('logout')}</button></>
  if(!user)return <Auth/>
  return <><div className="pick"><button className="profilePrize" aria-label={t('rewards')} onClick={()=>go('profile',{tab:'rewards'})}>
    <Avatar prize={arena.wearing}/>
  </button><div><h2>{state.name||user.displayName||user.email.split('@')[0]}</h2><p className="muted">{user.email}</p></div></div>

  {editing?<form noValidate className="edit" onSubmit={async e=>{e.preventDefault();if(!e.target.nick.value.trim())return notify(t('nickname'));if(await save({op:'profile',text:e.target.nick.value.trim()}))edit(false)}}>
    <input required name="nick" placeholder={t("nickname")} maxLength={32} defaultValue={state.name}/><button disabled={busy}>{t('save')}</button></form>:<button onClick={()=>edit(true)}>{t('edit')} ↗</button>}
  <Admin key={user.uid}/>
  <div className="tabs profileTabs">{['progress','badges','rewards'].map(id=>
    <button key={id} className={tab===id?'active':''} onClick={()=>go('profile',{tab:id})}>{t(id)}</button>)}</div>
  {tab==='badges'?<div className="events"><Badges/></div>:tab==='rewards'?<div className="events"><Rewards/></div>:<>
  <div className="row profileXP"><b>{t(lang)}</b><span>{t('totalXP')} · {xp}</span></div><div className="stats">{[[state.learned.length+'/'+words.length,t('learned')],[state.total?Math.round(100*state.correct/state.total)+'%':'—',t('accuracy')],[keys(state.mistakes).length+keys(state.grammarMistakes||{}).length,t('review')]].map(([n,t])=><div key={t}><strong>{n}</strong>{t}</div>)}</div>
  <Bar title={t("progress")} current={state.learned.length} total={words.length}/>
  <Bar title={t("patterns")} current={keys(state.grammarBest||{}).length} total={units.length}/>
  <h3>{t('recent')}</h3>
  {state.history.length===0&&<p className="muted">{t('noGames')}</p>}
  {state.history.map((r,i)=><div className="row review" key={i}><span>{t(r.mode)} <small>{r.mode==='builder'?units[r.course].name:topics[r.course]}</small></span><b>{r.score} / {r.total}{r.xp!=null&&' · +'+r.xp+' XP'}</b></div>)}
  </>}
  <div className="profileSettings"><Language profile/></div>
  <div className="row bottom"><button onClick={async()=>{await logout();go('home')}}>{t('logout')}</button><Pill onClick={()=>go('lessons')}>{t('lessons')}</Pill></div></>
}

export function Auth(){
  const [details,setDetails]=useState(null)
  const [mode,setMode]=useState('login'),[waiting,wait]=useState(false)
  const [error,setError]=useState(null)
  const {notify,t}=useStudy()
  if(!auth)return <h2>Sign-in is unavailable.</h2>
  const register=mode==='register',reset=mode==='reset'
  const label=t(register?'register':reset?'reset':'auth')
  function switchMode(next){setDetails(null);setError(null);notify('');setMode(next)}
  async function send(e){
    e.preventDefault()
    if(waiting)return
    const f=e.currentTarget,email=f.email.value.trim(),password=f.password?.value
    function fail(field,text){setError({field,text});f.elements.namedItem(field)?.focus()}
    notify('');setError(null)
    if(!email||!f.email.validity.valid)return fail('email',t('emailError'))
    if(!reset&&!password)return fail('password',t('password'))
    if(register&&password.length<6)return fail('password',t('pwError'))
    if(register)return setDetails({email,password})
    wait(true)
    try{
      if(reset){
        const result=await recovery({action:'challenge',email})
        if(!result.legacy)return setDetails({email,ids:result.ids})
      }
      await login(email,password,mode)
      if(reset)notify(t('sent'))
    }catch(e){
      const errors={
        'auth/email-already-in-use':['email',t('accountExists')],
        'auth/invalid-email':['email',t('emailError')],
        'auth/weak-password':['password',t('pwError')],
        'auth/invalid-credential':['password',t('invalidLogin')],
        'auth/too-many-requests':['email',t('tryLater')],
        'auth/network-request-failed':['email',t('network')]
      }
      fail(...(errors[e.code]||['email',t('tryLater')]))
    }finally{wait(false)}
  }
  const feedback=field=>error?.field===field&&<small className="fieldError" id="authError" role="alert">{error.text}</small>
  const attrs=field=>({'aria-invalid':error?.field===field,'aria-describedby':error?.field===field?'authError':undefined})
  if(details)return <Recovery details={details} exit={()=>switchMode('login')}/>
  return <><h2>{label}</h2>
    <form noValidate onSubmit={send} onInput={()=>setError(null)}>
    <label>{t("email")}<input required type="email" name="email" autoComplete="email" {...attrs('email')}/>{feedback('email')}</label>
    {!reset&&<label>{t("password")}<input key={mode} maxLength={register?128:undefined} required type="password" name="password" placeholder={t('password')} autoComplete={register?'new-password':'current-password'} {...attrs('password')}/>{feedback('password')}
    {register&&error?.field!=='password'&&<small>{t('pwError')}</small>}</label>}
    <Pill disabled={waiting}>{reset||register?t('continueReg'):label}</Pill></form>
    <div className="row bottom"><button disabled={waiting} onClick={()=>switchMode(mode==='login'?'register':'login')}>{t(mode==='login'?'register':'auth')}</button>{mode==='login'&&<button disabled={waiting} onClick={()=>switchMode('reset')}>{t('forgot')}</button>}</div></>
}
