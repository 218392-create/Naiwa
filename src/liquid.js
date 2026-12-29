// Sample each contour separately so counters (A, D, R) stay open.
const contours = new Map()
function outline(d){
  if(contours.has(d))return contours.get(d)
  const probe=document.createElementNS('http://www.w3.org/2000/svg','path')
  const rings=d.match(/M[^Z]+Z/g).map(part=>{
    probe.setAttribute('d',part)
    const length=probe.getTotalLength(), steps=Math.ceil(length/1.35)
    return Array.from({length:steps},(_,i)=>probe.getPointAtLength(length*i/steps))
  })
  contours.set(d,rings)
  return rings
}

function liquidTitle(box){
  const svg=box.querySelector('svg')
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const letters=Array.from(svg.querySelectorAll('path'),path=>({
    path,d:path.getAttribute('d'),transform:path.getAttribute('transform'),
    left:path.transform.baseVal.getItem(0).matrix.e,active:false
  }))
  function restore(g){
    if(!g.active)return
    g.path.setAttribute('d',g.d)
    g.path.setAttribute('transform',g.transform)
    g.active=false
  }

  const events=new AbortController()
  const options={signal:events.signal}
  const hand=document.createElement('span')
  hand.className='peek-hand'
  hand.innerHTML='<i></i><i></i><i></i>'
  hand.setAttribute('aria-hidden','true')
  box.append(hand)
  let nextWave=0
  function wave(left){
    if(motion.matches||performance.now()<nextWave)return
    hand.style.left=(box.clientWidth<760?7:left)+'%'
    hand.classList.add('wave')
    nextWave=performance.now()+6000
  }
  hand.onanimationend=()=>hand.classList.remove('wave')

  // Each pair has a fixed hiding spot so pupils can track the pointer independently.
  const spots=[[.052,.67,-9,.88],[.21,.26,6,1.15],[.40,.71,-6,1],
               [.51,.31,9,.83],[.665,.68,-8,1.13],[.82,.36,5,1],[.947,.76,-9,.87]]
  const frogs=spots.map(([u,v,angle,size],i)=>{
    const eye=document.createElement('span')
    eye.className='lurker'
    eye.setAttribute('aria-hidden','true')
    eye.style.cssText=`left:${u*100}%;top:${v*100}%;--tilt:${angle}deg;--size:${size}`
    eye.innerHTML='<i class="iris"><b></b></i>'.repeat(2)
    box.append(eye)
    return {eye,u,v,i,shy:false}
  })
  function watch(e){
    const rect=box.getBoundingClientRect()
    const cx=e?e.clientX-rect.left:rect.width*.55
    const cy=e?e.clientY-rect.top:-rect.height*.32
    const unit=Math.max(16,Math.min(rect.width*.032,rect.height*.15))
    const nearby=cy>-rect.height*.18 && cy<rect.height*1.18
    for(const f of frogs){
      const dx=cx-rect.width*f.u,dy=cy-rect.height*f.v
      f.dist=Math.hypot(dx,dy)
      const k=26/Math.max(f.dist,unit)
      f.eye.style.setProperty('--px',dx*k+'%')
      f.eye.style.setProperty('--py',dy*k+'%')
      const shy=f.dist<unit*(f.shy?2.25:1.6)
      if(shy&&!f.shy)wave(f.u<.32?37:19)
      f.shy=shy
    }
    const awake=nearby?frogs.filter(f=>!f.shy).sort((a,b)=>a.dist-b.dist)
      .slice(0,rect.width<650?2:3):[frogs[1],frogs[4]]
    for(const f of frogs){
      f.eye.classList.toggle('awake',awake.includes(f)||f.shy)
      f.eye.classList.toggle('blink',f.shy||!!f.blinking)
    }
  }
  watch()
  let turn=0
  const blinkTimer=setInterval(()=>{
    if(document.hidden||motion.matches)return
    const visible=frogs.filter(f=>!f.shy&&f.eye.classList.contains('awake'))
    const f=visible[turn++%visible.length]
    if(!f)return
    f.blinking=true
    f.eye.classList.add('blink')
    setTimeout(()=>{
      f.blinking=false
      if(!f.shy)f.eye.classList.remove('blink')
    },135)
    if(turn%6===2)wave(turn%12===2?37:19)
  },1750)
  document.addEventListener('pointermove',watch,options)
  document.addEventListener('pointerdown',watch,options)
  document.addEventListener('pointerup',e=>{if(e.pointerType==='touch')watch()},options)
  window.addEventListener('resize',()=>{release();watch()},options)
  box.dispose=()=>{
    events.abort()
    clearInterval(blinkTimer)
    cancelAnimationFrame(frame)
  }

  // A radial wave travels out through the glyphs and a short ink bridge
  // joins the closest strokes. Mask the glints to the ink silhouette.
  svg.insertAdjacentHTML('beforeend',`
    <ellipse id="pool" rx="0" ry="0"/>
    <mask id="inkMask" mask-type="alpha"><use href="#letters"/><use href="#pool"/></mask>
    <g mask="url(#inkMask)" fill="none" stroke-linecap="round" stroke="#fbfff6">
      <g id="waves"></g>
    </g>`)
  const pool=svg.querySelector('#pool'),waves=svg.querySelector('#waves')
  const rings=[0,1,2].map(()=>{
    const arc=document.createElementNS(svg.namespaceURI,'circle')
    arc.setAttribute('stroke-dasharray','0.17 0.09 0.03 0.18 0.24 0.29')
    arc.setAttribute('pathLength','1')
    waves.append(arc)
    return arc
  })
  let born=0,disturbed=0
  let tx=0,ty=0,x=0,y=0,amount=0,velocity=0,inside=false,frame=0,last=0
  function render(now){
    frame=0
    if(!box.isConnected)return
    const dt=Math.min((now-last)/1000,0.032)
    last=now
    // Spring the surface outwards, then let it rebound when released.
    const target=inside?1:0
    for(let i=0;i<4;i++){
      velocity+=((target-amount)*470-velocity*28)*dt/4
      amount+=velocity*dt/4
    }
    const follow=1-Math.exp(-dt*23)
    x+=(tx-x)*follow
    y+=(ty-y)*follow
    const moving=Math.abs(target-amount)+Math.abs(velocity)>.004 || Math.hypot(tx-x,ty-y)>.1
    const age=(now-born)/1000
    const quiet=(now-disturbed)/1000
    if(motion.matches||(!inside&&!moving)){
      amount=velocity=0
      letters.forEach(restore)
      pool.setAttribute('rx',0)
      waves.setAttribute('opacity',0)
      return
    }
    const {width,height}=box.getBoundingClientRect()
    const sx=width/svg.viewBox.baseVal.width,sy=height/200
    const radius=Math.min(width*.15,height*.68)
    const drag=Math.min(.48,radius*.22/(Math.hypot(tx-x,ty-y)||1))
    const pullX=(tx-x)*drag,pullY=(ty-y)*drag
    const strength=Math.max(0,amount)
    const size=radius*.265*strength
    pool.setAttribute('cx',x/sx)
    pool.setAttribute('cy',y/sy)
    pool.setAttribute('rx',Math.max(0,Math.min(size,x,width-x))/sx)
    pool.setAttribute('ry',Math.max(0,Math.min(size*.82,y,height-y))/sy)
    waves.setAttribute('transform',`translate(${x/sx} ${y/sy}) scale(${1/sx} ${1/sy})`)
    const wavePower=Math.exp(-quiet*2.8)
    waves.setAttribute('opacity',strength*wavePower)
    rings.forEach((arc,i)=>{
      const phase=(age*1.4+i/3)%1
      arc.setAttribute('r',radius*(.07+.89*phase))
      arc.setAttribute('opacity',.72*Math.sin(phase*Math.PI)*(1-phase))
      arc.setAttribute('stroke-width',Math.max(1,radius*.013)*(1-phase*.6))
      arc.setAttribute('transform',`rotate(${i*87+phase*46})`)
    })
    for(const g of letters){
      if(x+radius<g.left*sx || x-radius>(g.left+102)*sx){restore(g);continue}
      if(!g.active){
        g.path.removeAttribute('transform')
        g.active=true
      }
      // Shared screen-space displacement keeps adjacent letters flowing together.
      const warped=outline(g.d).map(ring=>{
        let line='M'
        for(const p of ring){
          const ax=(p.x+g.left)*sx,ay=p.y*sy
          const dx=ax-x,dy=ay-y
          const r=Math.sqrt(dx*dx+dy*dy)/radius
          const falloff=Math.max(0,1-r*r)
          const ripple=Math.sin(18*r-26*age)*.20*wavePower
          const f=amount*falloff**2*(.68*falloff+ripple)
          const edge=Math.min(1,ax/(radius*.45),(width-ax)/(radius*.45))
          const px=ax+(dx+pullX*1.6)*f*edge
          const py=ay+(dy+pullY*1.6)*f*.65
          line+=(px/sx).toFixed(2)+' '+(py/sy).toFixed(2)+' '
        }
        return line+'Z'
      }).join('')
      g.path.setAttribute('d',warped)
    }
    if(moving||quiet<1.25)frame=requestAnimationFrame(render)
    else waves.setAttribute('opacity',0)
  }
  function schedule(){
    if(frame)return
    last=performance.now()
    frame=requestAnimationFrame(render)
  }
  function move(e){
    if(motion.matches)return
    const rect=box.getBoundingClientRect()
    if(!inside)born=performance.now()
    disturbed=performance.now()
    tx=e.clientX-rect.left
    ty=e.clientY-rect.top
    if(!inside){x=tx;y=ty}
    inside=true
    schedule()
  }
  function release(){
    inside=false
    schedule()
  }
  box.addEventListener('pointerenter',move)
  box.addEventListener('pointermove',move)
  box.addEventListener('pointerleave',release)
  box.addEventListener('pointercancel',release)
  box.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')release()})
}
export {liquidTitle}
