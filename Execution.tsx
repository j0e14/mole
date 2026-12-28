import React,{useState,useEffect,useRef,useMemo} from 'react'
import {methods,stateAt,methodPlan,workEnd,verifyRun,type Run} from './method.ts'
import {instant,solve,worst,targets,type Design,type Result} from './engine.ts'
import {domain} from './domain.ts'
import {restore} from './operations.ts'
import {plan as reference} from './engine.ts'
import {generate,preset} from './generate.ts'
import {sample,rejectedSample,rerun} from './protocol.ts'
import {works} from './works.ts'
import {CityGPU} from './threeCity.ts'
import {catalog} from './catalog.ts'
type Session={x:Design,p:Run,w:number}
const number=(v:number)=>Number(v.toFixed(1)).toLocaleString('en-US')
function first(x:Design):Session{
 const p=methodPlan(x),r=solve(x,p),focus=r.jobs.find(j=>j.key===methods[x.recipe-1].focus)
 return {x,p,w:Math.min(workEnd(r),focus.from+focus.dur*.43)}
}
export function Canvas({r,w,jp,plan,follow,reset}:{r:Result,w:number,jp:boolean,plan:boolean,follow:boolean,reset:number}){
 const front=useRef<HTMLCanvasElement>(null),back=useRef<HTMLCanvasElement>(null),draw=useRef(()=>{}),gpu=useRef<CityGPU|undefined>(undefined)
 const cam=useRef({a:.42,p:.46,z:1})
 useEffect(()=>{
  const bg=back.current!
  try{if(bg.getContext('webgl2',{antialias:true,alpha:false}))gpu.current=new CityGPU(bg)}catch{}
  const ob=new ResizeObserver(()=>draw.current());ob.observe(bg)
  return()=>{ob.disconnect();gpu.current?.dispose();gpu.current=undefined}
 },[])
 useEffect(()=>{cam.current={a:.42,p:.46,z:1}},[reset,r.x.recipe])
 useEffect(()=>{
  draw.current=()=>{const {a,p,z}=cam.current;if(front.current)works(front.current,gpu.current,r,w,a,p,z,plan,follow,jp)}
  draw.current()
 },[w,r,jp,plan,follow,reset])
 const drag=useRef<number[]>([])
 function zoom(k:number){cam.current.z=Math.min(5,Math.max(.35,cam.current.z*k));draw.current()}
 return <div className="workScene"><canvas ref={back}/><canvas ref={front} onWheel={e=>zoom(e.deltaY<0?1.12:.89)} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag.current=[e.clientX,e.clientY]}} onPointerLeave={e=>{(e.currentTarget as any).pointer=null;((e.currentTarget as any).refreshTag??draw.current)()}} onPointerMove={e=>{if(!e.currentTarget.hasPointerCapture(e.pointerId)){
  (e.currentTarget as any).pointer=[e.nativeEvent.offsetX,e.nativeEvent.offsetY];((e.currentTarget as any).refreshTag??draw.current)();return}
 const c=cam.current;c.a+=(e.clientX-drag.current[0])*.009;c.p=Math.min(1.46,Math.max(.05,c.p+(e.clientY-drag.current[1])*.009));drag.current=[e.clientX,e.clientY];draw.current()}}/>
 <div className="wZoom"><button onClick={()=>zoom(1.28)}>+</button><button onClick={()=>zoom(.78)}>−</button></div></div>
}
export function Execution({initial,bank,jp,toggle,exit,save,tr,log}:{initial:Design,bank:Record<number,Session>,jp:boolean,toggle:()=>void,exit:(x:Design,builder:boolean)=>void,save:(a:any,k:string)=>void,tr:(s:string)=>string,log:(v:any)=>void}){
 const tx=(a:string,b:string)=>jp?b:a
 const [session,set]=useState<Session>(()=>{
  const a=bank[initial.recipe]||first(initial)
  return {...a,w:Math.min(a.w,workEnd(solve(a.x,a.p)))}
 })
 const {x,p,w}=session,id=x.recipe,m=methods[id-1]
 const [play,run]=useState(false),[speed,rate]=useState(1),[plan,map]=useState(false),[follow,zoom]=useState(false),[reset,resetCam]=useState(0)
 const [show,review]=useState(false),[error,err]=useState(''),[selection,select]=useState(-1)
 const file=useRef<HTMLInputElement>(null)
 const r=useMemo(()=>solve(x,p),[x,p]),end=workEnd(r),s=stateAt(r,w)
 const total=Math.max(...r.jobs.map(j=>j.until))
 const j=s.active.find(j=>j.i===selection)??s.current,hot=useMemo(()=>worst(r),[r]),idx=j.i
 const names=(a:any)=>jp?a.ja:a.en??a.name
 const zones=tx(['floor','descending'].includes(m.unit)?'F':m.unit,{floor:'階',descending:'階',bay:'架構',span:'径間',section:'区画',ring:'リング'}[m.unit]!)
 const spot=(a:any)=>a.zone?a.zone+' '+zones:a.group==='before'?tx('Prep','準備'):tx('Finish','仕上')
 const tag=(a:any)=>spot(a)+' · '+names(a)
 const test=useMemo(()=>{
  if(!show)return
  return [rejectedSample(r),sample(r)].map(a=>{
   try{const v=rerun(JSON.stringify(a),r,p);return {status:v.status,after:v.result,reason:v.residual.join(' · '),a}}
   catch(e:any){return {status:r.physical.unknown.length?'Unknown':'Rejected',reason:e.message,after:null,a}}
  })
 },[show,r,p])
 const status=r.physical.unknown.length?'Unknown':r.physical.hard.length||r.stopAt!==null||r.physical.heat?'Rejected':'Conditional'
 const label=(k:string)=>({Unknown:tx('Unknown','不明'),Rejected:tx('Rejected','却下'),Conditional:tx('Conditional','条件付き')} as any)[k]??k
 const idle=!s.active.length&&!s.stopped&&w<end
 const action=idle?tx('Waiting for release','開始待ち'):w>=end?s.stopped?tx('Hold','停止'):tx('Complete','完了'):tx('In progress','作業中')
 const selected=useRef<HTMLButtonElement>(null)
 useEffect(()=>{bank[id]=session},[session])
 useEffect(()=>{const a=selected.current;if(a){const p=a.parentElement!;p.scrollTop=a.offsetTop-p.clientHeight*.4}},[id,idx])
 useEffect(()=>{
  if(!play)return
  let last=performance.now()
  const timer=setInterval(()=>{
   const now=performance.now(),dt=Math.min(.25,(now-last)/1000);last=now
   set(a=>{
    const live=r.jobs.filter(j=>j.from<=a.w&&a.w<j.until)
    const next=r.jobs.find(j=>j.from>a.w)
    const dur=live.length?Math.min(...live.map(j=>j.dur)):Math.max(1,(next?.from??end)-a.w)*4
    return {...a,w:Math.min(end,a.w+dt*speed*dur/5)}
   })
  },40)
  return()=>clearInterval(timer)
 },[play,r,speed,end])
 useEffect(()=>{if(w>=end)run(false)},[w,end])
 function seek(at:number,i=-1){run(false);select(i);set({...session,w:Math.min(end,Math.max(0,at))})}
 function jump(a:any){if(a)seek(a.from+.36*a.dur,a.i)}
 function change(xx:Design,pp:Run,at=w){
  run(false);err('')
  const issues=domain(xx).issues
  if(issues.length)throw Error(issues.join(' · '))
  verifyRun(xx,pp)
  const z=solve(xx,pp)
  set({x:xx,p:pp,w:Math.min(workEnd(z),at)})
 }
 function record(value:string){
  const records={...p.records}
  if(value==='assumed')delete records[idx];else records[idx]=value as any
  change(x,{...p,records},value==='assumed'?j.from+j.dur*.5:j.until)
  log({event:'Method gate',site:x,method:id,operation:idx,key:j.key,zone:j.zone,record:value})
 }
 function switchTo(v:number){
  const site=bank[v]??first(generate(preset(v)).x)
  run(false);set(site);select(-1);err('');review(false)
 }
 const current=instant(r,hot.i,s.t)[hot.j]
 const longest=[...r.physical.handoffs].sort((a,b)=>b.span-a.span)[0]
 const [receptor,choose]=useState(5)
 const live=instant(r,receptor,s.t)

 return <div className="methodsUI">
 <div className="workTop">
 <b className="wordmark">◈ Strata <small>2.13 V</small></b>
 <select aria-label={tx('Method','工種')} value={id} onChange={e=>switchTo(+e.target.value)}>{catalog.map((a,i)=><option key={i} value={i+1}>{names(a)}</option>)}</select>
 <button onClick={()=>exit(x,true)}>{tx('Site builder','現場ビルダー')}</button>
 <button onClick={()=>exit(x,false)}>{tx('Analysis & PCB','詳細分析・基板')} ↗</button>
 <div style={{flex:1}}/>
 <button onClick={()=>save({schema:'Strata/method/1',...session},'Strata-method-'+m.id)}>{tx('Save','保存')}</button>
 <button onClick={()=>file.current?.click()}>{tx('Load','読込')}</button>
 <input hidden ref={file} type="file" accept=".json" onChange={async e=>{
  const f=e.target.files?.[0];e.target.value='';if(!f)return
  try{const a=JSON.parse(await f.text());if(a.schema!=='Strata/method/1'||!Number.isFinite(a.w)||a.w<0||'temp'in a.x)throw Error('Invalid method file')
   restore({x:a.x,p:reference(),t:0,note:'',cloud:[]})
   change(a.x,a.p,a.w);select(-1)
  }catch(e:any){err(e.message);run(false)}
 }}/>
 <button onClick={toggle}>{tx('日本語','English')}</button>
 </div>
 {error&&<div role="alert">{error}</div>}
 <div className="wSummary">
 <div><small>{tx('CONSTRUCTION METHOD','施工方法')}</small><strong>{names(m)}</strong></div>
 <div><small>{tx('WORK PACKAGES','実行工程')}</small><strong>{r.jobs.filter(a=>a.until<=w).length} / {r.jobs.length}</strong></div>
 <div><small>{tx('PLANNED LABOUR CLOCK','計画稼働時間')}</small><strong>{number(w/60)} / {number(total/60)} h</strong></div>
 <div className={hot.ratio>=1?'wPeak':hot.ratio>=.8?'wWatch':''}><small>{tx('NOW → PEAK / ASSUMED LIMIT','最大比の対象　現在 → ピーク / 仮定閾値')}</small><strong>{hot.ratio>=1?'▲ ':hot.ratio>=.8?'◆ ':'○ '}{tr(targets[hot.i])} · {tr(r.labels[hot.j])}　{current===null?'—':number(current)} → {number(hot.value)} / {number(hot.limit)} {r.u[hot.j]}</strong></div>
 <button className="blue" onClick={()=>{run(false);review(!show);document.querySelector('.wDetails')?.scrollTo(0,0)}}>{show?tx('Back to work','施工に戻る'):tx('AI review','AI検証')} ↗</button>
 </div>
 <div className="workGrid">
 <div className="stepRail"><div className="railTitle"><b>{tx('Sequence','施工順序')}</b><small>{r.jobs.length} {tx('tasks','工程')}</small></div>
 <div className="railInner">{r.jobs.map(a=><button ref={idx===a.i?selected:undefined} key={a.i} className={idx===a.i?'now':''} disabled={a.from>=end&&end<total} onClick={()=>jump(a)}>
 <span>{a.record!=='assumed'?'!':w>=a.until?'✓':String(a.i+1).padStart(2,'0')}</span>
 <div>{names(a)}<small>{spot(a)}　·　{a.dur} min</small></div></button>)}</div></div>
 <div className="workView">
 <div className="wBar"><button className={plan?'':'active'} onClick={()=>map(false)}>3D</button><button className={plan?'active':''} onClick={()=>map(true)}>{tx('Plan','平面')}</button><button className={follow?'active':''} onClick={()=>zoom(!follow)}>◎ {tx('Follow crew','作業員を追跡')}</button><button onClick={()=>{resetCam(reset+1);zoom(false);map(false)}}>⟲ {tx('Fit','全景')}</button></div>
 <Canvas {...{r,w,jp,plan,follow,reset}}/>
 <div className={s.stopped?"wStatus wStop":"wStatus"}><b>● {action}</b>　{tag(j)} {s.active.length>1?' + '+(s.active.length-1):''}
 <small>{m.id==='shield'?tx('Section view · lining cut away','断面表示・覆工の一部透視'):tx('Drag to orbit · scroll to zoom','ドラッグ回転・ホイール拡大')}　{number(x.front)} × {number(x.depth)} m</small></div>
 <div className="wControls">
 <div><button onClick={()=>seek(0)}>↤</button><button onClick={()=>jump(r.jobs[idx-1])} disabled={!idx}>◀</button>
 <button className="blue" disabled={w===end&&s.stopped} onClick={()=>{if(w>=end)seek(0);run(!play)}}>{play?tx('Pause','一時停止'):tx('Play','再生')}</button>
 <button onClick={()=>jump(r.jobs[idx+1])} disabled={!r.jobs[idx+1]||r.jobs[idx+1].from>=end}>▶</button>
 <select aria-label="Speed" value={speed} onChange={e=>rate(+e.target.value)}>{[.25,1,3,10,30].map(n=><option value={n} key={n}>{n}×</option>)}</select>
 <b>D{Math.floor(s.t/1440)+1} · {Math.round(w/total*100)}%</b></div>
 <input type="range" min="0" max={end} step=".01" value={w} aria-label={tx('Working minutes','稼働分')} onChange={e=>seek(+e.target.value)}/>
 <div className="wTicks">{r.jobs.map(a=><i key={a.i} style={{left:100*a.from/total+'%',width:100*a.dur/total+'%',background:a.record!=='assumed'?'#ed682b':a.i===idx?'#275eee':a.until<=w?'#75a1b7':'#dae3ee'}}/>)}</div>
 </div></div>
 <div className="wDetails">
 <div className={"wFlag "+status}>◆ {label(status)} <span>{tx('Plan check','計画判定')}</span></div>
 {show?<><h3>{tx('Offline samples','オフラインのサンプル')}</h3>{test?.map(({a,status,reason,after},k)=><div className="wAudit" key={k}>
 <b>{k+1} · {label(status)}</b><p>{a.changes.map(z=>tr(z.key)+' '+z.value+' '+z.unit).join(' / ')}</p>
 {after&&<p>{tx('Pressure','接地圧')} {number(r.physical.pressure)} → {number(after.physical.pressure)} kPa<br/>{tx('Budget','予算')} {number(r.derived['Budget estimate'][0])} → {number(after.derived['Budget estimate'][0])} JPY</p>}
 <p>{reason}</p>{after&&<button onClick={()=>{change(after.x,p);review(false);log({event:'Sample · method preview',site:x,plan:p,proposal:a,method:id,status,reason})}}>{tx('Preview revision','修正案を試す')}</button>}</div>)}</>:<>
 <small>{spot(j)}　/　{idx+1} of {r.jobs.length}</small>
 <h2>{names(j)}</h2>
 <p>{names(j.e)}<br/>{jp?j.e.crewJa:j.e.crew}</p>
 {s.active.filter(a=>a.i!==idx).map(a=><button key={a.i} onClick={()=>select(a.i)}>∥ {names(a)}</button>)}
 <div className="gateCard">
 <b>△ {tx('During work','施工途中')}</b>
 <p>{names(j.gateInfo)}</p>
 {s.open.map((a,i)=><div key={i}><b>{tx('Open until','解除工程')} · {names(a.release)}</b><p>{j.gateInfo!==a.hazard&&names(a.hazard)}</p>
 <div>{tx('Elapsed / planned','経過 / 計画')} <b>{number(a.age)} / {a.span} min</b></div>
 {a.unattended>0&&<b>! {tx('Off shift','勤務外')} {a.unattended} min</b>}
 <button disabled={a.finish.from>=end} onClick={()=>jump(a.finish)}>{tx('Go to release','解除工程へ')} ↗</button></div>)}
 {s.stopped&&<b>{s.blocked?tx('Next work blocked','後続工程を停止'):tx('Wind hold','強風停止')}</b>}
 <label>{tx('Release evidence','確認記録')}<select value={j.record} onChange={e=>record(e.target.value)}>
 <option value="assumed">{tx('Assumed for demo','デモ仮定')}</option><option value="missing">{tx('Missing → unknown','未確認 → 不明')}</option><option value="failed">{tx('Failed → reject','不適合 → 却下')}</option></select></label>
 </div>
 <div className="wFields">
 {([['duration',tx('Task min','所要分'),1,10080],['start',tx('Earliest min','開始下限（分）'),0,525600],['wind',tx('Wind m/s','風速 m/s'),0,35],['crews',tx('Crews','班数'),1,6]] as const).map(([k,label,min,max])=><label key={k}>{label}
 <input type="number" min={min} max={max} step={k==='wind'?.5:1} key={idx+'-'+id+'-'+(k==='wind'||k==='crews'?x[k]:p[k][idx])} defaultValue={k==='wind'||k==='crews'?x[k]:p[k][idx]} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}} onBlur={e=>{
  const a=e.target.valueAsNumber
  try{if(!e.target.validity.valid||!Number.isFinite(a))throw Error(label+' '+min+'–'+max)
   const old=k==='wind'||k==='crews'?x[k]:p[k][idx]
   if(a===old)return
   if(k==='wind'||k==='crews')change({...x,[k]:a},p)
   else{const next={...p,[k]:p[k].map((v,i)=>i===idx?a:v)},after=solve(x,next).jobs[idx];change(x,next,after.from+after.dur*.36)}
  }catch(e:any){err(e.message)}
 }}/></label>)}
 </div>
 <p>{tx('After','先行')} {j.prev.map((a:number)=>'#'+(a+1)).join(' + ')||'—'}　·　{tx('Queue','待ち')} {j.wait} min</p>
 <div className="wRead">
 <b>{tx('Live response · assumed limits','現在の応答・仮定閾値')}</b>
 <select value={receptor} aria-label={tx('Receiver','評価対象')} onChange={e=>choose(+e.target.value)}>{targets.map((n,i)=><option key={i} value={i}>{tr(n)}</option>)}</select>
 {live.map((v,i)=>i in r.rows[receptor]&&<div key={i} className={v!==null&&v>r.limits[receptor][i]?'wPeak':''}><span>{v!==null&&v>r.limits[receptor][i]?'▲ ':''}{tr(r.labels[i])}</span><b>{v===null?'—':number(v)} / {number(r.limits[receptor][i])} {r.u[i]}</b></div>)}
 <small>{tx('Source at site centre · assumed response','発生源は敷地中央・応答の仮定幅')} ±{domain(x).band*100}%</small></div>
 {longest&&<button disabled={longest.start.from>=end} onClick={()=>jump(longest.start)}>{tx('Longest open interval','最長の未完了区間')} · {longest.span} min ↗</button>}
 <p>{tx('Machine source · 1 m','機械音源 · 1 m')} {number(j.noise)} dB<br/>{tx('Dust proxy','粉塵指数')} {number(j.dust)} idx·min</p>
 </>}
 <details><summary>{tx('All flags & assumptions','全フラグと仮定')} ({r.failures.length})</summary>
 <p>{tx('Gate = assumed, missing or failed. Missing or failed evidence locks successors. Method times and machine sources are estimates. No strength test or stability analysis.','仮定・未確認・不適合の記録を照合。未確認・不適合で後続停止。工程時間と機械音源は推定。強度試験・安定解析は未実施。')}</p>
 <p>{tx('Screening envelope','仮定幅')} ±{domain(x).band*100}% · {tx('wind hold','強風停止')} ≥10 m/s</p>
 {[...new Set([...r.physical.unknown,...r.physical.hard,...r.failures])].map(v=><p key={v}>◇ {tr(v)}</p>)}</details>
 </div></div>
 <div className="wFine">{tx('Illustrative sequence · 5 s per task at 1× · Estimated conditions only. Not for site approval.','施工例・等速時は約5秒／工程。仮定による比較用。実現場の可否判定には使用できません。')}</div>
 </div>
}
