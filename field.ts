import {instant,phase,running,solve,motion,footprint,channels} from './engine.ts'
import type {Result,Plan} from './engine.ts'

export const actions=[
 ['車両誘導・搬入','Guide delivery truck'],['荷下ろし・仮置き','Unload to stock'],['段積み・支持確認','Stack and check supports'],['打撃・貫入','Drive piles'],['吊り上げ・旋回・着床','Lift and place'],['仮設撤去・搬出','Clear temporary works'],['掘削・残土移動','Excavate'],['配筋・基礎打設','Form footings'],['床打設・均し','Place slab'],['柱・床の組立','Erect columns and decks'],['屋根施工','Install roof'],['外装パネル取付','Fit facade'],['配管・設備施工','Fit services'],['間仕切り・仕上げ','Fit out rooms'],['舗装・植栽','Finish grounds'],['完了確認・引渡し','Inspect and hand over']
]
export function progress(r:Result,t:number,jp:boolean){
 const m=motion(r,t),x=r.x
 const finished=r.jobs.filter(j=>m.p[j.i]>=1).length
 const current=r.jobs.filter(j=>running(j,t)).sort((a,b)=>a.end-b.end)
 const next=r.jobs.filter(j=>j.start>t).sort((a,b)=>a.start-b.start)[0]
 const stop=r.stopAt!==null&&t>=r.stopAt
 const output=(i:number)=>{
  const p=m.p[i],pct=Math.floor(p*100)+'%',unit=jp?'点':' pcs'
  if(i===1||i===4)return (i===1?m.delivered:m.placed)+'/'+x.qty+unit
  if(i===2)return Math.floor(p*Math.min(x.qty,x.tiers))+'/'+Math.min(x.qty,x.tiers)+(jp?'段':' levels')
  if(i===3)return Math.floor(m.beat)+' '+(jp?'打撃周期':'cycles')
  if(i===9&&['road','bridge','tunnel'].includes(r.physical.template?.form))return (x.front*p).toFixed(1)+' / '+x.front+' m'
  if(i===9)return Math.floor(p*x.floors)+'/'+x.floors+(jp?'階':' floors')
  if([6,7,8,10].includes(i))return Math.floor(p*footprint(x).length*x.front*x.depth/64)+' m²'
  return pct
 }
 return {finished,current,next,stop,output,done:r.jobs.reduce((s,j)=>s+j.dur*m.p[j.i],0)/r.jobs.reduce((s,j)=>s+j.dur,0)}
}
// Integrate on worked time. Include every job boundary even for very short jobs.
export function trace(r:Result,target:number,metric:number){
 if(r.b||!channels[target]?.includes(metric))throw Error('Channel unavailable')
 const cap=r.limits[target][metric],shift=r.x.hours*60,end=r.stopAt??r.total
 const clock=(t:number)=>Math.floor(t/1440)*shift+Math.min(t%1440,shift)
 const back=(v:number)=>Math.floor(v/shift)*1440+v%shift
 const total=clock(end),knots=new Set([0,total])
 for(const j of r.jobs)for(const n of [j.start,j.end])if(n<end)knots.add(clock(n))
 const times=[...knots].sort((a,b)=>a-b)
 const points:{t:number,work:number,value:number|null,weight:number}[]=[]
 let over=0,first:number|null=null,peak:number|null=null,at=0,maxStep=0
 for(let i=1;i<times.length;i++){
  const w=times[i]-times[i-1],n=Math.ceil(w/Math.max(.2,total/1100)),weight=w/n
  maxStep=Math.max(maxStep,weight)
  for(let j=0;j<n;j++){
   const work=times[i-1]+(j+.5)*weight,t=back(work),value=instant(r,target,t)[metric]
   points.push({t,work,value,weight})
   if(value===null)continue
   if(value>cap){over+=weight;first??=t}
   if(peak===null||value>peak){peak=value;at=t}
  }
 }
 const active=r.jobs.filter(j=>running(j,at)).map(j=>j.i)
 return {points,over,first,peak,at,cap,total,active,maxStep,end}
}

export const mitigations=[
 ['防振ゴム','Rubber support'],['鋼板囲い＋吸音材','Lined steel barrier'],['接地面積2倍＋砕石','Double area + gravel'],['作業を1班に分離','One crew'],['低速・低揚程＋旋回制限','Slow, low, restricted lift']
]
export const suggested=[0,1,1,2,2,4,2]
export function scenario(r:Result,p:Plan,options:number[]){
 const x={...r.x}
 for(const i of new Set(options)){
  if(i===0)x.pad=2
  if(i===1){x.wall=2;x.liner=1;x.height=Math.max(3,x.height)}
  if(i===2){x.area=Math.min(x.area*2,50);x.pad=3}
  if(i===3)x.crews=1
  if(i===4){x.speed=Math.max(.1,x.speed*.5);x.drop=Math.max(.1,x.drop*.5);x.slew=1}
 }
 return solve(x,p)
}

// World-space work front is independent of the observer's camera.
export function sweep(x:Result['x']){
 return footprint(x).sort(([a,b],[c,d])=>b-d||(b%2?c-a:a-c))
}
export function front(r:Result,m:ReturnType<typeof motion>,i:number){
 const x=r.x,p=m.p[i],tiles=sweep(x)
 const floors=[9,11,12,13].includes(i)?x.floors:1
 const progress=p*floors,level=Math.min(floors-1,Math.floor(progress))
 const cursor=Math.min(tiles.length-1,(progress-level)*tiles.length),k=Math.floor(cursor)
 const [u0,v0]=tiles[k]??[3,3],[u1,v1]=tiles[k+1]??[u0,v0]
 const fraction=cursor-k
 const u=u0+(u1-u0)*fraction,v=v0+(v1-v0)*fraction
 const a=(u-3.5)*x.front/8,b=(v-3.5)*x.depth/8
 const h=.63+level*x.storey
 switch(i){
  case 0:case 5:return [m.truckX,m.truckZ,0]
  case 1:case 4:return [m.mx,m.mz,m.height]
  case 2:return [x.yardX,x.yardZ,0]
  case 3:return [1,0,0]
  case 6:case 7:case 8:return [a,b,i===8?.45:0]
  case 9:
   if(['bridge','road','tunnel'].includes(r.physical.template?.form))return [(p-.5)*x.front,0,r.physical.template.form==='bridge'?5:r.physical.template.form==='tunnel'?-x.dig:0]
   if(r.physical.template?.form==='demolition')return [a,b,(1-p)*x.floors*x.storey]
   return [a,b,h]
  case 10:return [a,b,.63+x.storey*x.floors]
  case 11:case 12:case 13:return [(level%2?1:-1)*(progress-level-.5)*x.front,x.depth/2+.84,h]
  default:return [(p-.5)*x.front,x.depth/2+1.5,0]
 }
}
