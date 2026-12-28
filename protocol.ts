import {targets,projectFields,resources,capMultipliers,solve,deps,check,spec,names,props,property} from './engine.ts'
import type {Plan,Result} from './engine.ts'
import {domain,verdict} from './domain.ts'
export function sample(r:Result){
let k=r.b?'balance':'area'
if(!r.b&&r.x.recipe){
 const area=+(r.x.area>=50?49:Math.min(50,r.x.area*1.3)).toFixed(1)
 return {origin:'sample',changes:[{key:'area',value:area,unit:'m²'},{key:'wall',value:Math.max(1,r.x.wall),unit:'id'},...(r.x.wall?[]:[{key:'height',value:r.derived['Emissions estimate'][0]<18?1:2,unit:'m'}])],prediction:{metric:'Contact pressure',value:r.physical.pressure*r.x.area/area,unit:'kPa'}}
}
const area=Math.round(Math.min(50,r.x.area*(r.x.cranes>1?2:1.1))*10)/10
return {origin:'sample',changes:[{key:k,value:r.b?0:area,unit:spec(r.b)[k][1]},...(r.b?[{key:'ramp',value:1,unit:'K/s'}]:[{key:'wall',value:r.x.cranes>1?2:1,unit:'id'},{key:'crews',value:r.x.cranes>1?Math.ceil(r.x.crews/2):1,unit:'teams'},...(r.x.cranes>1?[]:[{key:'height',value:2,unit:'m'}])])],prediction:{metric:r.b?'Warpage':'Contact pressure',value:r.b?0:r.physical.pressure*r.x.area/(area),unit:r.b?'mm':'kPa'}}
}
export const critique={origin:'sample',failure:'Material variability may reverse a marginal result.',worse:'Reduced parallelism can increase duration. Check queue and yield.',test:'Repeat with high source response and compare all targets.'}
function exact(o:any,keys:string[]){if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).sort().join('|')!==keys.sort().join('|'))throw Error('Unexpected or missing fields')}
// Model outputs only. Scope, inventory, configuration and accounting constants
// are deliberately absent. Rerun also checks actual dependence on this edit.
const sharedResponses = ['Duration','Queue','Heat','Load utilization','Capacity factor','Budget estimate','Emissions estimate']
const siteResponses = ['Contact pressure','Tip margin','Tip utilization','Slide ratio','Overturn','Restoring',
 'Momentum','Kinetic energy','Drop energy','Impact speed','Impact impulse','Friction limit','Braking distance',
 'Wind force','Beam stress','Strain','Deflection','Lower load','Fatigue proxy','Spread at 1 m','Impact force',
 'Elastic shortening','Load integral','Source settlement','Peak power','Emissions','Overlap exposure','Peak sway',
 'Wind angle','Indentation','Frame settlement','Pipe ovality','Road strain','Clay consolidation','Coordination wait']
const boardResponses = ['Expansion','Mismatch','Thermal stress','Copper spread','Trace resistance','Expected yield','Z mismatch']
export function predictionMetrics(r:Result){
 return [...r.labels,...sharedResponses,...(r.b?boardResponses:siteResponses)]
}
export function validate(text:string,r:Result,p:Plan,critic=false){
if(text.length>50000)throw Error('File too large')
let a=JSON.parse(text)
if(!['sample','external'].includes(a.origin))throw Error('Declare sample or external')
if(critic){exact(a,['origin','failure','worse','test']);for(let k of Object.values(a))if(typeof k!=='string'||!k.trim()||k.length>2000)throw Error('Text required');return {a,x:r.x,p}}
exact(a,['origin','changes','prediction',...('plan'in a?['plan']:[])])
let x={...r.x},seen=new Set()
if(!Array.isArray(a.changes)||(!a.changes.length&&!a.plan))throw Error('Empty proposal')
for(let c of a.changes){
exact(c,['key','value','unit']);let {key,value,unit}=c
if(typeof key!=='string'||!Object.hasOwn(x,key)||key.startsWith('mesh')||[...projectFields,'days','saturation','moisture','roadTemp','night','rain','soil','distance','wind','direction','qty','material','mass','L','H','W'].includes(key)||seen.has(key))throw Error('Locked or unknown: '+key)
seen.add(key)
let [,u,,min,max,s]=spec(r.b)[key]
if(u!==unit||!Number.isFinite(value)||value<min||value>max||Math.abs(value/s-Math.round(value/s))>1e-6)throw Error('Range, precision or unit: '+key)
x[key]=value
}
let pr=a.prediction;exact(pr,['metric','unit','value'])
if(!predictionMetrics(r).includes(pr.metric))throw Error('Predict a response metric')
if(typeof pr.metric!=='string'||!Number.isFinite(pr.value)||Math.abs(pr.value)>1e12||pr.unit!==(r.derived[pr.metric]?.[1]??r.u[r.labels.indexOf(pr.metric)]))throw Error('Unknown prediction or unit')
if('plan'in a){if(p.method)throw Error('Locked method');check(a.plan,r.b);if(a.plan.start.some((v:number,i:number)=>(v>720||p.start[i]>720)&&v!==p.start[i]))throw Error('Locked calendar start')}
if(a.plan&&a.plan.duration.some((v:number,i:number)=>v<p.duration[i]*.5||v>p.duration[i]*2))throw Error('Nominal time must remain within 0.5–2× reference')
return {a,x,p:a.plan||p}
}
export function packet(r:Result,p:Plan,after?:Result){
const clean=(z:Result)=>({...z,receptors:z.b?['PCB']:targets,across:z.across.map(({id,values,cap})=>({id,values,cap})),physical:{...z.physical,edges:undefined},x:Object.fromEntries(Object.entries(z.x).filter(([k])=>!k.startsWith('mesh')&&!['lat','lon'].includes(k)&&!/(street|pipe|context|lot)\d+[XZ]/.test(k)))})
return {missing:[...domain(r.x,r.b).issues,...r.physical.unknown??[]],defaults:'Illustrative assumptions. Ask for missing inputs before proposing.',task:after?'Critique changes. Return JSON only; origin external.':'Reduce exceedances without changing scope. Return JSON only, origin external. Use predictionMetrics only. A label refers to the first target. A derived response must change in the rerun. Error limit 20% of computed magnitude, or 0.792 dB. Support pad and lining can be changed. Optional plan in integer minutes (0–720, duration >=1 and within 0.5 to 2 times reference); preserve dependencies.',version:'2.13',predictionMetrics:predictionMetrics(r),resourceCaps:resources.map((k,i)=>[k,r.derived[k][0]*capMultipliers[i],r.derived[k][1]]),rules:'No new flags or worsening over-limit channels. Null channels are not evaluated. Residual overload, overturning, sliding or overreach requires conditional review. Worsening an existing exceedance is rejected. Wind stops and unmelted solder block adoption.',seed:r.seed,locked:'yardX yardZ yardW yardD siteW siteD roadWidth spacing density sky front depth floors storey usage structure mask0-mask7 days saturation moisture roadTemp night rain soil distance wind direction qty material mass L H W',schema:'label, unit, default, min, max, step, choices',fields:Object.fromEntries(Object.entries(spec(r.b)).filter(([k])=>!projectFields.includes(k))),dependencies:deps(r.b),plan:p,baseline:clean(r),after:after?clean(after):undefined,example:after?critique:sample(r),assumptions:'Illustrative only; response factor 0.8–1.2',materials:names.map((name,i)=>[name,props.map((k,j)=>[k,property(i,j).value,property(i,j).unit])])}
}

export class Refusal extends Error {
 reasons:string[]
 constructor(reasons:string[]){super(reasons.join(' • '));this.reasons=reasons}
}
function remainingRisks(r:Result):string[]{
 if(r.b)return []
 const q=r.physical
 return [
  ...(q.ratio>1?['Overturning moment']:[]),
  ...(q.wind>q.friction?['Sliding']:[]),
  ...q.overreach,...q.yardFlags,...q.unknown,...q.hard,...q.audit.filter((c:any)=>c.delta>1e-7).map((c:any)=>c.id),
  ...q.buildings.filter((b:any)=>b.reach>b.gap).map((b:any)=>b.id+' / Fall reach'),
  ...(q.mastOutside?['Moved mast outside site']:[])
 ]
}
export function evaluate(before:Result,after:Result){
 const reasons:string[]=[]
 resources.forEach((k,i)=>{
  let limit=before.derived[k][0]*capMultipliers[i],value=after.derived[k][0]
  if(value>limit)reasons.push(k+' · '+Number(value.toFixed(2))+' > '+Number(limit.toFixed(2))+' '+before.derived[k][1])
 })
 if(!after.b)reasons.push(...after.physical.yardFlags)
 if(!after.b)reasons.push(...after.physical.hard,...after.physical.unknown.map((k:string)=>'Unknown · '+k))
 if(after.physical.heat)reasons.push('WBGT hold')
 if(!after.b)for(const c of after.physical.audit)if(c.delta>Math.max(0,before.physical.audit.find((d:any)=>d.id===c.id)?.delta??0)+1e-7)reasons.push(c.id)
 if(after.stopAt!==null)reasons.push('Strong wind stop')
 if(after.physical.unmelted)reasons.push('Unmelted solder')
 after.failures.forEach(s=>{if(!before.failures.includes(s))reasons.push(s)})
 after.rows.forEach((row,i)=>row.forEach((v,j)=>{
  if(v>after.limits[i][j]&&v>before.rows[i][j]+1e-8)reasons.push(after.labels[j]+' · '+Number(before.rows[i][j].toFixed(2))+' → '+Number(v.toFixed(2))+' '+after.u[j])
 }))
 const originals=new Map(before.across.map(z=>[z.id,z]))
 for(const site of after.across){
 const old=originals.get(site.id)
 if(!old||site.main>=0)continue
 site.ratios.forEach((v,j)=>{if(v>1&&v>old.ratios[j]+1e-8)reasons.push(site.id+' / '+after.labels[j])})
 }
 if(!after.b){
  const a=before.physical,b=after.physical
  for(const site of b.buildings){
   const old=a.buildings.find((s:any)=>s.id===site.id)
   if(old&&site.reach>site.gap&&site.reach-site.gap>old.reach-old.gap+1e-8)reasons.push(site.id+' / Fall reach')
  }
  const pct=(v:number)=>(100*v).toFixed(3)+'%'
  if(b.ratio>1&&b.ratio>a.ratio)
   reasons.push('Overturning moment · '+pct(a.ratio)+' → '+pct(b.ratio))
  const oldSlide=a.wind/a.friction,slide=b.wind/b.friction
  if(b.wind>b.friction&&slide>oldSlide)
   reasons.push('Sliding · '+pct(oldSlide)+' → '+pct(slide))
 }
 if(after.physical.use>Math.max(100,before.physical.use))reasons.push('Load utilization · '+Math.round(after.physical.use)+'%')
 return [...new Set(reasons)]
}
export function rejectedSample(r:Result){
 return {...sample(r),prediction:{...sample(r).prediction,value:r.b?.5:r.physical.pressure*.5},changes:r.b?[{key:'ramp',unit:'K/s',value:8},{key:'balance',unit:'%',value:100}]:[{key:'crews',unit:'teams',value:6},{key:'area',unit:'m²',value:1}]}
}
export function rerun(text:string,r:Result,p:Plan){
 if(r.physical.unknown?.length)throw new Refusal(['Unknown · '+r.physical.unknown.join(', ')])
 const v=validate(text,r,p)
 const guard=domain(v.x,r.b)
 if(guard.issues.length)throw new Refusal(['Unknown · '+guard.issues.join(' · ')])
 const result=solve(v.x,v.p,1,r.seed)
 const reasons=evaluate(r,result)
 const {metric,value,unit}=v.a.prediction
 const actual=result.derived[metric]?.[0]??result.rows[0][result.labels.indexOf(metric)]
 if(!r.labels.includes(metric)&&actual===r.derived[metric][0])
  reasons.push('Unchanged prediction metric · '+metric)
 const error=Math.abs(actual-value)
 if(error>(unit==='dB'?10*Math.log10(1.2):Math.abs(actual)*.2)+1e-8)reasons.unshift('Forecast mismatch · '+Number(value.toPrecision(4))+' → '+Number(actual.toPrecision(4))+' '+unit)
 if(reasons.length)throw new Refusal(reasons)
 const upper=solve(v.x,v.p,1+guard.band,r.seed),lower=solve(v.x,v.p,1-guard.band,r.seed)
 const sensitive=result.rows.flatMap((row,i)=>row.flatMap((_,j)=>lower.rows[i][j]<=result.limits[i][j]&&upper.rows[i][j]>result.limits[i][j]?[(result.b?'PCB':targets[i])+' / '+result.labels[j]]:[]))
 const overload=result.physical.use>100
 const residual=[...remainingRisks(result),'Estimated coefficients / default assumptions',...result.failures.filter(s=>s.startsWith('Site boundary'))]
 return {...v,status:verdict([],[],residual),result,sensitive,error,overload,residual,conditional:overload||sensitive.length>0||residual.length>0}
}

export function canAccept(v:ReturnType<typeof rerun>){
 return !v.residual.length && !v.conditional && !v.sensitive.length && v.result.physical.use<=100 && !remainingRisks(v.result).length
}
