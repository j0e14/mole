// Time in worked minutes. The scheduler gives all jobs in a run the same shift.
const clock=(t:number,shift:number)=>Math.floor(t/1440)*shift+Math.min(t%1440,shift)
type Slice={end:number,power:number}
type Source={start:number,end:number,shift:number,dur:number,stopAt?:number,slices:Slice[],dust:number,energy:number}
export function elapsed(j:Pick<Source,'start'|'shift'|'dur'|'stopAt'>,t:number){
 return Math.min(j.dur,Math.max(0,clock(Math.min(t,j.stopAt??t),j.shift)-clock(j.start,j.shift)))
}
export const running=(j:Pick<Source,'start'|'shift'|'end'|'stopAt'>,t:number)=>t<(j.stopAt??Infinity)&&j.start<=t&&t<j.end&&t%1440<j.shift

// Lift wave sizes follow assignment(). The last 10% of unloading is truck exit.
// All other non-hoist jobs have one active resource irrespective of crew capacity.
export function profile(unit:number,dur:number,groups:number[][]|undefined,exit:boolean){
 const slices:Slice[]=[]
 const add=(end:number,count:number)=>{
  const power=unit*count,last=slices.at(-1)
  if(last?.power===power)last.end=end
  else slices.push({end,power})
 }
 if(groups)groups.forEach((ids,i)=>add(dur*(exit?.9:1)*((i+1)/groups.length),ids.length))
 if(!groups||exit)add(dur,1)
 return {slices,power:Math.max(...slices.map(s=>s.power)),energy:integrate(slices,dur)}
}
function integrate(slices:Slice[],until:number){
 let total=0,from=0
 for(const s of slices){
  total+=(Math.min(until,s.end)-from)*s.power
  if(until<=s.end)break
  from=s.end
 }
 return total
}
export function activity(jobs:Source[],t:number){
 let total=0
 for(const j of jobs)if(running(j,t)){
  const at=elapsed(j,t)
  total+=j.slices.find(s=>at<s.end)?.power??0
 }
 return total
}
export function dustAt(jobs:Source[],t:number){
 return jobs.reduce((sum,j)=>sum+j.dust*integrate(j.slices,elapsed(j,t))/j.energy,0)
}
// Integrate the square of summed active power, including changes within jobs.
export function exposureStats(jobs:Source[]){
 const events=new Map<number,number>()
 function change(time:number,delta:number){events.set(time,(events.get(time)??0)+delta)}
 for(const j of jobs){
  const start=clock(j.start,j.shift)
  let at=start
  for(const s of j.slices){
   change(at,s.power)
   at=start+s.end
   change(at,-s.power)
  }
 }
 let power=0,last=0,peak=0,exposure=0
 for(const [t,delta] of [...events].sort(([a],[b])=>a-b)){
  exposure+=power*power*(t-last)
  power+=delta
  peak=Math.max(peak,power)
  last=t
 }
 return {peak,exposure}
}
