import {useState} from 'react'
import {useStudy,Pill} from './shared'
import {login,recovery} from './cloud'
import './recovery.css'

export function Recovery({details,exit}){
  const {t,notify}=useStudy()
  const [ids,select]=useState(details.ids||['','',''])
  const [error,fail]=useState('')
  const [busy,wait]=useState(false)
  const choosing=!details.ids
  async function send(e){
    e.preventDefault()
    if(busy)return
    const data=new FormData(e.currentTarget)
    const answers=data.getAll('answer').map(v=>v.normalize('NFKC').trim().replace(/\s+/gu,' ').toLowerCase())
    if(ids.includes('')||answers.includes('')||new Set(answers).size<2)return fail('answerHint')
    fail('')
    wait(true)
    try{
      const {email,password}=details
      if(choosing){
        await recovery({...details,action:password?'register':'enroll',ids:ids.map(Number),answers})
        if(!password)return exit()
        try{await login(email,password,'login')}catch{exit();notify(t('auth'))}
      }else{
        await recovery({action:'answers',email,answers})
        await login(email,null,'reset')
        exit()
        notify(t('sent'))
      }
    }catch(err){
      fail(err.code==='functions/already-exists'?'accountExists':
        err.code==='functions/permission-denied'?'badRecovery':'tryLater')
    }finally{wait(false)}
  }
  return <section className="recovery">
    <h2>{t('securityQs')}</h2>
    <form noValidate onSubmit={send} onInput={()=>fail('')}>
      <fieldset disabled={busy}>
        <p>{details.password?'2 / 2 · ':''}{details.email}</p>
        <p>{t(choosing?'answerHint':'answerLock')}</p>
        {ids.map((id,i)=><div className="question" key={i}>
          {choosing&&<select required aria-label={t('securityQs')+' '+(i+1)} value={id} onChange={e=>{
            select(ids.map((v,j)=>j===i?e.target.value:v))
            e.target.parentElement.querySelector('input').value=''
          }}>
            <option value="" disabled>{i+1} · {t('chooseQ')}</option>
            {Array.from({length:10},(_,n)=><option key={n} value={n} disabled={ids.includes(String(n))&&String(n)!==id}>{t('sq'+n)}</option>)}
          </select>}
          <label>{choosing?t('yourAnswer'):t('sq'+id)}
            <input name="answer" required type="password" autoComplete="off" maxLength={100}/>
          </label>
        </div>)}
      </fieldset>
      {error&&<p role="alert" className="fieldError">{t(error)}</p>}
      <Pill disabled={busy}>{busy?'…':t(details.password?'register':choosing?'save':'send')}</Pill>
    </form>
    {(!choosing||details.password)&&<button disabled={busy} onClick={exit}>{t('auth')}</button>}
  </section>
}
