import {units, sentences, correctOrder} from './grammar.mjs'

export const languages = ['en','zh','ms','ko','ja']
export const wordCount = () => 60
export const pointsPerAnswer = 10

// Sentence boundaries are explicit. Tokens may include spaces (e.g. Malay negatives).
import content from './examples.json' with {type:'json'}
const {examples,extensions,patterns}=content
export const courses = {zh:{sentences,units:units.map((u,i)=>({...u,pattern:sentences[i*5].parts.join(' + ')})),correctOrder}}
for (const lang of Object.keys(examples)) {
  const rows = [...examples[lang],...extensions[lang]].map((s,id) => {
    const parts = s.split('|')
    return {id, parts, unit:Math.floor(id/5), en:sentences[id].en,
      text:parts.join(lang==='ja'?'':' ')+(id>=10&&id<15?(lang==='ja'?'？':'?'):lang==='ja'?'。':'.')}
  })
  courses[lang] = {
    sentences:rows,
    units:units.map((u,i)=>({...u,pattern:patterns[lang][i]??rows[i*5].parts.join(' + ')})),
    correctOrder:(id,order)=>order.length===rows[id].parts.length && order.every((v,i)=>v===i)
  }
}
