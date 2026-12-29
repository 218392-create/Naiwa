import assert from 'node:assert/strict'
import {change,fresh} from '../functions/logic.mjs'
import {calendar,badges,modes,cupScore,balance,standings,dailyBonus,cupBonus} from '../functions/events.mjs'
import {courses} from '../functions/courses.mjs'

const monday=Date.parse('2026-12-21T00:00:00+08:00')
const {week,deadline}=calendar(monday)
assert.equal(calendar(monday-1).deadline,monday)
assert.equal(calendar(monday+86400000-1).day,week)
assert.equal(deadline,monday+7*86400000)
function play(root,time,mode,course=0,lang='en',fail=false){
  const grammar=mode==='builder'
  const size=grammar?5:10
  const answers=Array.from({length:size},(_,i)=>{
    const id=course*size+i
    const correct=grammar?courses[lang].sentences[id].parts.map((_,j)=>j):id
    return [id,!fail?correct:grammar?correct.reverse():course*size+(i+1)%size]
  })
  return change(root,{op:'round',mode,course,answers,lang,xp:999,score:999,cupBonus:500},time)
}
const join={op:'joinCup',week}
assert.throws(()=>change(fresh(),join,deadline))
let state=change(fresh(),join,monday)
for(const mode of modes)state=play(state,monday,mode,0,'en',true)
assert.equal(cupScore(state.arena.entry),0)
assert.equal(state.arena.entry.won,undefined)
for(const mode of modes)state=play(state,monday,mode)
assert.equal(state.tracks.en.history[0].cupBonus,cupBonus)
assert.equal(cupScore(state.arena.entry),350)
assert.ok(state.arena.earned.includes('tenStreak'))
state=change(state,join,monday)
state=play(state,monday,'match',0,'ko',true)
assert.equal(cupScore(state.arena.entry),350)
assert.equal(state.tracks.ko.history[0].cupBonus,undefined)
assert.equal(state.tracks.ko.history[0].xp,0)
const next=change(state,{...join,week:week+7},deadline)
assert.equal(cupScore(next.arena.entry),0)
assert.equal(next.xp,state.xp)
for(let i=0;i<24;i++){
  const time=monday+i*86400000
  const {mode,course}=calendar(time)
  const before=state.arena.daily?.day===calendar(time).day&&state.arena.daily.won
  state=play(state,time,mode,course,'ms')
  assert.equal(state.tracks.ms.history[0].dailyBonus,before?undefined:dailyBonus)
  state=play(state,time,mode,course,'ja')
  assert.equal(state.tracks.ja.history[0].dailyBonus,undefined)
}
assert.deepEqual(state.arena.earned.sort(),[...badges].sort())
const buy={op:'redeem',prize:'royal',cost:0}
assert.throws(()=>change(fresh(),buy))
assert.throws(()=>change(state,{op:'equip',prize:'royal'}))
assert.throws(()=>change(state,{...buy,prize:'constructor'}))
const owned=change(change(state,buy),buy)
assert.equal(owned.xp,state.xp)
assert.equal(balance(owned),state.xp-150)
assert.equal(owned.arena.wearing,'royal')
assert.equal(change(owned,{op:'equip',prize:'classic'}).arena.wearing,'classic')
const players=Array.from({length:12},(_,i)=>({label:String(i),score:i===0?110:120-10*i,id:'secret'+i}))
const board=standings(players,'secret11')
assert.equal(board.top.length,10)
assert.deepEqual(board.top.slice(0,3).map(r=>r.rank),[1,1,3])
assert.equal(board.mine.rank,12)
assert.ok(!JSON.stringify(board).includes('secret'))
assert.deepEqual(standings([],'new'),{mine:null,top:[],count:0})
console.log('PASS cup scoring, weekly resets, 24 daily challenges, badges, prize balance and anonymous tied ranks')
