const assert=require('node:assert/strict')
const email='recovery@example.test',password='localPass7!',answers=['Red','Blue','Green']
async function call(data){
  const r=await fetch('http://127.0.0.1:5001/demo-naiwa/asia-southeast1/recovery',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data})
  })
  return (await r.json()).result
}
async function test(){
  const start={action:'register',ids:[0,2,7],answers,email,password}
  assert.equal(await call({...start,ids:[1,1,2]}),undefined)
  assert.equal(await call({...start,answers:['A','a',' a']}),undefined)
  assert.ok((await call(start)).ok)
  assert.deepEqual(await call({action:'challenge',email}),{ids:start.ids})
  assert.equal(await call({action:'reset',email,password,answers}),undefined)
  const verify={action:'answers',answers:[' red ','blue','GREEN'],email}
  assert.ok((await call(verify)).ok)
  for(let i=0;i<5;i++)assert.equal(await call({...verify,answers:['x','y','z']}),undefined)
  assert.equal(await call(verify),undefined)
  console.log('PASS registration, questions, no direct reset, lockout')
}
test().catch(e=>{console.error(e);process.exitCode=1})
