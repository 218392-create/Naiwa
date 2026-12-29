// Each row describes the same concept across all courses. A tilde marks the gap.
import mandarin from '../functions/words.json' with {type:'json'}
import {courses} from '../functions/courses.mjs'
import vocabulary from './vocabulary.json' with {type:'json'}
const {rows}=vocabulary
export const packs = {zh:mandarin.map(w=>{
  // The weekday pun in the original Tuesday example does not translate to the other number drills.
  const example=w.id===31?vocabulary.numberExample:w.cn
  return {term:w.zh,example,gap:example.replace(w.zh,'____'),reading:w.py}
})}
for(const [index,lang] of ['en','ms','ko','ja'].entries()){
  packs[lang]=rows.map(row=>{
    const [term,template,form=term]=row[index].split('|')
    return {term,form,example:template.replace('~',form),gap:template.replace('~','____')}
  })
}
export function clipPath(lang,id,sentence=false){
  if(lang==='zh')return sentence?'/sentences/'+id+'.mp3':'/audio/'+id+'.wav'
  return '/speech/'+lang+'/'+(sentence?'s':'w')+id+'.mp3'
}
export function lexicon(lang,ui){
  const hint=lang!==ui?ui:lang==='en'?'zh':'en'
  const words=packs[lang].map((w,id)=>{
    const ref=packs[hint][id]
    return {id,...w,meaning:ref.term,translation:ref.example}
  })
  const course=courses[lang]
  const sentences=course.sentences.map(row=>({...row,
    en:courses[hint].sentences[row.id].text}))
  return {...course,words,sentences,hint}
}
