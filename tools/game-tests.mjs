import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {change,fresh} from '../functions/logic.mjs'
import {languages,courses,pointsPerAnswer,wordCount} from '../functions/courses.mjs'
import {lexicon,clipPath} from '../src/lexicon.mjs'
import {copy} from '../src/i18n.mjs'
import {calendar,dailyBonus} from '../functions/events.mjs'

for(const [key,values] of Object.entries(copy)){
  assert.equal(values.length,languages.length,key)
  assert.ok(values.every(Boolean),key)
}
for(const ui of ['ms','ja','ko']){
  const pack=lexicon('zh',ui),english=lexicon('zh','en')
  for(const [id,w] of pack.words.entries()){
    if(id<30)continue
    assert.notEqual(w.meaning,english.words[id].meaning)
    assert.notEqual(w.translation,english.words[id].translation)
  }
  for(const row of pack.sentences.slice(10))assert.notEqual(row.en,english.sentences[row.id].en)
}
let rounds=0
for(const lang of languages){
  for(const ui of languages){
    const pack=lexicon(lang,ui)
    assert.equal(pack.words.length,60)
    assert.equal(wordCount(lang),60)
    assert.equal(pack.sentences.length,30)
    assert.equal(pack.units.length,6)
    for(let i=0;i<pack.words.length;i+=10){
      const topic=pack.words.slice(i,i+10)
      for(const field of ['term','meaning'])assert.equal(new Set(topic.map(w=>w[field])).size,10,lang+ui+i+field)
      for(const w of topic){
        assert.equal(w.gap.replace('____',w.form??w.term),w.example)
        assert.ok(w.meaning&&w.translation)
      }
    }
  }
  const {sentences}=courses[lang]
  for(const grammar of [false,true]){
    const n=grammar?sentences.length:wordCount(lang)
    for(let i=0;i<n;i++){
      const path=clipPath(lang,i,grammar)
      if(lang!=='zh')assert.equal(path,'/speech/'+lang+'/'+(grammar?'s':'w')+i+'.mp3')
      const file=readFileSync('public'+path)
      assert.ok(file.length>3000)
      if(file.subarray(0,4).toString()==='RIFF')assert.ok(file.subarray(44).some(v=>v!==0))
    }
    const size=grammar?5:10
    for(let course=0;course<n/size;course++){
      for(const mode of grammar?['builder']:['listen','match','fill']){
        const answers=Array.from({length:size},(_,i)=>{
          const q=course*size+i
          return [q,grammar?sentences[q].parts.map((_,i)=>i):q]
        })
        const task={lang,op:'round',mode,course,answers,xp:12345,score:0}
        const read=s=>lang==='zh'?s:s.tracks[lang]
        const now=Date.UTC(2026,11,15)
        const today=calendar(now)
        const bonus=mode===today.mode&&course===today.course?dailyBonus:0
        const good=change(fresh(),task,now)
        assert.equal(good.xp,size*pointsPerAnswer+bonus)
        assert.equal(read(good).history[0].best,size)
        const [id,answer]=answers[1]
        answers[1]=[id,grammar?[...answer].reverse():id+1]
        const bad=change(good,task,now)
        assert.equal(read(bad).history[0].score,size-1)
        assert.equal(read(bad).history[0].best,size-2)
        assert.equal(bad.xp,(size*2-1)*pointsPerAnswer+bonus)
        const review={lang,op:'round',mode:grammar?'grammarReview':'review',answers:[[id,answer]]}
        const cleared=change(change(bad,review),review)
        assert.throws(()=>change(cleared,review))
        if(lang!=='zh')assert.deepEqual(cleared.history,[])
        rounds+=4
      }
    }
  }
}
let s=change(fresh(),{op:'favorite',text:'old note',id:1})
for(const lang of languages.filter(l=>l!=='zh')){
  s=change(s,{op:'favorite',text:lang,id:1,lang})
  s=change(s,{op:'progress',lang,id:59})
  assert.equal(s.tracks[lang].cursor,0)
  assert.equal(s.tracks[lang].notes[1],lang)
  assert.throws(()=>change(s,{op:'progress',lang,id:60}))
}
assert.deepEqual(s.learned,[])
assert.equal(s.notes[1],'old note')
assert.throws(()=>change(s,{op:'progress',lang:'unknown',id:1}))
console.log('PASS',rounds,'scored practice and review rounds, 25 language pairs, isolated progress, notes and 450 audio assets')
