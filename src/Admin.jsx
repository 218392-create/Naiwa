import {useEffect,useState} from 'react'
import {submit} from './cloud'
import {useStudy,Icon} from './shared'
import './admin.css'

const request=action=>submit({op:'admin',action})

export function Admin(){
  const {t}=useStudy()
  const [access,setAccess]=useState('loading'),[open,show]=useState(false)
  const [attempt,retry]=useState(0)
  useEffect(()=>{
    let active=true
    request('access').then(r=>{if(active)setAccess(r.access)}).catch(()=>{if(active)setAccess('error')})
    return ()=>{active=false}
  },[attempt])
  if(access==='error')return <button onClick={()=>retry(n=>n+1)}>{t('retryRole')}</button>
  if(access!=='admin')return null
  return <div className="adminBlock">
    <button className="adminEntry" aria-expanded={open} onClick={()=>show(!open)}>
      <span>{t('adminRole')}</span>{t('adminPanel')}<Icon name="down"/>
    </button>
    {open&&<Dashboard onDenied={()=>setAccess('student')}/>}
  </div>
}

function Dashboard({onDenied}){
  const {t,ui}=useStudy()
  const [data,set]=useState(null),[failed,fail]=useState(false),[revision,reload]=useState(0)
  useEffect(()=>{
    let active=true
    request('stats').then(result=>{if(active)set(result)}).catch(e=>{
      if(!active)return
      if(e.code==='functions/permission-denied')onDenied()
      else fail(true)
    })
    return ()=>{active=false}
  },[revision])
  const modes=data?Object.entries(data.counts).sort((a,b)=>b[1]-a[1]):[]
  return <section className="adminStats" aria-label={t('adminPanel')}>
    <div className="row">
      <strong>{t('readOnly')}</strong>
      <button disabled={!data&&!failed} onClick={()=>{set(null);fail(false);reload(n=>n+1)}}>{t('refresh')} ↻</button>
    </div>
    {failed?<p role="alert">{t('tryLater')}</p>:!data?<p role="status">{t('wait')}</p>:<>
      <dl>{['accounts','games','active','requests'].map(key=>
        <div key={key}><dt>{t('stat_'+key)}</dt><dd>{data[key].toLocaleString(ui)}</dd></div>)}</dl>
      <h3>{t('byGame')}</h3>
      {modes.map(([mode,n])=><div className="modeStat" key={mode}>
        <div className="row"><span>{t(mode)}</span><b>{n} · {data.games?Math.round(n*100/data.games):0}%</b></div>
        <progress max={data.games||1} value={n}/>
      </div>)}
      <small>{t('statsNote')}</small>
      <small className="checkedAt">{t('statsOK')} · {new Date(data.asOf).toLocaleString(ui,{timeZone:'Asia/Kuala_Lumpur'})} MYT</small>
    </>}
  </section>
}
