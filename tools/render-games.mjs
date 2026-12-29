// Render actual React components without contacting Firebase or using a browser.
import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {lexicon} from '../src/lexicon.mjs'
import {translator} from '../src/i18n.mjs'
import {languages} from '../functions/courses.mjs'

globalThis.Audio=class {}
const server=await createServer({
  server:{middlewareMode:true,hmr:false,watch:null},
  optimizeDeps:{noDiscovery:true},
  plugins:[{name:'offline-test',enforce:'pre',load(id){
    if(id.endsWith('/src/cloud.js'))return 'export const askTutor=()=>{}'
  }}]
})
try{
  const {context}=await server.ssrLoadModule('/src/shared.jsx')
  const {Game}=await server.ssrLoadModule('/src/game.jsx')
  const {Builder}=await server.ssrLoadModule('/src/Grammar.jsx')
  for(const lang of languages){
    const t=translator('en')
    const value={...lexicon(lang,'en'),lang,t,topic:0,topics:[t('topic0')],tutorFocus:{current:null}}
    function render(component,props){
      return renderToStaticMarkup(createElement(context.Provider,{value},createElement(component,props)))
    }
    const pairs=render(Game,{mode:'match'})
    assert.equal((pairs.match(/class="choice/g)||[]).length,10)
    assert.match(render(Game,{mode:'listen'}),/pill listen/)
    assert.match(render(Game,{mode:'fill'}),/class="sentence"/)
    assert.match(render(Builder,{unit:0}),/class="tiles"/)
  }
  console.log('PASS React first render for all four games in five courses')
}finally{
  await server.close()
  delete globalThis.Audio
}
