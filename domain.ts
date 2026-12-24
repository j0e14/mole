import {recipe} from './catalog.ts'
import {spec,type Design} from './engine.ts'
export function domain(d:Design,b=false){
 const issues:string[]=[],edge:string[]=[]
 for(const [key,[,,def,min,max,s]] of Object.entries(spec(b))){
  const v=d[key]
  if(!Number.isFinite(v)){issues.push('Missing · '+key);continue}
  if(v<min||v>max||s===1&&!Number.isInteger(v))issues.push('Out of range · '+key+' ['+min+', '+max+']')
  if(['wind','floors','area','qty','mass','dig','temp'].includes(key)&&v!==def&&v>max-(max-min)*.05)edge.push(key)
 }
 if(!b&&((d.lotN&&d.lotN<3)||d.pipeN===1||d.streetN===1))issues.push('Incomplete geometry')
 if(recipe(d)?.rules.includes('survey')&&!d.surveyed)issues.push('Survey missing')
 if(!b&&d.basis)issues.push(d.basis===1?'Missing source':'Conflicting inputs')
 if(!b&&d.offset>=d.L*d.pick/200)issues.push('CG outside picks')
 return {issues,edge,band:edge.length?.35:.2}
}

export function verdict(unknown:string[],reject:string[],conditions:string[]){
 return unknown.length?'Unknown':reject.length?'Rejected':conditions.length?'Conditional':'Accepted'
}
