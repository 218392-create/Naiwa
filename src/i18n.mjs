import {languages} from '../functions/courses.mjs'
import translations from './translations.json' with {type:'json'}
// Translation arrays follow the language order in courses.mjs.
export const {nativeNames,copy}=translations
export function translator(ui){
  const index=languages.indexOf(ui)
  return (key,arg='')=>(copy[key]?.[index]??key).replace('{lang}',arg)
}
