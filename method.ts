import data from './methods.json' with {type:'json'}
import type {Design,Plan,Result} from './engine.ts'
import {profile,elapsed} from './sources.ts'
export const methods=data.methods
const tasks:Record<string,typeof data.tasks.set>=data.tasks
const kit:Record<string,typeof data.machines.rig>=data.machines
const hazards:Record<string,typeof data.gates.set>=data.gates
export type RecordState='missing'|'failed'
export type Run=Plan & {method:number,records:Record<string,RecordState>}
const heights=new Set('bar shutter inspect pour strip plumb torque deck roof skin seal portal truss tie purlin post diagonal floor beam rafter launch cross panel rail net prop mist crush cut'.split(' '))
export function expand(x:Design){
 const m=methods[x.recipe-1]
 if(!m||![x.front,x.depth,x.floors].every(v=>v>0&&v<=1000)||!Number.isInteger(x.floors))throw Error('Outside method domain')
 const vertical=['floor','descending'].includes(m.unit)
 const count=vertical?x.floors:Math.ceil(x.front/m.pitch)
 const list:any[]=[]
 let prev:number[]=[]
 function append(keys:string[],zone:number,group:string){
  for(const parallel of keys){
   const next=parallel.split('+').map(key=>{
    const a=tasks[key],machine=a.machine,e=kit[machine],i=list.length
    const lift=['crane','tower'].includes(machine),wind=lift||heights.has(key)
    const traffic=['truck','paver','mill'].includes(machine)
    const scale=zone&&!vertical?x.front/count/m.pitch*x.depth/9:x.front*x.depth/140
    const factor=['test','survey'].includes(machine)?1:.55+.45*Math.sqrt(scale)
    const nominal=Math.ceil(a.minutes*factor*(key==='pit'||key==='shaft'?(.7+x.dig*.15):1))
    list.push({...a,key,zone,group,count,i,prev,wind,lift,traffic,resource:e.en,e,nominal,gateInfo:hazards[a.gate]})
    return i
   })
   prev=next
  }
 }
 append(m.before,0,'before')
 for(let n=1;n<=count;n++)append(m.cycle,m.unit==='descending'?count+1-n:n,'cycle')
 append(m.after,0,'after')
 return list
}
export function methodPlan(x:Design):Run{
 const js=expand(x)
 return {method:x.recipe,order:js.map(j=>j.i),duration:js.map(j=>j.nominal),start:js.map(()=>0),records:{}}
}
export function verifyRun(x:Design,p:Run){
 const jobs=expand(x)
 if(p.method!==x.recipe||!p.records||typeof p.records!=='object'||Array.isArray(p.records)||
 [p.order,p.duration,p.start].some(a=>!Array.isArray(a)||a.length!==jobs.length)||
 jobs.some(({i})=>p.order[i]!==i||!Number.isInteger(p.duration[i])||p.duration[i]<1||p.duration[i]>10080||!Number.isInteger(p.start[i])||p.start[i]<0||p.start[i]>525600)||
 Object.entries(p.records).some(([k,v])=>!/^([1-9]\d*|0)$/.test(k)||!jobs[+k]||!['missing','failed'].includes(v)))throw Error('Invalid construction method or gate')
 return jobs
}
export const calendar=(w:number,shift:number,end=false)=>w+Math.floor(Math.max(0,w-(end?1:0))/shift)*(1440-shift)
export function methodJobs(x:Design,p:Run,mass:number){
 const jobs=verifyRun(x,p),shift=x.hours*60,lanes=Array(x.crews).fill(0),plant=new Map<string,number>()
 for(const j of jobs){
  const ready=Math.max(p.start[j.i],...j.prev.map((i:number)=>jobs[i].until))
  const lane=lanes.indexOf(Math.min(...lanes))
  const from=Math.max(ready,lanes[lane],plant.get(j.machine)??0)
  const dur=p.duration[j.i],until=from+dur
  plant.set(j.machine,until);lanes[lane]=until
  const source=profile(j.e.power*(j.lift||j.traffic?1+mass/150000:1),dur,undefined,false)
  const {energy,power}=source
  Object.assign(j,source,{name:j.en,dur,lane,from,until,shift,wait:from-ready,coordination:from-ready,
   start:calendar(from,shift),end:calendar(until,shift,true),dust:energy*j.e.dust,heat:energy*.2,
   noise:101+10*Math.log10(power),vibration:power*7,waste:mass*.0002*j.e.dust,failure:j.gateInfo.en,record:p.records[j.i]??'assumed'})
 }
 return jobs
}
export function methodHistory(jobs:any[]){
 let dose=0,frame=0
 const cycles=jobs.filter(j=>j.zone).length
 return [...jobs].sort((a,b)=>a.end-b.end).map(j=>{
  dose+=j.dust
  if(j.zone)frame++
  return {id:j.i,at:j.end,state:{frame:frame/cycles,dose,stock:0}}
 })
}
export function gates(q:any,jobs:any[]){
 q.handoffs=exposureWindows(jobs)
 for(const z of q.handoffs)if(z.unattended>0)q.audit.push({
  id:'Shift handoff · '+z.finish.en+' #'+z.zone,input:z.span+' min · '+z.start.en,
  formula:'elapsed interval − shift minutes',value:z.unattended,limit:0,unit:'min',delta:z.unattended
 })

 for(const j of jobs)if(j.record!=='assumed'){
  const reason='#'+(j.i+1)+' '+j.en+' · '+j.gateInfo.en
  if(j.record==='missing')q.unknown.push(reason)
  else q.hard.push(reason)
 }
}
export function workEnd(r:Result){
 const shift=r.x.hours*60
 return Math.min(Math.max(...r.jobs.map(j=>j.until)),...r.jobs.filter(j=>j.record!=='assumed').map(j=>j.until),
  r.stopAt===null?Infinity:Math.floor(r.stopAt/1440)*shift+Math.min(shift,r.stopAt%1440))
}
// Keep a partially assembled section open until its closing operation finishes.
export const windows=[
 ['shutter','strip','prop'],['column','torque','bolt'],['post','diagonal','brace'],['portal','tie','lateral'],
 ['launch','cross','lateral'],['mill','cool','traffic'],['crush','haul','collapse'],['thrust','grout','void']
]
export function stateAt(r:Result,w:number){
 const cursor=Math.min(workEnd(r),Math.max(0,w)),t=calendar(cursor,r.x.hours*60)
 const phase:Record<string,number>={},open:any[]=[],active:any[]=[]
 for(const j of r.jobs){
  const v=elapsed(j,t)/j.dur
  phase[j.key+j.zone]=v
  if(j.from<=cursor&&j.until>cursor)active.push({...j,v})
 }
 for(const z of r.physical.handoffs)if(cursor>=z.start.from&&cursor<z.finish.until)
   open.push({...z,release:z.finish,key:z.finish.key,age:t-z.start.start})
 const blocked=r.jobs.find(j=>j.record!=='assumed'&&j.until<=cursor)
 const stopped=!!blocked||r.stopAt!==null&&cursor===workEnd(r)
 if(stopped)active.length=0
 const current=blocked??active[0]??r.jobs.find(j=>j.from>=cursor)??r.jobs.at(-1)
 return {cursor,t,phase,open,active,current,stopped,blocked}
}

// The exposure interval is wall-clock time, including unstaffed hours.
export function exposureWindows(jobs:any[]){
 const out:any[]=[]
 for(const [start,finish,h] of windows)for(const a of jobs.filter(j=>j.key===start)){
  const b=jobs.find(j=>j.key===finish&&j.zone===a.zone)
  if(!b||b.end<=a.start)throw Error('Unpaired release '+start)
  const span=b.end-a.start,unattended=span-(b.until-a.from)
  out.push({zone:a.zone,start:a,finish:b,hazard:hazards[h],span,unattended})
 }
 return out
}
export function deliveryProgress(r:Result,t:number){
 const key:Record<string,string>={rc:'pour',steel:'deck',wood:'floor',hall:'truss',bridge:'panel',road:'roll',demo:'cut',shield:'ring'}
 const k=key[methods[r.x.recipe-1].id]
 const js=r.jobs.filter(j=>j.key===k)
 const f=js.reduce((s,j)=>s+elapsed(j,t)/j.dur,0)/js.length
 return k==='cut'?1-f:f
}
