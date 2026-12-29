const assert=require('node:assert/strict')
const {parse,messages}=require('../functions/tutor.cjs')
const input={stage:'attempt',lang:'ja',ui:'ms',question:'Help',focus:{mode:'builder',options:'a / b',picked:'b',answer:'private key',email:'secret'}}
for(const patch of [{question:' '},{question:'a'.repeat(401)},{lang:'unknown'},{history:['a']},{focus:{prompt:123}},{stage:'admin'}]){
  assert.throws(()=>parse({...input,...patch}),{code:'invalid-argument'})
}
const root={name:'private name',learned:[1],tracks:{ja:{learned:[4,6],total:5,correct:3,notes:{1:'secret'},mistakes:{1:{last:3}},history:[{mode:'listen',score:3,total:5}]}}}
const request=messages(parse(input),root)
assert.match(request[0].content,/Teach ja and explain in ms/)
assert.doesNotMatch(JSON.stringify(request),/secret|private/)
const {progress,screen}=JSON.parse(request.at(-1).content)
assert.equal(progress.learned,2)
assert.equal(progress.vocabularyToReview,1)
assert.equal(progress.lastRounds[0].score,3)
assert.equal(screen.picked,'b')
assert.equal(screen.answer,undefined)
const feedback=messages(parse({...input,stage:'feedback',history:['why','hint']}),root)
assert.equal(feedback.length,4)
assert.equal(JSON.parse(feedback.at(-1).content).screen.answer,'private key')
console.log('Tutor validation, quiz stages, chat history, language isolation and privacy checks passed')

const {readAnswer,snapshot}=require('../functions/guide.cjs')
const routes=require('../functions/destinations.json')
for(const destination of Object.keys(routes)){
  assert.match(request[0].content,new RegExp(destination+':'))
  assert.equal(readAnswer(JSON.stringify({reply:'help',destination})).destination,destination)
}
for(const destination of ['https://example.org','__proto__','constructor','admin','logout',null]){
  assert.equal(readAnswer(JSON.stringify({reply:'test',destination})).destination,null)
}
assert.throws(()=>readAnswer('{"reply":" "}'))
const stats=snapshot({xp:130,arena:{spent:30,entry:{week:-1,scores:{match:50}}}})
assert.equal(stats.availableXP,100)
assert.equal(stats.joinedCup,false)
assert.equal(stats.cupScore,0)
console.log('Guide routes, XP balance and weekly reset passed')

for(const mode of ['fill','listen','match'])assert.equal(parse({...input,focus:{...input.focus,mode}}).context.options,undefined)
