import {check} from './engine.ts'
import type {Plan,Design,Result} from './engine.ts'

export function projectData(design:Design,plan:Plan){
 check(plan,false)
 return {design,plan}
}
export function projectPlan(value:unknown,current:Plan){
 if(!value||Array.isArray(value)||typeof value!=='object')throw Error('Invalid project')
 const next='plan' in value?value.plan as Plan:current
 check(next,false)
 return next
}
export function comparisonEnd(a:Result,b:Result){
 return Math.min(b.stopAt??b.total,a.stopAt===null?b.total:b.total*a.stopAt/a.total)
}
export function blockedDemo(r:Result){
 return r.physical.unknown?.[0]||r.physical.hard?.[0]||(r.physical.heat?'WBGT hold':r.stopAt!==null?'Strong wind stop':r.physical.unmelted?'Unmelted solder':null)
}
