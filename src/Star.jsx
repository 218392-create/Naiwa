import {useStudy,Icon} from './shared'

export function Star({id}){
  const {t,save,state,busy}=useStudy(),on=id in state.notes
  return <button className={'star '+(on?'on':'')} aria-label={on?t('remove'):t('add')} disabled={busy} onClick={()=>save({op:'favorite',id,text:on?null:''})}><Icon name="heart"/></button>
}
