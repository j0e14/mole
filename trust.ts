import {spec,solve,worst,targets,resources,capMultipliers,type Result,type Plan,type Design} from './engine.ts'
import {rejectedSample,sample,rerun,validate} from './protocol.ts'

// Units in M,L,T,Θ. Log levels are compared only with other levels.
const units:Record<string,number[]>={one:[0,0,0,0],kg:[1,0,0,0],m:[0,1,0,0],s:[0,0,1,0],K:[0,0,0,1],N:[1,1,-2,0],Pa:[1,-1,-2,0],J:[1,2,-2,0],dB:[0,0,0,0,1]}
export function dim(expr:string):number[]{
 return expr.split('+').map(term=>term.trim().split(/\s+/).reduce((d,t)=>{
  const [k,n]=t.split('^')
  if(!units[k]||n&&!Number.isInteger(+n))throw Error('Unit '+t)
  return d.map((v,i)=>v+(units[k][i]||0)*(n?+n:1))
 },[0,0,0,0,0])).reduce((a,b)=>{if(a.join()!=b.join())throw Error('Dimensional sum '+expr);return a})
}
export function same(expr:string,out:string){
 if(dim(expr).join()!=dim(out).join())throw Error(expr+' ≠ '+out)
 return true
}
const data=[
 ['Shift handoff','s + s','s','Elapsed minus staffed minutes across an unfinished operation pair. Positive time flags a handoff. Excludes holidays.'],
 ['Release record','one','one','Each method stage needs a release. An absent record stops later work as unknown. A failed check rejects the plan. Demo records remain assumptions.'],
 ['Completed fraction','s s^-1','one','Mean installed fraction by placement task, reversed for demolition. Equal sections, no local strength inference.'],

 ['River review','one','one','Check containment evidence near rivers. No discharge calculation.'],
 ['Groundwater review','one','one','Hydraulic response unavailable. Refer underground works for review.'],
 ['load chart','kg kg^-1','one','m/C(r). Linear interpolation, full extension, 0–30 m. Longer reach reduces capacity.'],
 ['Pipe clearance','m^2','m^2','Squared gap to a rectangular excavation. Straight segments, one pipe axis.'],
 ['Pipe uncertainty','m + m','m','Compare gap to clearance plus ±0.60 m before or ±0.10 m after trial.'],
 ['Truck turn','m + m','m','Available radius is capped by apron and road width. Single right angle.'],
 ['Concrete window','s + s','s','Time from batching to placement. 90 min project assumption.'],
 ['WBGT','K + K','K','Adjusted index compared with workload and acclimatisation table.'],
 ['Riggers','one','one','One qualified rigger per active lift. Absences reduce the roster.'],
 ['Signallers','one','one','One signal person per simultaneous hoist.'],
 ['Single point of failure','one','one','One available person leaves no reserve.'],
 ['Sling','kg m s^-2','N','Two picks ±a. Largest static leg reaction divided by sine of elevation. |e| < a.'],
 ['Tilt','m m^-1','one','Static lean from offset over sling rise. Assumed review at 10°.'],
 ['Untagged load','m s^-1','m s^-1','Long pieces over 6 m in wind above 5 m/s need review.'],
 ['Extension','one','one','Chart presumes 100% extension. Partial extension invalidates it.'],
 ['Bearing','N m^-2','Pa','Pad carries 60% of estimated 200 kN plus suspended weight. Rain reduces bearing by 1/(1+0.015 R).'],
 ['Witness','one','one','Near the pipe, check owner attendance.'],
 ['Slew × footpath','m','m','Nearest segment point against 5 m digger radius, no vertical separation.'],
 ['Work agreement','s + s','s','Sum active task minutes outside user window, excluding shift gaps.'],
 ['School route','s','s','Truck windows overlap the selected one-hour school periods.'],
 ['Quiet window','one','one','Larger pressure or vibration ratio per task in sensitive hours. 80% review, 100% exceedance.'],
 ['Excavation','m one','m','S = H k shore (1+.015R) exp(−d/max(1 m,1.5H)). k = 5/3/1.5/0.3 mm per m from clay to rock.'],
 ['Ground strain','Pa Pa^-1','one','Applied stress over stiffness. Wet and support factors are illustrative.'],
 ['Boundary','m + m','m','Test plan envelopes against the lot, road strips and people zones. No permission assumed.'],
 ['Wind stop','m s^-1','m s^-1','Exposed work stops at a constant model wind of 10 m/s.'],
 ['Budget','one','one','Resource ratios relative to baseline. Nominal caps 1.60 time, 1.65 budget, 1.25 staff and CO₂e.'],
 ['Beam','N m m^-3','Pa','Uniform stack load over a simply supported span. Assumed stress limit.'],
 ['Differential','m + m','m','Settlement difference across a 4 m reference offset.'],
 ['Added stress','Pa + Pa','Pa','Stock and frame pressure attenuate with distance squared. Peak stage selected.'],
 ['Net load','kg m s^-2','N','Unit mass times quantity times 9.81 m/s².'],
 ['Priority','one one one','one','Severity × representative people × irreversibility. Ranking only.'],
 ['Pressure','kg m s^-2 m^-2','Pa','Inventory weight divided by support area. Uniform distribution.'],
 ['Vibration','m s^-1 one','m s^-1','Reference velocity × source × frequency response × distance decay.'],
 ['Noise','dB + dB','dB','101 dB at 1 m plus 10 log power minus 20 log distance ratio.'],
 ['Dust','one s','s','Relative source × duration × shelter and wind. No concentration prediction.'],
 ['Settlement','Pa Pa^-1 m','m','qB/E plus frame and excavation increments. Uniform soil.'],
 ['Fall reach','m + m s^-1 s + m s^-2 s^2','m','Part radius plus flight, rebound and braking. Horizontal envelope.'],
 ['Overturn','N m + N m','N m','Wind moment plus eccentric weight against one-stack restoring moment.'],
 ['Sliding','one N','N','Compare horizontal force with static friction μW.'],
 ['Forecast','one','one','Relative error ≤20%, levels use 10 log10(1.2) dB. A constant response cannot certify a change.'],
 ['Sway','m s^-2 + m s^-2','m s^-2','Support acceleration and wind force per mass drive the pendulum.'],
 ['Thermal','Pa K^-1 K','Pa','Integrate mismatch in two segments around Tg.'],
 ['Solder','K','K','Compare peak with assumed 217°C melt gate.']
]
export const cards=data.map(([id,left,right,description])=>({id,left,right,description,source:id==='WBGT'?'MHLW Table 1-1 · 2026-12-24':'Strata · illustrative estimate',scope:'Synthetic scenarios within declared input ranges',ok:same(left,right)}))
import {domain} from './domain.ts'
export {domain} from './domain.ts'
export function checked(d:Design,p:Plan,b=false){
 const guard=domain(d,b)
 if(guard.issues.length)return {status:'Unknown',guard,result:null}
 try{
 const result=solve(d,p)
 return {status:result.stopAt!==null||result.physical.hard?.length?'Rejected':'Conditional',guard,result}
 }catch{return {status:'Unknown',guard:{...guard,issues:['Invalid schedule']},result:null}}
}
export function tornado(r:Result,p:Plan){
 const {i,j,value,limit}=worst(r)
 return ['wind','mass','area','qty','height'].map(key=>{
  const vals=[.8,1.2].map(f=>{
   const d={...r.x,[key]:f*(key==='mass'?r.derived['Unit mass'][0]:r.x[key])}
   if(key==='qty'||key==='mass')d[key]=Math.round(d[key])
   return checked(d,p).result?.rows[i][j]??null
  })
  return {key,vals,flip:vals.some(v=>v!==null&&(v>limit)!==(value>limit)),spread:Math.max(...vals.map(v=>v===null?0:Math.abs(v-value)))}
 }).sort((a,b)=>b.spread-a.spread)
}
export function rank(r:Result){
 return r.failures.map(id=>{
  const [name,key]=id.split(' / '),i=targets.indexOf(name),j=r.labels.indexOf(key)
  const exposure=[4,12,6,2,10,8][i]??r.derived.Staff[0]
  const irreversible=/Fall|Sling|pipe|Bearing|Overturn|Trial|Extension/i.test(id)?3:1
  const severity=r.physical.hard?.includes(id)?5:i>=0&&j>=0?Math.min(5,Math.ceil(j===1?10**((r.rows[i][j]-r.limits[i][j])/20):r.rows[i][j]/Math.max(.001,r.limits[i][j]))):2
  return {id,severity,exposure,irreversible,score:severity*exposure*irreversible}
 }).sort((a,b)=>b.score-a.score)
}
export function trace(r:Result,p:Plan,text:string){
 try{
 const v=validate(text,r,p),{metric,value,unit}=v.a.prediction
 const z=checked(v.x,v.p,r.b).result
 if(!z)return {issue:'Unknown · check domain',list:[]}
 const actual=z.derived[metric]?.[0]??z.rows[0][z.labels.indexOf(metric)]
 const list:any[]=[]
 const add=(id:string,input:string,formula:string,n:number,l:number,unit:string)=>list.push({id,input,formula,value:n,limit:l,delta:n-l,unit})
 add('Forecast · '+metric,value+' → '+actual.toFixed(2)+' '+unit,'|prediction − rerun|',Math.abs(value-actual),unit==='dB'?10*Math.log10(1.2):Math.abs(actual)*.2,unit)
 if(!r.b){
  add('Pressure',Math.round(z.derived.Weight[0])+' N / '+z.x.area+' m²','mg / A',z.physical.pressure,z.physical.pressure/z.physical.bearing,'kPa')
  add('Overturn',z.x.wind+' m/s · '+z.x.offset+' m','Fw h + W e',z.derived.Overturn[0],z.derived.Restoring[0],'N·m')
  add('Sliding',z.physical.stat.toFixed(2)+' × W','Fw vs μW',z.physical.wind,z.physical.friction,'N')
  list.push(...z.physical.audit.filter((c:any)=>c.delta>0))
  if(z.stopAt!==null)add('Wind stop',z.x.wind+' m/s','wind ≥ 10',z.x.wind,10,'m/s')
  z.physical.checks.forEach((c:any,i:number)=>{if(c.reach>c.gap)add('Drop · '+targets[i],z.physical.payload.toFixed(1)+' kg','reach vs path clearance',c.reach,c.gap,'m')})
 }
 add('Utilization','Max','100 × demand / capacity',z.physical.use,100,'%')
 resources.forEach((k,i)=>add(k,r.derived[k][0].toFixed(1)+' × '+capMultipliers[i],'resource cap',z.derived[k][0],r.derived[k][0]*capMultipliers[i],z.derived[k][1]))
 z.rows.forEach((row,i)=>row.forEach((n,j)=>{if(n>z.limits[i][j])add((z.b?'PCB':targets[i])+' / '+z.labels[j],r.rows[i][j].toFixed(2)+' → '+n.toFixed(2),z.paths[j],n,z.limits[i][j],z.u[j])}))
 return {issue:'',list:list.filter(c=>c.delta>1e-8||c.id==='Wind stop'||c.id.startsWith('Forecast')),result:z}
 }catch(e){return {issue:String(e),list:[]}}
}
export function story(r:Result,p:Plan){
 const first=rejectedSample(r),fixed=sample(r),bad=trace(r,p,JSON.stringify(first))
 let refused=''
 try{rerun(JSON.stringify(first),r,p)}catch(e){refused=String(e)}
 try{return {first,fixed,bad,refused,revision:rerun(JSON.stringify(fixed),r,p),blocked:''}}
 catch(e){return {first,fixed,bad,refused,blocked:String(e)}}
}
