import grammar from './mandarin.json' with {type:'json'}
export const {units}=grammar
const {rows}=grammar
export const sentences=rows.map((row,id)=>{
  const [zh,en]=row.split('|')
  const parts=zh.split(' '),unit=Math.floor(id/5)
  return {id,en,parts,unit,text:parts.join('')+(unit===2?'？':'。')}
})
export function correctOrder(id,order){
  return order.every((v,i)=>v===i) ||
    (sentences[id].unit===3 && order.every((v,i)=>v===(i<2?1-i:i)))
}
