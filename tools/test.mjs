import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {change,fresh} from '../functions/logic.mjs'
const words=JSON.parse(readFileSync('functions/words.json'))
assert.equal(words.length,60)
for(const [i,w] of words.entries()){
  assert.equal(w.id,i)
  assert.equal(w.cn.split(w.zh).length,2)
  assert.ok(statSync('public/audio/'+i+'.wav').size>7000)
}
for(let course=0;course<6;course++){
 const entries=words.slice(course*10,course*10+10)
 for(const key of ['zh','en'])assert.equal(new Set(entries.map(w=>w[key])).size,10)
}
const answers=words.slice(0,10).map(w=>[w.id,w.id])
let s=fresh()
for(const mode of ['match','listen','fill']){
 s=change(s,{op:'round',course:0,answers,mode,score:999})
 assert.equal(s.history[0].score,10)
}
answers[0][1]=2
s=change(s,{op:'round',course:0,answers,mode:'match'})
assert.equal(s.history[0].score,9)
assert.equal(s.mistakes[0].count,1)
const review={op:'round',mode:'review',answers:[[0,0]]}
s=change(s,review)
assert.equal(s.mistakes[0].streak,1)
s=change(s,review)
assert.deepEqual(s.mistakes,{})
assert.equal(s.history.length,5)
assert.throws(()=>change(s,review))
assert.throws(()=>change(s,{op:'round',course:0,answers:Array(10).fill([0,0]),mode:'match'}))
for(const text of ['','note',null]){
 s=change(s,{op:'favorite',id:4,text})
 assert.equal(s.notes[4],text??undefined)
}
console.log('60 words, audio, all games, review, validation and favorites OK')
import {sentences,units} from '../functions/grammar.mjs'
assert.equal(units.length,6)
assert.equal(sentences.length,30)
for(const row of sentences){
  assert.ok(statSync('public/sentences/'+row.id+'.mp3').size>3000)
  assert.equal(new Set(row.parts).size,row.parts.length)
}
for(let course=0;course<6;course++){
  const answers=sentences.filter(q=>q.unit===course).map(q=>[q.id,q.parts.map((_,i)=>i)])
  const task={op:'round',mode:'builder',course,answers}
  const good=change(s,task)
  assert.equal(good.grammarBest[course],5)
  const [id,order]=answers[0]
  if(course===3){
    answers[0][1]=[1,0,2,3]
    assert.equal(change(s,task).history[0].score,5)
  }
  answers[0][1]=[...order].reverse()
  const wrong=change(good,task)
  assert.equal(wrong.history[0].score,4)
  assert.deepEqual(wrong.mistakes,s.mistakes)
  const retry={op:'round',mode:'grammarReview',answers:[[id,order]]}
  const first=change(wrong,retry)
  assert.equal(first.grammarMistakes[id].streak,1)
  assert.deepEqual(change(first,retry).grammarMistakes,{})
  assert.throws(()=>change(good,retry))
  answers[0][1]=order.map(()=>0)
  assert.throws(()=>change(s,task))
}
console.log('30 sentences, audio, alternative word order, scores and review OK')
