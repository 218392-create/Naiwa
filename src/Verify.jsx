import {useEffect,useState,useRef} from 'react'
import {sendEmailVerification} from 'firebase/auth'
import {auth,logout} from './cloud'
import {useStudy,Pill} from './shared'

const attempts=new Map()
function last(key){
  try{return Number(localStorage.getItem(key))||attempts.get(key)||0}
  catch{return attempts.get(key)||0}
}
export function Verify({account}){
  const {t,ui}=useStudy()
  const key='naiwa.verify.'+account.uid
  const [note,setNote]=useState('verificationSent')
  const [busy,setBusy]=useState(false)
  const [now,tick]=useState(Date.now)
  const lock=useRef(false)
  const remaining=Math.max(0,Math.ceil((last(key)+60000-now)/1000))
  async function perform(send){
    if(lock.current||auth.currentUser!==account)return
    lock.current=true
    setBusy(true)
    try{
      await account.reload()
      if(account.emailVerified){
        await account.getIdToken(true)
        window.location.reload()
        return
      }
      if(!send)return setNote('verifyPending')
      if(Date.now()-last(key)<60000)return
      auth.languageCode=ui==='zh'?'zh-CN':ui
      await sendEmailVerification(account)
      const time=Date.now()
      attempts.set(key,time)
      try{localStorage.setItem(key,String(time))}catch{/* in-memory cooldown */}
      tick(time)
      setNote('verificationSent')
    }catch(e){setNote(e.code==='auth/too-many-requests'?'tryLater':'verifyFailed')}
    finally{lock.current=false;setBusy(false)}
  }
  useEffect(()=>{
    if(!last(key))perform(true)
    const timer=setInterval(()=>tick(Date.now()),1000)
    return ()=>clearInterval(timer)
  },[key])
  return <div className="verifyPanel">
    <h2>{t('verifyTitle')}</h2>
    <b>{account.email}</b>
    <p role="status">{t(note)}</p>
    <p>{t('verifySteps')}</p>
    <Pill disabled={busy} onClick={()=>perform(false)}>{t('checkVerify')}</Pill>
    <button disabled={busy||remaining>0} onClick={()=>perform(true)}>{t('sendVerify')}{remaining>0?' ('+remaining+'s)':''}</button>
    <button onClick={logout}>{t('logout')}</button>
  </div>
}
