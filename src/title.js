export function title(){
  const letters={
    W:[102,'M0 0H31V110L43 0H59L71 110V0H102V200H63L51 118L39 200H0Z'],
    A:[86,'M0 200L18 0H68L86 200H51L49 163H37L35 200ZM38 127H48L43 48Z'],
    N:[81,'M0 200V0H33L51 95V0H81V200H49L30 104V200Z'],
    I:[35,'M0 0H35V200H0Z']
  }
  let x=0
  const paths=[...'NAIWA'].map(c=>{
    const [width,d]=letters[c], path=`<path fill-rule="evenodd" transform="translate(${x})" d="${d}"/>`
    x+=width+4
    return path
  }).join('')
  return `<div class="title"><svg role="img" aria-label="Naiwa" viewBox="0 0 ${x-4} 200" preserveAspectRatio="none">
  <g id="letters">${paths}</g></svg></div>`
}

