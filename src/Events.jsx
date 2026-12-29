import {useEffect,useRef,useState} from 'react'
import {useStudy,Icon,pad} from './shared'
import {submit} from './cloud'
import {calendar,modes,cupScore,cleared,prizes,badges,dailyBonus,cupBonus} from '../functions/events.mjs'
import {tone} from './Feedback'
import {Avatar,Mark,CupArt} from './EventArt'

function remaining(delta,t){
  const minutes=Math.max(0,Math.ceil(delta/60000))
  return t('endsIn',Math.floor(minutes/1440)+t('dayShort')+' '+pad(Math.floor(minutes/60)%24)+':'+pad(minutes%60))
}
function Ranking({joined,week,expanded}){
  const {t,user,arena}=useStudy()
  const [short,collapse]=useState(!expanded)
  useEffect(()=>{if(expanded)document.querySelector('.cupRanks')?.scrollIntoView({block:'center'})},[expanded])
  const [data,set]=useState(null),[attempt,retry]=useState(0)
  useEffect(()=>{
    let active=true
    set(null)
    submit({op:'standings'}).then(result=>{
      if(active)set(Array.isArray(result?.top)?result:false)
    },()=>{if(active)set(false)})
    return ()=>{active=false}
  },[attempt,joined,week,user.uid,arena.wearing])
  function row(p){
    return <li key={p.rank+':'+p.label} className={p.me?'isMe':''}>
      <b className={'place '+(p.rank<=3?'topPlace':'')}>{p.rank}</b>
      <Avatar prize={p.prize}/><span>{p.me?t('mine'):t('player')} <small>#{p.label}</small>
        {p.rank<=3&&p.score>0&&<b className="podium"><Mark name="badges"/>{t('podium'+p.rank)}</b>}</span>
      <strong>{p.score}</strong>
    </li>
  }
  return <section className="cupRanks">
    <div className="arenaLabel"><Mark name="leaderboard"/>{t('leaderboard')}
      {short?<button onClick={()=>collapse(false)}>{t('viewAll')} <Icon name="up"/></button>:
        <button disabled={data===null} onClick={()=>retry(attempt+1)}>{t('refresh')}</button>}
    </div>
    {!short&&<p>{t('podiumInfo')}</p>}
    {data===null?<p role="status">{t('wait')}</p>:data===false?
      <p role="alert">{t('boardFail')} <button className="again" onClick={()=>retry(attempt+1)}>{t('retry')}</button></p>:
      <>
        {data.demo&&<small>{t('samplePlayers')}</small>}
        {!data.count?<p>{t('noPlayers')}</p>:<>
          {!short&&<div className="rankSummary"><span>{t('players',data.count)}</span>
            {data.mine&&<strong>{t('yourRank')} #{data.mine.rank}</strong>}</div>}
          <ol>{data.top.slice(0,short?3:10).map(row)}
            {data.mine&&!data.top.slice(0,short?3:10).some(p=>p.me)&&row(data.mine)}
          </ol>
        </>}
        {!short&&!joined&&<p>{t('joinRank')}</p>}
      </>}
  </section>
}

function Challenges({now,cal,entry,expanded}){
  const {go,choose,t,lang,topics,units,arena,busy,save}=useStudy()
  const {week,mode,course,target}=cal
  const daily=arena.daily?.day===cal.day?arena.daily:null
  const scores=entry?.scores||{}
  const next=modes.find(m=>!scores[m])||'match'
  const [picks,setPicks]=useState({})
  function play(m,c){
    if(m==='builder')go('builder',{unit:c})
    else if(choose(c))go('play',{mode:m})
  }
  function list(m){return m==='builder'?units.map(u=>u.name):topics}
  function launch(m){play(m,picks[m]??0)}
  async function join(){
    if(await save({op:'joinCup',week}))tone('combo')
  }
  return <>
    <section className="cupBanner">
      <div>
        <div className="arenaLabel"><Mark name="time"/>{t('weekly')} · {remaining(cal.deadline-now,t)}</div>
        <h2>{t('cup')}</h2>
        <CupArt/>
        <p>{t('cupIntro')}</p>
        <div className="cupBonus"><Mark name={entry?.won?'badges':'rewards'}/>{t(entry?.won?'cupComplete':'cupGoal')} +{cupBonus} XP</div>
        <div className="entryActions">
          {entry?<><button className="pill" onClick={()=>launch(next)}>{t(entry.won?'again':'play')} <Icon name="next"/></button>
            <strong>{t('cupScore')} · {cupScore(entry)} / 350</strong></>:
            <><button className="pill" disabled={busy} onClick={join}>{t('joinCup')} <Icon name="next"/></button>
              <small>{t('anonymous')}</small></>}
        </div>
      </div>
    </section>
    {entry&&<section className="cupModes">
      <div className="arenaLabel"><Mark name="challenges"/>{t('cupGames')} · {t(lang)} <span>{cleared(entry)} / 4</span></div>
      <p>{t('cupRule')}</p>
      <div className="modeList">{modes.map(m=><div className="modeChoice" key={m}>
        <div><strong>{t(m)}</strong><small>{t('best')} · {scores[m]||0} / {m==='builder'?50:100}</small></div>
        <select aria-label={t(m)+' · '+t('topic')} value={picks[m]??0} onChange={e=>setPicks({...picks,[m]:Number(e.target.value)})}>
          {list(m).map((name,i)=><option key={i} value={i}>{name}</option>)}
        </select>
        <button aria-label={t('play')+' · '+t(m)} onClick={()=>launch(m)}><Icon name="next"/></button>
      </div>)}</div>
    </section>}
    <div className="cupSplit">
      <section className="daily">
        <div className="arenaLabel"><Mark name="daily"/>{t('daily')}<span>+{dailyBonus} XP</span></div>
        <h3>{t(mode)}</h3><strong>{t(lang)} · {list(mode)[course]}</strong>
        <p>{t('dailyGoal',target)}</p>
        <div className="goalProgress"><progress max={target} value={Math.min(target,daily?.best||0)}/>{Math.min(target,daily?.best||0)} / {target}</div>
        <div className="entryActions">
          <button className="pill" onClick={()=>play(mode,course)}>{t(daily?.won?'again':'goDaily')} <Icon name="next"/></button>
          {daily?.won&&<b className="collected"><Icon name="tick"/>{t('won')}</b>}
        </div>
        <small>{t('dailyReset')}</small>
      </section>
      <Ranking expanded={expanded} joined={!!entry} week={week}/>
    </div>
  </>
}
export function Badges(){
  const {arena,t}=useStudy()
  const earned=arena.earned||[]
  return <section className="trophyCase">
    <div className="arenaLabel"><Mark name="badges"/>{t('unlocked')} <span>{earned.length} / {badges.length}</span></div>
    {badges.map(id=><div className={'badgeItem '+(earned.includes(id)?'hasBadge':'')} key={id}>
      <div className="rosette"><Mark name={id}/></div>
      <div><strong>{t(id)}</strong><p>{t(id+'Info')}</p></div>
      <small>{t(earned.includes(id)?'unlocked':'locked')}</small>
    </div>)}
  </section>
}
export function Rewards(){
  const {t,arena,available,busy,save}=useStudy()
  const [selected,select]=useState('classic')
  const modal=useRef(null)
  async function usePrize(id,buy=false){
    if(await save({op:buy?'redeem':'equip',prize:id}))tone('hit')
  }
  return <>
    <div className="wallet"><div><small>{t('available')}</small><strong>{available} XP</strong></div><p>{t('closet')}</p></div>
    <div className="prizeList">{Object.entries(prizes).map(([id,cost])=>{
      const wearing=(arena.wearing||'classic')===id,owned=!cost||arena.owned?.includes(id)
      const short=!owned&&cost>available
      return <div className="prize" key={id}>
        <Avatar prize={id}/><div><strong>{t(id)}</strong><small>{owned?t('unlocked'):cost+' XP'}</small></div>
        <button className={wearing?'selectedPrize':short?'lockedPrize':'pill'} disabled={busy||wearing||short}
          onClick={()=>{if(owned)usePrize(id);else{select(id);modal.current.showModal()}}}>
          {wearing&&<Icon name="tick"/>}{wearing?t('wearing'):owned?t('equip'):short?t('needXP',cost-available):t('redeem')}
        </button>
      </div>
    })}</div>
    <dialog ref={modal} className="languageDialog prizeDialog" aria-labelledby="prize-name">
      <section><Avatar prize={selected}/><h3 id="prize-name">{t(selected)}</h3><p>{t('buyPrize',prizes[selected])}</p>
        <form method="dialog" className="row">
          <button autoFocus>{t('cancel')}</button>
          <button type="button" className="pill" disabled={busy||available<prizes[selected]}
            onClick={()=>{modal.current.close();usePrize(selected,true)}}>{t('redeem')}</button>
        </form>
      </section>
    </dialog>
  </>
}
export function Events({tab='challenges'}){
  const {arena,t,xp}=useStudy()
  useEffect(()=>{
    if(tab==='daily')document.querySelector('.daily')?.scrollIntoView({block:'center'})
  },[tab])
  const [now,tick]=useState(Date.now)
  useEffect(()=>{
    const timer=setInterval(()=>tick(Date.now()),10000)
    return ()=>clearInterval(timer)
  },[])
  const cal=calendar(now),entry=arena.entry?.week===cal.week?arena.entry:null
  return <>
    <div className="eventHead">
      <h2>{t('events')}</h2>
      <span className="xpTotal" title={t('totalXP')}><Icon name="bolt"/>{xp} XP</span>
    </div>
    <Challenges now={now} cal={cal} entry={entry} expanded={tab==='leaderboard'}/>
  </>
}
