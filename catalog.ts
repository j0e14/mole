import data from './catalog.json' with {type:'json'}
import type {Design} from './engine.ts'
export const catalog=data.templates
export const library:Record<string,typeof data.library.Frame>=data.library
export const contexts=['Dense housing','Arterial','School + hospital','River']
export const recipe=(x:Design)=>catalog[x.recipe-1]
export const role=(x:Design,i:number)=>library[recipe(x)?.sequence[i]]
export const meta={
 recipe:['Template','id',0,0,catalog.length,1],environment:['District','id',0,0,3,1],season:['Season','id',0,0,3,1],
 variant:['Generator seed','id',42,1,999999,1],shape:['Parcel','id',0,0,2,1],surveyed:['Survey record','id',1,0,1,1,['Unknown','Illustrative record']],
 intercept:['Water controls','id',0,0,1,1,['Unverified','Illustrative record']]
}
export function verifyCatalog(rows=catalog){
 for(const r of rows){
  if(['noise','vibration','dust','fall','overturn','settlement','boundary','wind','utility','traffic'].some(k=>!r.rules.includes(k)))throw Error('Cannot remove core screens')
  if(!r.name||!r.ja||!['building','truss','bridge','road','demolition','tunnel'].includes(r.form)||!Number.isInteger(r.structure)||r.structure<0||r.structure>2||r.materials[1]!==r.structure||r.materials[0]<0||r.materials[0]>13)throw Error('Invalid form or material')
  if(r.sequence.length!==16||!r.rules.length||r.receptors.length!==6||!r.materials.length)throw Error('Invalid template')
  r.sequence.forEach((k,i)=>{
   const a=library[k]
   if(!a||a.slot!==i||!r.equipment.includes(a.equipment)||![a.time,a.power,a.dust].every(v=>v>0))throw Error('Invalid stage '+k)
  })
 }
}
verifyCatalog()
