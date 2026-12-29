const star='M0 -16 Q2 -3 14 0 Q2 3 0 16 Q-2 3 -14 0 Q-2 -3 0 -16Z'
const paths={
  challenges:'M7 4h10v6a5 5 0 0 1-10 0z M7 6H3v2a5 5 0 0 0 5 5m9-7h4v2a5 5 0 0 1-5 5m-4 2v5m-5 0h10',
  leaderboard:'M3 20V9h6v11M9 20V4h6v16m0-7h6v7H3',
  badges:'M18 9a6 6 0 1 1-12 0 6 6 0 0 1 12 0M8 14 6 22l6-3 6 3-2-8',
  rewards:'M4 12h16v9H4zM2 8h20v4H2zm10 0v13m0-13Q3 8 6 4q3-4 6 4 3-8 6-4 3 4-6 4',
  daily:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  time:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  debut:'M5 21V3m0 1c6-5 9 5 15 0v10c-7 4-10-5-15 0',
  ace:'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
  tenStreak:'M14 2 4 14h7l-1 8 10-12h-7Z'
}
export function Mark({name}){
  return <svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none">
    <path d={paths[name==='cupWin'?'challenges':name==='dailyWin'?'daily':name]}/>
  </svg>
}
export function Avatar({prize='classic'}){
  return <svg viewBox="0 0 100 100" className="cupAvatar" aria-hidden="true" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
    <image href="/naiwa.png" x="-67" y={prize==='classic'?6:13} width="234" height="156"/>
    {prize==='scout'&&<g transform="rotate(-10 50 24)">
      <path d="M24 28Q27 4 51 6Q72 6 77 30Z" fill="var(--paper)"/>
      <path d="M22 26Q39 19 77 26L86 34Q47 29 22 34Z" fill="var(--green)"/>
    </g>}
    {prize==='starKid'&&<g fill="var(--ink)">
      <path d="M6 36h88l-5 16q-17 13-32-3l-4-8h-6l-4 8Q28 65 11 52Z"/>
      <path d="m20 47 6-6m39 6 6-6" stroke="white"/>
    </g>}
    {prize==='royal'&&<path fill="var(--yellow)" d="M30 32 24 11 39 20 50 4 61 20 76 11 70 32Z"/>}
  </svg>
}
export function CupArt(){
  return <div className="cupArt" aria-hidden="true">
    <img src="/naiwa.png" alt=""/>
    <svg className="sparkles" viewBox="0 0 400 267" stroke="var(--ink)" strokeWidth="3" fill="var(--paper)">
      <path d={star} transform="translate(67 91) scale(1.1)"/>
      <path d={star} transform="translate(328 75) scale(1.4)"/>
      <path d={star} transform="translate(300 36) scale(.62)" fill="var(--ink)"/>
      <path d={star} transform="translate(93 53) scale(.62)" fill="var(--ink)"/>
    </svg>
  </div>
}
