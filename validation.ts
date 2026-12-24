import {instant,targets,compression,frameProgress,stock} from './engine.ts'
import type {Result} from './engine.ts'
import {oppositeNow} from './opposite.ts'
export const header='station,target,minute,metric,unit,observed,uncertainty,split'
export function checkField(r:Result,csv:string){
 if(r.b||csv.length>500000)throw Error('Construction only · max 500 kB')
 const [head,...lines]=csv.trim().split(/\r?\n/)
 if(head!==header||!lines.length||lines.length>3000)throw Error(header+' · 1–3000 rows')
 const used=new Set(),groups=new Map(),sites=new Map(r.across.map(s=>[s.id,s]))
 const raw=lines.map((line,index)=>{
 const items=line.split(',').map(s=>s.trim())
 const [station,target,t,key,unit,value,band,split]=items,j=r.labels.indexOf(key),i=targets.indexOf(target),site=sites.get(target)
 const time=Number(t),observed=Number(value),uncertainty=Number(band)
 const id=[station,target,time,key].join('/')
 if(items.length!==8||items.some(a=>!a)||!['holdout','fit'].includes(split)||!site&&i<0||![0,1,3,4,6].includes(j)||r.u[j]!==unit||![time,observed,uncertainty].every(Number.isFinite)||time<0||time>(r.stopAt??r.total)||Math.abs(observed)>1e8||uncertainty<0||uncertainty>1e8||used.has(id)||groups.has(station)&&groups.get(station)!==split)throw Error('CSV · '+(index+2))
 groups.set(station,split);used.add(id)
 const main=site?site.main:i
 const predicted=main>=0?instant(r,main,time)[j]:oppositeNow(r,site!,time,stock(r,time),compression(r,time),frameProgress(r,time))[j]
 if(predicted===null)throw Error('Inactive · '+(index+2))
 return {station,target,time,key,unit,observed,uncertainty,split,predicted,error:predicted-observed}
 })
 const stats=[...new Set(raw.map(s=>s.key))].flatMap(key=>['fit','holdout'].flatMap(split=>{
 const rows=raw.filter(s=>s.key===key&&s.split===split),n=rows.length
 if(!n)return []
 const mean=(fn:(x:number)=>number)=>rows.reduce((v,k)=>v+fn(k.error),0)/n
 return [{key,unit:rows[0].unit,split,n,bias:mean(x=>x),MAE:mean(Math.abs),RMSE:Math.sqrt(mean(x=>x*x)),outside:rows.filter(s=>Math.abs(s.error)>s.uncertainty).length}]
 }))
 return {version:'2.12',safetyValidated:false,raw,stats}
}
