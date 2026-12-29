import {useRef} from 'react'
import {languages} from '../functions/courses.mjs'
import {nativeNames} from './i18n.mjs'
import {Icon,useStudy} from './shared'

export function Language({profile=false}){
  const {ui,lang,t,switchLanguage,busy}=useStudy()
  const dialog=useRef(null)
  function apply(e){
    e.preventDefault()
    const {display,course}=e.currentTarget.elements
    dialog.current.close()
    switchLanguage(course.value,display.value)
  }
  return <>
    <button className="language target" aria-haspopup="dialog" aria-label={t('settings')+' · '+t(lang)}
      disabled={busy} onClick={()=>{dialog.current.querySelector('form').reset();dialog.current.showModal()}}>
      <Icon name="globe"/><span>{profile?t('settings'):nativeNames[ui]+' → '+t(lang)}</span><Icon name="down"/>
    </button>
    <dialog className="languageDialog" ref={dialog} aria-label={t('settings')}
      onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
      <section>
        <div className="row"><h2>{t('settings')}</h2>
          <button className="dismiss" aria-label={t('close')} onClick={()=>dialog.current.close()}>×</button>
        </div>
        <form key={ui+lang} onSubmit={apply}>
          {['display','course'].map((name,i)=><label key={name}>{t(i?'wantLearn':'speak')}
            <select name={name} defaultValue={i?lang:ui}>
              {languages.map(id=><option key={id} value={id}>{nativeNames[id]}{t(id)!==nativeNames[id]?' · '+t(id):''}</option>)}
            </select>
          </label>)}
          <button className="pill" disabled={busy}>{t('save')} <Icon name="next"/></button>
        </form>
      </section>
    </dialog>
  </>
}
