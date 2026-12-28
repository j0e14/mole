import {Execution} from './Execution.tsx'
import {generate,preset} from './generate.ts'
import {Builder,Trio} from './Builder.tsx'
import {frameProgress} from './engine.ts'
import {recipe,library} from './catalog.ts'
import {Verify,Trace,Tour} from './Verify.tsx'
import {domain} from './trust.ts'
import {yard} from './yard.ts'
import {Ops,incoming} from './Ops.tsx'
import {settings} from './operations.ts'
import type {Pack} from './operations.ts'
const shared=incoming()
if(typeof window!=='undefined')window.addEventListener?.('hashchange',()=>{
 if(shared!==undefined||location.hash.startsWith('#brief='))location.reload()
})
import {Brief,Field} from './Field.tsx'
import {progress,actions} from './field.ts'
import {comparisonEnd} from './project.ts'
import {canAccept} from './protocol.ts'
import {noiseLimit} from './engine.ts'
import {initPhysics,simulate} from './impact.ts'
import type {Clip,Pose} from './impact.ts'
import {Across,ImpactLab,FieldCheck} from './Labs.tsx'
import {CityGPU} from './threeCity.ts'
import {materials,stockIDs} from './materials.ts'
import {preview,projectFields} from './engine.ts'
import {Studio} from './Studio.tsx'
import {Lab,Story,Trade} from './Review.tsx'
import {worst,motion,phase,resources} from './engine.ts'
import {readout,explain} from './inspect.ts'
import {Refusal} from './protocol.ts'
import {dictionary,initialJapanese,notification} from './language.ts'
import React,{useState as state,useEffect,useRef} from 'react'
import{createRoot}from'react-dom/client'
import {inputs,defaults,plan,spec,solve,targets,names,props,property,check,deps,running,instant} from './engine.ts'
import type {Result,Design,Plan} from './engine.ts'
import {paint,home} from './scene.ts'
import {rejectedSample,sample,packet,validate,rerun,critique} from './protocol.ts'
import './style.css'
const icons:Record<string,string>={
site:'M2 21h20M5 21V8l7-5 7 5v13M9 21v-7h6v7M9 9h6',
sliders:'M3 6h5m4 0h9M3 17h10m4 0h4M8 3v6h4V3zM13 14v6h4v-6z',
eye:'M2 12Q12-4 22 12Q12 28 2 12ZM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
spark:'m10 3 2.6 6.4L19 12l-6.4 2.6L10 21l-2.6-6.4L1 12l6.4-2.6zM19 1v6m-3-3h6',
compare:'M3 4h6v16H3zM15 4h6v16h-6zM12 2v20',
doc:'M5 2h10l4 4v16H5zM14 2v6h5M9 12h6M9 16h6',
play:'M6 3l14 9-14 9z',pause:'M7 4h3v16H7zM14 4h3v16h-3z',
clock:'M12 2a10 10 0 1 0 .1 0M12 6v6l4 2',
layers:'m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
vibe:'M1 12h4l3-8 5 16 3-11 2 3h5',noise:'M2 9h4l6-5v16l-6-5H2zM16 8q4 4 0 8M19 5q7 7 0 14',
dust:'M3 8h12a3 3 0 1 0-3-3M1 12h18a3 3 0 1 1-3 3M4 16h5a3 3 0 1 1-3 3',
settle:'M12 2v13m-5-5 5 5 5-5M3 19h18',warn:'M12 3 2 21h20zM12 9v5m0 3v.3',
cube:'m12 2 10 5v10l-10 5-10-5V7zM2 7l10 5 10-5M12 12v10',expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',chart:'M3 5h10v3H3zM7 11h12v3H7zM12 17h10v3H12z',plus:'M4 12h16M12 4v16',minus:'M4 12h16',cross:'M5 5l14 14M5 19 19 5',pan:'M2 12h20M12 2v20M5 9l-3 3 3 3m14-6 3 3-3 3M9 5l3-3 3 3M9 19l3 3 3-3'}
function I({n}:{n:string}){return <svg width="17" height="17" viewBox="0 0 24 24" fill={['play','pause'].includes(n)?'currentColor':'none'} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d={icons[n]}/></svg>}
const fmt=(n:number)=>n!==0&&Math.abs(n)<.01?n.toExponential(1):n.toLocaleString('en-US',{maximumFractionDigits:Math.abs(n)>=100?0:Math.abs(n)>=10?1:2})
const json=(v:any)=>JSON.stringify(v,null,2)
function save(v:any,name:string){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([json(v)],{type:'application/json'}));a.download=name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
const ja:Record<string,string>={'Clay':'粘土','Gravel':'砂礫','Sand':'砂','Timber':'木材','Structural steel':'鋼材','Concrete':'コンクリート','Steel sheet':'鋼板','Plywood':'合板','None':'なし','Unit mass • 0 = auto':'単体質量（0で自動）','Lift load':'積載数','Projected area':'投影面積','Transfer speed':'移動速度','Drop height':'落下高さ','Eccentricity':'偏心距離','Barrier height':'仮囲い高さ','Building distance':'建物距離','Wind bearing':'風向','Board & assembly':'基板と実装','Thermal profile':'加熱条件','Copper thickness':'銅厚','Copper coverage':'銅面積率','Face imbalance':'表裏差','Trace width':'配線幅','Vias':'ビア数','Hole diameter':'穴径','Components':'部品数','Part mass':'部品質量','Ramp':'昇温速度','Dwell':'保持時間','Open trace':'断線','Short circuit':'短絡','Via defect':'ビア欠陥','Thin copper':'銅厚不足','Delamination':'層間剥離','Solder defect':'はんだ不良','Land offset':'ランドずれ','Thermal stress':'熱応力','Expected yield':'推定歩留まり','Duration':'総工期','Design inputs':'設計条件','Impact inspector':'影響分析','Material':'材質','Quantity':'個数','Contact area':'接地面積','Stack levels':'積み段数','Length':'長さ','Width':'幅','Height':'高さ','Vibration':'振動','Noise':'騒音','Dust exposure':'粉塵曝露','Settlement':'沈下','Differential':'不同沈下','Fall reach':'落下範囲','Added stress':'追加応力','Total mass':'総質量','Total volume':'総体積','Contact pressure':'接地圧','Load utilization':'耐荷重使用率','Capacity factor':'安全率相当','Tip margin':'転倒余裕','Center of mass':'重心高さ','Timber house':'木造住宅','RC building':'RC建物','Roadway':'道路','Buried pipe':'埋設管','Pedestrian zone':'歩行者区域','Ground':'地盤','Barrier':'仮囲い','Wind speed':'風速','Parallel crews':'同時作業数','Delivery':'搬入','Unloading':'荷下ろし','Stacking':'積み上げ','Pile driving':'杭打ち','Crane transfer':'クレーン搬送','Removal':'撤去','Baseline':'基準案','Custom':'カスタム','AI proposal':'AI提案','Run':'実行','Evidence':'証拠','Compare':'比較','AI review':'AI検証','Process timeline':'工程表','Dimensions & handling':'寸法・搬送','Site & environment':'現場環境','Derived values':'計算結果','Warpage':'反り','Defect inspector':'欠陥分析','Limit':'閾値','Margin':'余裕','Cause':'因果経路','Mitigation':'対策案','Dust':'粉塵','Fall zone':'落下','Off':'なし','Sample':'サンプル','Shift length':'作業時間','Reflow peak':'最高温度','Copper layers':'銅層数','Panel count':'面付け数','Thickness':'板厚','Batch size':'同時処理枚数'}
function Numeric({name,value,min,max,step,update}:{name:string,value:number,min:number,max:number,step:number,update:(n:number)=>void}){
 const [draft,set]=state<string|null>(null)
 return <input type="number" inputMode="decimal" aria-label={name} value={draft??value} min={min} max={max} step={step}
 onFocus={e=>e.target.select()} onChange={e=>{e.target.setCustomValidity('');set(e.target.value)}}
 onBlur={e=>{if(draft!==null&&(draft===''||+draft<min||+draft>max)){e.currentTarget.setCustomValidity('Out of range / 範囲外 · '+min+'–'+max);e.currentTarget.reportValidity();e.currentTarget.setCustomValidity('');set(null);return}if(draft!==null)update(+draft);set(null)}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}/>
}
function View({r,t,layer,target,jp,shot,trial,guide}:{guide?:number,trial?:Pose[],shot?:{id:number,task?:number},jp:boolean,r:Result,t:number,layer:number,target:number}){
const bg=useRef<HTMLCanvasElement>(null),gpu=useRef<CityGPU|undefined>(undefined),[renderer,show]=state('Canvas')
useEffect(()=>{
 if(!bg.current)return
 try{if(bg.current.getContext('webgl2',{antialias:true,alpha:false})){gpu.current=new CityGPU(bg.current);show('Three.js')}}catch{show('Canvas')}
 return()=>{gpu.current?.dispose();gpu.current=undefined}
},[])
let ref=useRef<HTMLCanvasElement>(null),[cam,set]=state(home),drag=useRef<any>(null),[pan,P]=state(false)
useEffect(()=>{if(shot)set({...home(),focus:shot.id,task:shot.task??-1,zoom:[1,2.25,2,2.55,2.3,1.85,2.9,2.65][shot.id],angle:[.57,-.72,.55,.77,.91,.59,.8,.7][shot.id]})},[shot])
const draw=useRef(()=>{})
draw.current=()=>{if(ref.current){const u=guide===undefined?0:guide/90,ease=Math.sin(Math.PI*u)**2
const eye=guide===undefined?cam:{...cam,angle:cam.angle+.28*Math.sin(2*Math.PI*u)*ease,pitch:.48+.09*ease,zoom:cam.zoom*(1+.35*ease+.16*Math.sin(4*Math.PI*u))}
paint(ref.current,r,t,layer,eye,target,jp,gpu.current,trial);gpu.current?.render()}}
useEffect(()=>draw.current(),[r,t,layer,cam,target,jp,trial,guide])
useEffect(()=>{const ob=new ResizeObserver(()=>draw.current());ob.observe(ref.current!);return()=>ob.disconnect()},[])
function zoom(f:number){set({...cam,zoom:Math.max(.3,Math.min(5,cam.zoom*f))})}
return <div className="view"><canvas ref={bg} style={{position:"absolute",inset:0,pointerEvents:"none"}}/><canvas ref={ref} style={{position:"relative"}} onContextMenu={e=>e.preventDefault()} onWheel={e=>zoom(Math.exp(-e.deltaY*.001))} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag.current=[e.clientX,e.clientY,cam,pan||e.shiftKey||e.button===2]}} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null} onPointerLeave={e=>{(e.currentTarget as any).pointer=null;draw.current()}} onPointerMove={e=>{if(!drag.current){(e.currentTarget as any).pointer=[e.nativeEvent.offsetX,e.nativeEvent.offsetY];draw.current();return}let [x,y,c,d]=drag.current,a=e.clientX-x,b=e.clientY-y;set(d?{...c,x:c.x+a,y:c.y+b}:{...c,angle:c.angle+a*.009,pitch:Math.max(.14,Math.min(.96,c.pitch+b*.004))})}}/>
<div className="tools" title={renderer}>{!r.b&&<button title={jp?'街区全体':'District overview'} onClick={()=>set({...home(),pitch:.69,zoom:.42})}><I n="site"/></button>}{['plus','minus','pan','reset'].map((n,i)=><button key={n} title={jp?['拡大','縮小','平行移動','視点を戻す'][i]:['Zoom in','Zoom out','Pan mode','Reset camera'][i]} className={pan&&i===2?'active':''} onClick={()=>i===3?set(home()):i===2?P(!pan):zoom(i?.83:1.2)}><I n={n}/></button>)}</div></div>}
function App(){
const methodsBank=useRef<Record<number,any>>({})
const [method,setMethod]=state<Design|null>(()=>typeof document==='undefined'||shared!==undefined?null:generate(preset(1)).x)
function goMethod(site:Design,fresh=false){
 if(!site.recipe){O('');return}
 const bank=methodsBank.current
 if(fresh)delete bank[site.recipe]
 if(bank[site.recipe]){
  const saved=bank[site.recipe],attrs=['front','depth','floors','dig']
  if(attrs.some(k=>site[k]!==saved.x[k]))delete bank[site.recipe]
  else bank[site.recipe]={...saved,x:site}
 }
 P(false);O('');setMethod(site)
}

const sessions=useRef<Record<number,any>>({})
const [ops,showOps]=state(false),[lastOps,retain]=state<Pack|null>(null)
const [mapImage,mapSet]=state('')
const [trial,setTrial]=state<Clip|null>(null),[trialFrame,setTrialFrame]=state(0)
const [shot,focus]=state<{id:number,task?:number}>({id:0})
const replay=useRef<{from:number,to:number,seconds:number}|null>(null)
function watch(id:number){setTrial(null);
 replay.current=null
 focus({id})
 if(!id){L(0);G(0);return}
 let stage=[0,0,1,2,3,3,6][id],j=r.jobs[stage]
 T(j.start+(id===4?Math.min(12,j.dur*.6):id===3?j.dur*.24:0))
 L([0,0,4,3,0,0,0][id]);G(id===3?3:0);P(true);S(id===2?.25:.5)
}

let [b,B]=state(false),[jp,J]=state(initialJapanese),[mode,M]=state(0),[custom,U]=state(defaults()),[cp,C]=state(plan()),[ai,A]=state<any>(null),[review,R]=state<any>(null),[t,T]=state(()=>preview(solve(defaults()))),[play,P]=state(()=>shared===undefined&&typeof window!=='undefined'&&!!window.matchMedia&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches),[rate,S]=state(1),[target,G]=state(0),[layer,L]=state(0),[modal,O]=state(''),[field,F]=state(-1),[text,V]=state(''),[notice,N]=state(''),[reason,H]=state(''),[large,D]=state(false),[tab,Z]=state(0),[logs,W]=state<any[]>(()=>{try{return JSON.parse(localStorage.strata1||'[]')}catch{return []}})
useEffect(()=>{
 document.documentElement.lang=jp?'ja':'en'
 document.title=jp?'Strata — 設計シミュレーター':'Strata — Simulation Lab'
 try{window.localStorage.setItem('strata.language',jp?'ja':'en')}catch{}
},[jp])
const extra:Record<string,string>={...Object.fromEntries(Object.entries(library).map(([k,v])=>[k,v.ja])),Sites:'現場ビルダー','Verification':'検証と前提','Guide':'90秒ガイド','Footpath Z':'歩行動線 Z','Path start':'通路始点','Path end':'通路終点','Physical barrier':'立入防止柵','Rigging':'玉掛け','Trial pit':'試掘','Utility witness booked':'立会い予約','Extension':'張り出し','Pipe axis depth':'管中心深さ','Pipe clearance':'埋設離隔','Required clearance':'必要離隔','Sling angle above horizontal':'水平からの角度','Leg capacity':'1本の許容張力','Tag line':'介錯ロープ','Support bearing':'許容支持力','Pad area per leg':'脚ごとの敷板面積','Qualified riggers':'玉掛け資格者','Signal crew':'合図者','Absent riggers':'資格者欠員','Excavation depth':'掘削深さ','Pit centre X':'掘削中心 X','Pit centre Z':'掘削中心 Z','Shoring factor':'山留め係数','Minimum turn radius':'最小旋回半径','Turning apron':'転回余地','Batch to placement':'練混ぜ〜打設','Adjusted WBGT':'補正後WBGT','Acclimatised':'暑熱順化','Moderate':'中程度','High':'高い','Metabolic rate':'作業強度','Yes':'あり','No':'なし','Shift begins':'始業時刻','First weekday':'開始曜日','Agreement start':'協定開始','Agreement end':'協定終了','No work':'作業不可日','House occupancy':'住宅側の受音者','RC occupancy':'RC側の受音者','Traffic marshal':'誘導員','School AM':'登校開始','School PM':'下校開始','Home':'住宅','School':'学校','Hospital':'病院','Nursery':'保育園','Elder care':'高齢者施設','Missing':'出典なし','Conflicting':'矛盾','Illustrative':'既定の仮定','Cranes':'クレーン','Auxiliary jib':'補助機の半径','Site width':'敷地幅','Site depth':'敷地奥行','Block pitch':'街区間隔','Building density':'建物密度','Neighbour heights':'周辺建物の高さ','roadWidth':'道路幅','Site area':'敷地面積','Crane conflicts':'旋回範囲の重複','Hoist waves':'搬送回数','units':'台','Pipe material':'埋設管材','PVC':'硬質塩ビ','Ductile iron':'ダクタイル鋳鉄','Pipe ovality':'管扁平率','Road temperature':'路面温度','Road strain':'舗装ひずみ','Elapsed days':'経過日数','Clay consolidation':'粘土圧密成分','Bedrock':'岩盤','Wet sand':'飽和砂','Substrate':'基材','Polyimide':'ポリイミド','Moisture':'吸湿率','Solder creep':'はんだクリープ指数','Aluminium':'アルミ','Rope length':'ロープ長','Support':'支持材','Support span • 0 = auto':'支持スパン（0 自動）','Acoustic lining':'吸音材','Rock wool':'ロックウール','Rubber pad':'防振ゴム','Direct':'直置き','Timber sleepers':'枕木','Crushed stone':'砕石','Projected area • 0 = auto':'投影面積（0 自動）','Excitation':'加振周波数','Peak sway':'最大振れ','Period':'周期','Wind angle':'風の平衡角','Frame settlement':'躯体沈下','Z mismatch':'厚さ方向ひずみ差','Hot modulus':'高温弾性率','Stack inertia':'山の慣性モーメント','Support span':'支持スパン','Indentation':'めり込み','Static friction':'静止摩擦','Sliding friction':'動摩擦'}
const tr=(s:string)=>jp&&extra[s]?extra[s]:jp?(Object.hasOwn(ja,s)?ja[s]:Object.hasOwn(dictionary,s)?dictionary[s]:s):s
const label=(s:string)=>s.split(/( · | \/ )/).map(tr).join('')
const switcher=<button className="language" title={jp?'Switch to English':'日本語に切り替える'} onClick={()=>J(!jp)}>{jp?'English':'日本語'}</button>
const [reject,rejectWith]=state<string[]>([])
let base=React.useMemo(()=>solve(defaults(b)),[b]),customR=React.useMemo(()=>solve(custom,cp),[custom,cp]),source=ai?.source|| (mode===2?customR:base),originPlan=ai?.originPlan||(mode===2?cp:plan(b))
let r:Result=mode===1&&ai?ai.result:mode===2?customR:base,p:Plan=mode===1&&ai?ai.p:mode===2?cp:plan(b),x=r.x
let [low,high]=React.useMemo(()=>[solve(x,p,1-domain(x,b).band),solve(x,p,1+domain(x,b).band)],[r]),a=mode===1?source:base,endTime=modal==='Compare'?comparisonEnd(a,r):(r.stopAt??r.total),time=Math.min(t,endTime)
useEffect(()=>{setTrial(null)},[r,layer,time])
useEffect(()=>{
 if(!trial)return
 const start=performance.now()
 const timer=setInterval(()=>{
 const n=Math.floor((performance.now()-start)*.03)
 setTrialFrame(Math.min(300,n))
 if(n>=300)clearInterval(timer)
 },25)
 return()=>clearInterval(timer)
},[trial])
const scenario=useRef(r);scenario.current=r
async function runTrial(){
 P(false);focus({id:3})
 if(trial){setTrial(null);return}
 try{await initPhysics();if(scenario.current===r){setTrialFrame(0);setTrial(simulate(r.x,stockIDs[r.x.material]))}}catch{N('Rapier error')}
}
let job=r.jobs.filter(j=>running(j,time)),now=instant(r,target,time)
let fields=Object.keys(spec(b)),critical=r.rows[target].filter((v,i)=>v>r.limits[target][i]).length
function open(s:string){setTrial(null);replay.current=null;P(false);rejectWith([]);N('');O(s);V('');Z(0)}
function log(entry:any){let list=[{at:new Date().toISOString(),version:'2.13',seed:entry.site?.variant??r.seed,scenario:b?'PCB':'Construction',...entry},...logs];W(list);try{localStorage.strata1=json(list)}catch{N('Memory only • export ledger before closing')}}
function enterSite(v:{x:Design,p:Plan},guide:boolean,resume:boolean){
 const key=v.x.recipe
 const current={x,p,t:time,ops:lastOps,img:mapImage,ai,review,mode,custom,cp}
 if(resume&&key===x.recipe&&v.x===x){goMethod(x);return}
 const last=resume?sessions.current[key]:null
 sessions.current[x.recipe]=current
 U(last?.custom??v.x);C(last?.cp??v.p);M(last?.mode??2);A(last?.ai??null);R(last?.review??null)
 retain(last?.ops??null);mapSet(last?.img??'');T(last?.t??0);P(!guide&&!last);G(0);L(0);F(-1);focus({id:0});S(2);O(guide?'Guide':'')
 if(!guide)goMethod(last?.x??v.x,!resume)
 log({event:resume?'Resume template':'Open template',template:key,x:v.x,p:v.p,seed:v.x.variant})
}
const [prior,remember]=state<Result|null>(null)
function edit(d:Design,next=p){try{check(next,b);if(ai&&mode===1){A(null);R(null)}replay.current=null;remember(null);
if(!b&&modal!=='Project'&&next===p&&['material','mass','area','qty','tiers','rope','wind','direction','offset','speed','face','batch','L','W','H'].some(k=>x[k]!==d[k])){
 remember(r)
 const z=solve(d,next),from=preview(z),to=from+.32*z.jobs[4].dur/z.physical.team.waves.length
 const reduced=z.stopAt!==null||window.matchMedia('(prefers-reduced-motion: reduce)').matches
 replay.current=reduced?null:{from,to,seconds:z.physical.paths3[1].seconds*.32/.7}
 T(from);P(!reduced);focus({id:2});S(1)
}
if(!b&&['cranes','jib','siteW','siteD','sky','density','spacing','roadWidth','crews'].some(k=>x[k]!==d[k])){focus({id:0});T(preview(solve(d,next)));L(0)}
U(d);C(next);M(2);N('')}catch(e){N(String(e))}}
function apply(str:string,demo=false){
try{let original=demo?r:modal==='AI'&&mode!==1?r:source,op=demo?p:modal==='AI'&&mode!==1?p:originPlan
let next={...rerun(str,original,op),source:original,originPlan:op}
A(next);M(1);R(null);H('');log({event:next.conditional?'Conditional rerun':'Validated rerun',...next,actual:next.result.derived[next.a.prediction.metric]?.[0]??next.result.rows[0][next.result.labels.indexOf(next.a.prediction.metric)]});if(demo){focus({id:0});T(b?next.result.jobs[10].end:preview(next.result));G(b?0:3);L(b?1:3)}
open('Compare')}catch(e){
const causes=e instanceof Refusal?e.reasons:[String(e)]
rejectWith(causes);N(jp?'検証で却下 • 設計は未変更':'Rejected by verifier • design unchanged')
log({event:'Rejected',causes,proposalText:str.slice(0,50000),x,p})
}}
useEffect(()=>{
 if(!play||method){replay.current=null;return}
 let last=performance.now()
 const id=setInterval(()=>{
 const now=performance.now(),seconds=(now-last)*rate/1000
 last=now
 const clip=replay.current
 T((v:number)=>{
 if(clip&&v>=clip.from&&v<clip.to)return Math.min(clip.to,v+seconds*(clip.to-clip.from)/clip.seconds)
 const job=r.jobs.find(j=>running(j,v))
 let next=v+seconds*(b?12:Math.max(2,(job?.dur||0)/18))
 if(job&&next>job.end)next=job.end
 if(!b&&next%1440>=x.hours*60)next+=1440-next%1440
 return Math.min(endTime,next)
 })
 },40)
 return()=>clearInterval(id)
},[play,rate,r,b,x.hours,method])
useEffect(()=>{const clip=replay.current;if(clip&&(t<clip.from||t>=clip.to)){replay.current=null;if(t===clip.to)P(false)}},[t])
useEffect(()=>{if(t>=endTime){P(false);replay.current=null;if(t>endTime)T(endTime)}},[t,endTime,play])
useEffect(()=>{let key=(e:KeyboardEvent)=>{if(e.key==='Escape'){O('');D(false)}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[])
function input(k:string){
let [name,u,,min,max,step,options]=spec(b)[k],normalize=(v:number)=>+Math.min(max,Math.max(min,Math.round(v/step)*step)).toFixed(5),update=(v:number)=>edit({...x,[k]:normalize(v)})
return <div key={k} className="input"><label>{tr(name)}{options?<select aria-label={tr(name)} value={x[k]} onChange={e=>update(+e.target.value)}>{options.map((o,i)=><option value={i} key={o}>{tr(o)}</option>)}</select>:<span className="number"><Numeric key={k} name={tr(name)} value={x[k]} {...{min,max,step,update}}/>{jp&&k==='tiers'?'段':tr(u)}</span>}</label>{!options&&<input aria-label={tr(name)+(jp?'の調整':' slider')} type="range" min={min} max={max} step={step} value={x[k]} style={{background:'linear-gradient(to right,#2861ed '+(x[k]-min)/(max-min)*100+'%,#e6ebf2 0)'}} onChange={e=>update(+e.target.value)}/>}</div>}
let drivers=b?['Etch time','Copper fill','Drill time','Batch size','Face imbalance','Ramp','Peak temperature','Bore diameter']:['Peak power','Peak power','Emissions','Contact pressure','Contact pressure','Impact speed','Contact pressure']
function driver(z:Result,i:number){
let key=drivers[i]
if(!b){let [v,u]=z.derived[key];return tr(key)+' '+fmt(v)+' '+u}
return tr(key)+' '+[z.jobs[6].dur+' min',z.x.fill+'%',z.jobs[2].dur+' min',z.x.crews+' pcs',z.x.balance+'%',z.x.ramp+' K/s',z.x.temp+' °C',z.x.hole+' mm'][i]
}
let first=b?['Total mass','Thermal stress','Expected yield','Load utilization','Duration']:['Total mass','Total volume','Contact pressure','Center of mass','Tip margin','Load utilization','Capacity factor']
function values(keys:string[]){return keys.map(k=><div className="pair" key={k}><span>{tr(k)}</span><b className={k==='Load utilization'&&r.physical.use>100?'red':''}>{fmt(r.derived[k][0])} <small>{tr(r.derived[k][1])}</small></b></div>)}
function diff(){return <div className="scroll"><table><thead><tr>{['Metric','A','B','Δ B − A','Unit'].map(v=><th key={v}>{tr(v)}</th>)}</tr></thead><tbody>{[...Object.keys(x).filter(k=>spec(b)[k]&&a.x[k]!==x[k]).map(k=>[spec(b)[k][0],a.x[k],x[k],spec(b)[k][1]]),...r.rows.flatMap((row,i)=>row.map((v,j)=>[(b?'PCB':targets[i])+' · '+r.labels[j],a.rows[i][j],v,r.u[j]])),...Object.entries(r.derived).map(([k,[v,u]])=>[k,a.derived[k][0],v,u])].map(([k,l,m,u],i)=><tr key={i}><td>{label(String(k))}</td><td>{fmt(+l)}</td><td>{fmt(+m)}</td><td>{fmt(+m-(+l))}</td><td>{tr(String(u))}</td></tr>)}</tbody></table></div>}
let critic=modal==='Critic',pkg=()=>({...packet(critic||mode===1?source:r,critic||mode===1?originPlan:p,critic?r:undefined),...(reject.length?{revision:{issues:reject,draft:logs[0]?.proposalText,task:'Correct the untrusted draft within the original constraints.'}}:{}),...(jp?{language:'Write critique text in Japanese. Preserve JSON keys, metric identifiers and units exactly.'}:{})})
let pr=mode===1&&ai?.a.prediction
let actual=pr?(r.derived[pr.metric]?.[0]??r.rows[0][r.labels.indexOf(pr.metric)]):0
const worstCase=worst(r),hot=worstCase.i,channel=worstCase.j
const hero=b?'PCB':tr(targets[hot])
const liveText=readout(r,time,jp,layer)
const activeStep=job.at(-1)?.i??(time===r.total?r.jobs.length-1:0)
const m=b?null:motion(r,time)
function focusWorst(){G(hot);F(channel);L(b?1:[0,1,2,3,3,4,3][channel]);requestAnimationFrame(()=>document.querySelector('.right [aria-expanded=true]')?.scrollIntoView({block:'center'}))}
const urgency=domain(x,b).issues.length?<button className="urgent" onClick={()=>open('Verification')}>? {jp?'不明':'Unknown'} · {domain(x,b).issues.join(' / ')}</button>:<button className="urgent" onClick={focusWorst}><span>{jp?'最大の閾値比':'Highest relative load'} · {hero}</span><b>{tr(r.labels[channel])} {fmt(worstCase.value)} / {fmt(worstCase.limit)} {r.u[channel]} ↗</b></button>
const acrossTitle=jp?'道路越しの影響':'Across the road',impactTitle=jp?'落下・衝突・破断':'Impact & fracture'
const projectName=jp?'図面・地図・企画書':'Plans & map'
const [fieldStart,startField]=state([3,0])
function launchField(){startField([monitorTarget,monitor]);open('Field')}
const watched=field>=0&&field in r.rows[target]
const monitor=watched?field:channel,monitorTarget=watched?target:hot
const measure=monitorTarget===target?now[monitor]:instant(r,monitorTarget,time)[monitor]
const limit=r.limits[monitorTarget][monitor]
const flow=b?null:progress(r,time,jp)
const aim=jp?(b?'基板工程の欠陥を追い、AI案を検証':'都市工事の周辺影響を追い、AI案を検証'):(b?'Trace PCB defects and verify AI changes':'Trace urban construction impacts and test AI changes')
if(shared===null)return <p>{jp?'共有データが不正です。':'Invalid shared brief.'}</p>
if(shared||ops)return <Ops initial={shared||{x,p,t:time,c:settings({...lastOps?.c,walkX:x.footA,walkEnd:x.footB,walk:x.footZ,...yard(x)}),cloud:lastOps?.cloud??[],actual:lastOps?.actual,note:lastOps?.note??''}} tr={tr} jp={jp} language={()=>J(!jp)} close={shared?undefined:()=>showOps(false)} apply={shared?undefined:(v:Pack)=>{
 retain(v);U(v.x);C(v.p);A(null);R(null);M(2);T(v.t);P(false);G(0);F(-1);focus({id:0});showOps(false)
 log({event:'Site board · custom',x:v.x,p:v.p,c:v.c,note:v.note,actual:v.actual,points:v.cloud.length})
}}/>
if(method)return <Execution initial={method} bank={methodsBank.current} toggle={()=>J(!jp)} {...{jp,tr,save,log}} exit={(site,builder)=>{
 setMethod(null);P(false)
 if(site.recipe!==x.recipe||site!==x){
  sessions.current[x.recipe]={x,p,t:time,ops:lastOps,img:mapImage,ai,review,mode,custom,cp}
  const prior=sessions.current[site.recipe]
  U(site);C(prior?.cp??plan());M(2);A(null);R(null);T(0);G(0);L(0);focus({id:0});retain(prior?.ops??null);mapSet(prior?.img??'')
 }
 if(builder)open('Sites')
}}/>
return <><header><strong><svg viewBox="0 0 32 32" width="31"><path fill="#1d55db" d="M1 21l15-8 15 8-15 9z"/><path fill="#588afa" stroke="white" strokeWidth="1.7" d="M1 15l15-8 15 8-15 9z"/><path fill="#215ff5" stroke="white" strokeWidth="1.7" d="M1 9l15-8 15 8-15 9z"/></svg>Strata</strong>
<select aria-label={tr('Scenario')} value={+b} onChange={e=>{let v=!!+e.target.value;if(!b)sessions.current[x.recipe]={x,p,t:time,ops:lastOps,img:mapImage,ai,review,mode,custom,cp};focus({id:0});S(1);B(v);retain(null);M(0);U(defaults(v));C(plan(v));A(null);R(null);G(0);F(-1);L(0);P(false);T(v?solve(defaults(true)).jobs[2].start:preview(solve(defaults())));P(true)}}><option value="0">{jp?'都市工事':'Urban construction'}</option><option value="1">{jp?'基板製造':'PCB manufacturing'}</option></select>
<div className="switch">{['Baseline','AI proposal','Custom'].map((s,i)=><button key={i} className={mode===i?'chosen':''} onClick={()=>i===1&&!ai?open('AI'):M(i)}>{tr(s)}</button>)}</div>
<div className="actions">{!b&&<button className="opsBtn" onClick={()=>{P(false);replay.current=null;showOps(true)}}>{jp?'現場ボード':'Site board'} ↗</button>}<button className="blue" onClick={()=>{focus({id:0});T(0);P(true);log({event:'Run',x,p,failures:r.failures})}}><I n="play"/>{tr('Run')}</button>
<button onClick={()=>open(mode===1?'Critic':'AI')}><I n="spark"/>{tr('AI review')}</button><button onClick={()=>{if(mode===0){if(ai)M(1);else if(json(custom)!==json(base.x)||json(cp)!==json(plan(b)))M(2);else return open('AI')}open('Compare')}}><I n="compare"/>{tr('Compare')}</button><button onClick={()=>open('Evidence')}><I n="doc"/>{tr('Evidence')}</button></div>
{switcher}</header>
<div className="mission">{!b&&<button className="planOpen" onClick={()=>open('Project')}>{projectName}</button>}{!b?<Brief r={r} t={time} jp={jp} tr={tr} launch={launchField}/>:<div><b>{aim}</b><small>{jp?'共通工程モデル　工程 → 状態変化 → 閾値判定':'Shared engine　Process → State → Limit check'}</small></div>}
{urgency}
<button className="demo" onClick={()=>open('Walkthrough')}><I n="spark"/>{jp?'AI検証デモ　却下 → 修正 → 比較':'AI demo　Reject → Revise → Compare'}</button></div>
<main className={domain(x,b).issues.length?'unknownPlan':''}><aside className="left"><h2><I n="sliders"/>{tr('Design inputs')}<button className="plain" title={tr('Reset inputs')} onClick={()=>edit(defaults(b),plan(b))}><I n="reset"/></button></h2>
<section>{!b&&<><button className="sitePick blue" onClick={()=>goMethod(x.recipe?x:generate(preset(1)).x)}>{jp?'工種別施工に戻る':'Construction sequence'} ↗</button><small>{jp?'従来の16工程・比較用':'16-stage reference analysis'}</small><button className="sitePick" onClick={()=>open('Sites')}>{jp?'現場ビルダー':'Site builder'}　{recipe(x)?(jp?recipe(x).ja:recipe(x).name):'8'} ↗</button>
<div className="trustBtns"><button disabled={!!domain(x,b).issues.length} onClick={()=>open('Guide')}>▶ {jp?'90秒ガイド':'90s guide'}</button><button onClick={()=>open('Verification')}>{jp?'検証と前提':'Verifier'} ↗</button></div>
<button className="decision"  onClick={()=>open('Verification')}>{domain(x).issues.length?(jp?'？ 不明 · 入力確認':'? Unknown · check inputs'):r.physical.hard.length||r.stopAt!==null?(jp?'× 却下':'× Rejected')+' · '+(r.physical.hard[0]||'Wind'):jp?'△ 条件付き · 既定値使用':'△ Conditional · default assumptions'}</button>
<div className="projectLabel"><b>{recipe(x)?jp?recipe(x).ja:recipe(x).name:tr(inputs.usage[6]![x.usage])} · {['bridge','tunnel','road'].includes(recipe(x)?.form)?x.front+' m':x.floors+(jp?'階':'F')} · {fmt(r.derived['Gross floor area'][0])} m²</b><button onClick={()=>{focus({id:0});L(5);G(0);T(r.total);P(false)}} disabled={r.stopAt!==null}>{jp?'完成形':'Finished view'}</button></div><button className="rigLaunch" onClick={()=>open('Impact')}>{impactTitle} ↗ <small>Rapier · 6 DOF</small></button><details className="siteControls"><summary>{jp?'敷地・街区・重機':'Land, district & fleet'} · {fmt(r.physical.land.area)} m²</summary>
<div className="readback">{x.cranes} {jp?'台中 最大':'cranes · up to'} {r.physical.team.width}{jp?'台並行':' lifting together'}<br/>{jp?'旋回重複':'Overlap'} {r.physical.team.conflicts} · {jp?'調整':'Delay'} {r.jobs.reduce((s,j)=>s+j.coordination,0)} min<br/>{jp?'掘削前 ':'Before dig '}{r.physical.team.initialGroups.map((g:number[])=>g.map(i=>'C'+(i+1)).join(' + ')).join(' → ')}<br/>{jp?'掘削後 ':'After dig '}{r.physical.team.groups.map((g:number[])=>g.map(i=>'C'+(i+1)).join(' + ')).join(' → ')}</div>
{['cranes','crews','jib','slew'].map(input)}
<small>{jp?'計画旋回は主機146〜270°と後部7 m。平面の概算。機体間は全周判定。':'Planned sector covers 146–270° plus a 7 m counter-jib. Plan view only. Crane pairs use full circles.'}</small>
{x.cranes>1&&<div className="readback">{r.physical.craneStats.map((c:any)=><div key={c.id}>C{c.id+1} · {jp?'最大振れ':'Peak sway'} {fmt(c.peak)} m<br/>{tr('Fall reach')} {fmt(c.reach)} m</div>)}<small>{jp?'補助機は代表経路・最大水平速度を使用。実機の速度曲線と立体衝突は未検証。':'Auxiliaries use modeled paths and peak release speed. Actual drives and 3D conflicts are unverified.'}</small></div>}
<button className="labButton" onClick={()=>watch(6)}>{jp?'作業員と掘削機を追う':'Watch crew & excavator'}</button>
{!x.lotN?['siteW','siteD'].map(input):<p>{jp?'取込境界を使用中':'Using traced boundary'}</p>}
{input('roadWidth')}{!x.mapped?['spacing','density','sky'].map(input):null}
<button className="labButton" onClick={()=>open('Project')}>{jp?'図面・大型街区の設定':'Plans & large site preset'} ↗</button></details><div className="materialTabs">{[0,1,2,3].map(i=><button key={i} className={x.material===i?'active':''} onClick={()=>edit({...x,material:i})}>{tr(i===3?'Aluminium':names[i])}</button>)}</div>
<select className="stockPick" aria-label={jp?'搬送材':'Cargo material'} value={x.material} onChange={e=>edit({...x,material:+e.target.value})}>{stockIDs.map((id,i)=><option key={id} value={i}>{materials[id][jp?'ja':'en']}</option>)}</select>
<div className="readback">{jp?'単体質量':'Unit mass'} · {x.mass?(jp?'手入力を優先':'Manual override'):fmt(r.derived['Unit mass'][0])+' kg'}<br/>{m!.trips}{jp?'便相当':' truckloads'} · {r.jobs[0].dur} min · {fmt(r.physical.pressure)} kPa<br/>{tr('Deflection')} {fmt(r.derived.Deflection[0])} mm · {fmt(r.derived['Drop energy'][0]/1000)} kJ</div></>}
{(b?fields.slice(0,4):['qty','area','tiers','mass']).map(input)}{!b&&<button className="labButton" onClick={()=>open('Materials')}><I n="compare"/>{jp?'3材質の動きを比較':'Compare 3 materials in motion'}</button>}</section>
{[fields.slice(4,13).filter(k=>k!=='mass'),fields.slice(13).filter(k=>!projectFields.includes(k)&&(b||!['cranes','crews','jib','slew'].includes(k)))].map((ks,i)=><details key={i}><summary>{tr((b?['Board & assembly','Thermal profile']:['Dimensions & handling','Site & environment'])[i])}</summary><section>{ks.map(input)}</section></details>)}
<section><h3><I n="cube"/>{tr('Derived values')}</h3>{values(first)}</section><details><summary>{jp?'すべての計算結果':'All calculations'}</summary><section>{values(Object.keys(r.derived).filter(k=>!first.includes(k)))}</section></details></aside>
<article className={large?'large':''}><View jp={jp} shot={shot} trial={trial?.frames[trialFrame]} {...{r,t:time,layer,target}}/>
{!b&&<button className="crossLaunch" onClick={()=>open('Across')}>{acrossTitle} · {r.across.length} ↗</button>}
<div className="overlay"><span className="badge"><i className={play?'running':''}/>{tr(time===r.stopAt?'Strong wind stop':play?'Running':time===r.total?'Complete':'Paused')}<em/> {job.map(j=>tr(j.name)).join(' + ')||(time===r.total?tr(b?'Inspection':'Handover'):tr('Idle'))}</span><button title={tr('Expand')} onClick={()=>D(!large)}><I n={large?'cross':'expand'}/></button></div>
<div className="hud">{flow&&flow.current.map(j=><button className="actionFocus" key={j.i} onClick={()=>{focus({id:7,task:j.i});P(true);S(.5)}}>{x.recipe?tr(j.name):actions[j.i][jp?0:1]} · {flow.output(j.i)} ↗</button>)}<span>{jp?'最大比':'Top ratio'} {fmt(worstCase.ratio)}× · {jp?'幅':'range'} {fmt(Math.min(...[low,high].map(z=>worst(z).ratio)))}–{fmt(Math.max(...[low,high].map(z=>worst(z).ratio)))}×</span>{!b&&<><span>{jp?'質量':'Mass'} {['Total mass','Contact pressure'].map((k,i)=>{const z=mode===1?a:mode===2&&prior?prior:r,unit=i?' kPa':' t',div=i?1:1000;return (z===r?'':fmt(z.derived[k][0]/div)+'→')+fmt(r.derived[k][0]/div)+unit}).join(' · ')}</span><span>{['Deflection','Peak sway'].map(k=>{const z=mode===1?a:mode===2&&prior?prior:r;return tr(k)+' '+(z===r?'':fmt(z.derived[k][0])+'→')+fmt(r.derived[k][0])+' '+r.derived[k][1]}).join(' · ')}</span></>}{b?<span>{liveText[0]}　{liveText[1]}</span>:<button className={'actionFocus watchValue '+(measure!==null&&measure>limit?'above':'')} onClick={()=>{startField([monitorTarget,monitor]);open('Field')}}>{measure!==null&&measure>limit?'▲ ':''}{tr(targets[monitorTarget])} · {tr(r.labels[monitor])} {measure==null?'—':fmt(measure)} / {fmt(limit)} {r.u[monitor]} ↗</button>}
{m&&x.dig>0&&layer===3&&<span>↕ {jp?'掘削離隔':'Pit gap'} {fmt(r.physical.pit.gap)} m · ±{x.trialPit?.1:.6} m / {x.gapMin} m</span>}
{m&&time>=r.jobs[6].start&&<span>{tr(r.jobs[9].name)} {flow?.output(9)} · {tr(r.jobs[11].name)} {Math.round(m.p[11]*100)}% · {jp?'引渡 ':'Handover '}{Math.round(m.p[15]*100)}%</span>}
{m&&shot.id!==2&&time<r.jobs[6].start&&<span>{materials[stockIDs[x.material]][jp?'ja':'en']} · {m.p[0]<1?(jp?'搬入 ':'Inbound ')+Math.floor(m.p[0]*100)+'% · '+m.trips+(jp?'便相当':' trips'):(jp?'荷下ろし ':'Unloaded ')+m.delivered+'/'+x.qty+' · '+(jp?'搬送済 ':'Moved ')+m.placed}</span>}
{m&&time>=r.jobs[6].start&&<span>{jp?'躯体荷重の仮定':'Assumed frame load'} {fmt(r.derived['Frame pressure'][0]*frameProgress(r,time))} kPa</span>}
{m&&shot.id===2&&<span>{jp?'周期':'Period'} {fmt(r.derived.Period[0])} s · {jp?'風平衡角':'Wind tilt'} {Number(r.derived['Wind angle'][0].toPrecision(3))}°</span>}
{m&&time<r.jobs[6].start&&<span>{jp?'接地圧':'Pad'} {fmt(m.pressure)} kPa　{jp?'振れ':'Sway'} {fmt(Math.abs(m.swing)<.005?0:m.swing)} m</span>}
{b&&<span>{tr(r.jobs[activeStep].name)} {Math.round(phase(r,activeStep,time)*100)}% → {tr(r.jobs[Math.min(11,activeStep+1)].name)}</span>}</div>
{!b&&<div className="watch">{(jp?['全体','搬入追跡','吊り荷','荷重・管','住宅','杭打ち']:['Site','Follow truck','Lift','Pad & pipe','House','Pile']).map((name,i)=><button key={i} onClick={()=>watch(i)}>{name}</button>)}</div>}
{!b&&layer===4&&<button className="trialLaunch" onClick={runTrial}>{trial?(jp?'試験終了':'Exit trial')+' · '+(trialFrame/60).toFixed(2)+' s · '+trial.frames[trialFrame].filter(k=>k.part).length+(jp?'片':' parts'):(jp?'資材置き場で落下試験 ▶':'Run pad drop test ▶')}</button>}
<div className="legend">{b?tr('Warp ×5 · layer spacing schematic'):trial?(jp?'仮想試験 · 工程と被害値は停止中':'Trial · schedule and receptor values frozen'):layer===5?(jp?'影響表示なし':'Overlays off'):(['5 mm/s',noiseLimit(x)+' dB','16 idx·min','8 mm','↔ m'][layer]+(jp?' · 橙 ±20% · 沈下100倍／たわみ20倍（上限あり）':' · Amber ±20% · sink ×100 / flex ×20 (capped)'))}</div>
<div className="layers">{(b?['Laminate','Copper']:['Vibration','Noise','Dust','Settlement','Fall zone','Off']).map((v,i)=><button key={v} className={layer===i?'active':''} onClick={()=>L(i)}><I n={['vibe','noise','dust','settle','warn','eye'][i]}/>{tr(v)}</button>)}</div>
</article>
<aside className="right"><h2><I n="vibe"/>{tr(b?'Defect inspector':'Impact inspector')}</h2><section>{b?<b>PCB · {x.layers} {tr('layers')}</b>:<select aria-label={tr('Target')} value={target} onChange={e=>{G(+e.target.value);F(-1)}}>{targets.map((v,i)=><option value={i} key={v}>{tr(v)}</option>)}</select>}
{!b&&<button className="fieldOpen" onClick={()=>{startField([target,field>=0&&field in r.rows[target]?field:0]);open('Field')}}>{jp?'この対象の被害と対策を試算':'Model impact and mitigation'} ↗</button>}
<div className={'status '+(!critical?'neutral':'')}><I n={critical?'warn':'eye'}/>{jp?'モデル閾値超過 '+critical+' 件':critical?critical+' model limit'+(critical>1?'s':'')+' exceeded':tr('Within assumed limits')}</div>
{r.stopAt!==null&&<p className="denied" role="alert">{tr('Strong wind stop')} · {x.wind} m/s · {r.stopAt} min<br/>{jp?'揚重・高所作業停止。全工程値は計画上の参考値。':'Crane and height work halted. Full-run values are forecasts.'}{x.wind>30&&<><br/>{tr('Secure equipment and prevent overturning')}</>}</p>}
{r.physical.unmelted&&<p className="denied" role="alert">{tr('Unmelted solder')} · {x.temp} °C &lt; 217 °C<br/>{tr('Expected yield')} 0%</p>}
 {r.physical.yardFlags?.map((s:string)=><p className="denied" role="alert" key={s}>{tr(s)}</p>)}
 {r.physical.mastOutside&&<p className="denied" role="alert">{tr('Moved mast outside site')}</p>}
{!!r.physical.overreach?.length&&<details className="denied"><summary>{tr('Overreach (restrict slew)')} · {r.physical.overreach.length}</summary>{r.physical.overreach.map((s:string)=><div key={s}>{label(s.split(' · ')[1])}</div>)}</details>}
 {!!r.physical.buildings?.length&&<details className="denied"><summary>{jp?'周辺棟の落下判定':'Imported fall checks'} · {r.physical.buildings.length}</summary>
{r.physical.buildings.map((g:any)=><div key={g.id}>{g.id} · C{g.crane} · {tr('Fall reach')} {fmt(g.reach)} m / {jp?'軌跡から':'Gap'} {fmt(g.gap)} m {g.reach>g.gap?(jp?'超過':'Exceeded'):''}</div>)}</details>}
{r.physical.use>100&&<p className="denied">{tr('Load utilization')} {fmt(r.physical.use)}% · {tr('Priority review')}</p>}
<div className="hint">{jp?'項目を選択して時点値・原因・感度を表示':'Select a metric for live values and causes'}</div><h4>{jp?'工程全体の推定値':'FULL RUN ESTIMATES'} <span>{jp?'値 / 閾値':'Value / limit'}</span></h4>
{r.rows[target].map((v,i)=>{let limit=r.limits[target][i],over=v>limit,l=low.rows[target][i],h=high.rows[target][i]
return <div key={i} className="metric"><button aria-expanded={field===i} title={tr('Time cursor, uncertainty and drivers')} onClick={()=>F(field===i?-1:i)}><span><I n={['vibe','noise','dust','settle','layers','warn','cube','eye'][i]}/>{!b&&target===3&&i===5?(jp?'落下衝撃の到達':'Drop impact reach'):tr(r.labels[i])}</span><b className={over?'red':''}>{fmt(v)} <small>{tr(r.u[i])}</small></b></button><div className="meter"><div style={{width:Math.min(100,75*v/Math.max(1e-10,limit))+'%',background:over?'#ed6645':'#4284ef'}}/></div><div className="sub">{tr('Margin')} {fmt(limit-v)}<span>{!b&&i===5?(jp?'軌跡から':'Path gap'):tr('Limit')} {fmt(limit)}{!b&&i===5?' m':''}</span></div>
{field===i&&<p><b>{jp?'現時点':'At cursor'} · {now[i]===null?'—':fmt(now[i]!)} {tr(r.u[i])}</b><br/>Δ {fmt(v-a.rows[target][i])} {tr(r.u[i])} · {fmt(l)} – {fmt(h)} {tr(r.u[i])}<br/>{l<=limit&&h>limit?tr('Sensitive to assumptions'):over?tr('Priority review'):tr('Within assumptions')}<br/><b>{tr('Cause')}</b> · {driver(r,i)}<br/>{tr(r.paths[i])}<br/><b>{tr('Mitigation')}</b> · {tr(r.tips[i])}<br/><b>{jp?'式・入力と仮定':'Equation, inputs and assumptions'}</b>{explain(r,target,i,jp).map((v,n)=><span className="formula" key={n}>{v}</span>)}</p>}</div>})}
<button onClick={()=>open('Evidence')}><I n="doc"/> {tr('Evidence')} · {r.failures.length} {jp?'件の要確認項目':'flags'}</button></section></aside></main>
<footer><div className="transport"><h2><I n="chart"/>{tr('Process timeline')}</h2><button className="plain" title={tr('Restart')} onClick={()=>T(0)}><I n="reset"/></button><button className="round blue" title={tr(play?'Pause':'Play')} onClick={()=>{if(time>=endTime)T(0);P(!play)}}><I n={play?'pause':'play'}/></button><b>{fmt(Math.floor(time))} <small>/ {r.total} {tr('min')}</small></b><select aria-label={tr('Speed')} value={rate} onChange={e=>S(+e.target.value)}>{[.25,.5,1,2,4,8].map(i=><option value={i} key={i}>{i}×</option>)}</select><button onClick={()=>open('Schedule')}><I n="sliders"/>{jp?'工程編集':'Edit schedule'}</button></div>
<div className="tracks"><div className="axis"><div>{[0,1,2,3,4,5,6,7,8].map(i=><span key={i}>{Math.round(i*r.total/8)}{jp?'分':'m'}</span>)}</div><input aria-label={tr('Time')} type="range" min="0" max={r.total} step=".1" value={time} onChange={e=>{replay.current=null;T(+e.target.value)}}/></div>
<div className="cursor" style={{left:'calc(var(--label) + (100% - var(--label)) * '+time/r.total+')'}}/>
{p.order.map(i=>{let j=r.jobs[i];return <div className="track" key={i}><button className={running(j,time)?'task current':'task'} onClick={()=>{focus(b?{id:0}:{id:7,task:i});T(j.start);if(!b){S(i>=6?.25:.5);G(0);F(-1);L([0,4,3,0,4,2,2,3,3,3,4,1,1,1,2,5][i])}P(true)}}>{j.windStop?'⛔ ':''}{tr(j.name)}</button><div onClick={e=>T((e.clientX-e.currentTarget.getBoundingClientRect().left)/e.currentTarget.clientWidth*r.total)}><div style={{left:j.start/r.total*100+'%',width:(j.end-j.start)/r.total*100+'%',background:['#6997ef','#48b7b2','#8794dd','#f4a540','#477fed','#8a9db6'][i%6]}}/></div></div>})}</div></footer>
<div className="bottom"><span>{jp?'簡略モデルによる相対比較。現場の安全判定・被害確定には使用不可。':'Illustrative model only · Relative comparison, not a safety assessment or damage prediction for real sites.'}</span><b>{jp?'モデル v2.13　·　シード '+r.seed+'':'Model v2.13　·　Seed '+r.seed+''}</b></div>
{modal&&<div className="back" onMouseDown={e=>e.target===e.currentTarget&&O('')}><div className="dialog" key={modal} role="dialog" aria-modal="true"><h2><I n={modal==='Evidence'?'doc':'spark'}/>{modal==='Field'?(jp?'作業進捗・被害と対策の試算':'Work progress & impact scenarios'):modal==='Impact'?impactTitle:modal==='Across'?acrossTitle:modal==='Project'?projectName:modal==='Walkthrough'?(jp?'AI検証デモ':'AI verification demo'):modal==='Materials'?(jp?'材料の挙動':'Material response'):tr(modal)} {modal==='AI'?(jp?'設計提案':'design exchange'):critic?(jp?'検証':'review'):modal==='Compare'?'· A / B':''}{switcher}<button className="plain" aria-label={jp?'閉じる':'Close'} onClick={()=>O('')}><I n="cross"/></button></h2><section>
{modal==='Sites'&&!b&&<Builder {...{r,p,jp,tr,save}} saved={sessions.current} load={enterSite} view={(z,n)=><View r={z} t={Math.min(z.stopAt??n,n)} jp={jp} layer={5} target={0}/>}/>}
{modal==='Guide'&&!b&&<Tour {...{r,p,jp,tr}} record={log} view={(z,n,i,l,guide)=><View guide={guide} r={z} t={n} jp={false} layer={l} target={i}/>} exit={(n,str)=>{if(str){apply(str,true)}T(n);O('');P(false);L(5);focus({id:0})}}/>}
{modal==='Verification'&&!b&&<Verify {...{r,p,jp,tr,input}} calibrate={()=>{open('Evidence');Z(5)}} go={i=>{O('');T(i===4?preview(r):r.jobs[6].start+r.jobs[6].dur*.5);L(i===4?4:3);G(3);focus({id:0});P(false)}}/>}
{modal==='Field'&&<Field {...{r,p,tr,jp,t:time,start:fieldStart}} go={(n,i,l,follow,metric,task)=>{O('');P(follow);S(follow?.5:1);T(n);G(i);F(metric);L(l);focus({id:follow?7:0,task})}} apply={(z,i,l,n,metric,data)=>{
 remember(r);A(null);R(null);C(p);U(z.x);M(2);O('');G(i);F(metric);L(l);T(n);P(false);focus({id:0})
 log({event:'Field trial · custom only',before:r.x,x:z.x,p,...data})
 }}/>}
{modal==='Project'&&<Studio x={x} schedule={p} jp={jp} save={save} image={mapImage} apply={(d,source,img,edited)=>{retain(null);mapSet(img);A(null);R(null);edit(d,edited);focus({id:0});L(0);G(0);F(-1);O('');T(0);P(true);S(2);log({event:'Project',source,x:d,p:edited})}}/>}
{modal==='Walkthrough'&&<Story {...{r,jp,tr,p}} record={log} finish={v=>apply(v,true)} trace={<Trace {...{r,p,jp,tr}} text={JSON.stringify(rejectedSample(r))}/>}/>}
{modal==='Impact'&&!b&&<ImpactLab {...{r,jp}}/>}
{modal==='Across'&&!b&&<Across {...{r,jp,tr,play}} t={time} setTime={v=>{P(false);T(v)}} toggle={()=>{if(time>=endTime)T(0);P(!play)}}/>}
{modal==='Materials'&&!b&&<Lab {...{r,jp,tr}}/>}
{reject.length>0&&modal==='AI'&&<Trace {...{r,p,jp,tr,text}}/>}
{notice&&<p role="alert">{jp?notification(notice):notice}{reject.map((v,i)=><span key={i} className="formula">{jp?label(notification(v)):v}</span>)}</p>}
{modal==='Schedule'&&<><p>{jp?'開始可能時刻と標準の所要時間を分単位で入力します。実際の時間は分量、使用資源、勤務時間で変わります。矢印で先行工程の制約を守りながら優先順を変更できます。':'Earliest start and nominal duration in minutes. Quantity, resources and shifts determine actual times. Arrows change scheduling priority within dependencies.'}</p><div className="scroll"><table><thead><tr>{['Priority','Task','After','Start','Duration','Actual','Wait','Resource','Vib idx','dB','Dust idx·min','MJ','kg','Check'].map(k=><th key={k}>{jp&&k==='Duration'?'所要時間':tr(k)}</th>)}</tr></thead><tbody>{p.order.map((i,z)=>{let j=r.jobs[i];return <tr key={i}><td>{[-1,1].map(d=><button key={d} disabled={!p.order[z+d]&&p.order[z+d]!==0} onClick={()=>{let order=[...p.order];order[z]=order[z+d];order[z+d]=i;edit(x,{...p,order})}}>{d<0?'↑':'↓'}</button>)}</td><td>{i+1}. {tr(j.name)}</td><td>{deps(b)[i].map(l=>l+1).join(',')}</td>{(['start','duration'] as const).map(k=><td key={k}><input type="number" min={k==='start'?0:1} max={k==="start"&&!b?525600:720} key={p[k][i]} defaultValue={p[k][i]} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}} onBlur={e=>{edit(x,{...p,[k]:p[k].map((v,l)=>l===i?+e.target.value:v)});e.target.value=String(p[k][i])}}/></td>)}<td>{j.start}–{j.end}</td><td>{j.wait}</td><td>{tr(j.resource)}</td>{[j.vibration,j.noise,j.dust,j.heat,j.waste].map((v,l)=><td key={l}>{fmt(v)}</td>)}<td>{j.windStop?tr('Strong wind stop'):tr(j.failure)}</td></tr>})}</tbody></table></div></>}
{(modal==='AI'||critic)&&<><p>{jp?'外部AIへパケットを渡し、応答JSONを貼り付けてください。サンプルは固定例です。':'Copy the packet into ChatGPT or Gemini. Paste the JSON response below. Offline samples are fixed examples, never live AI.'}</p>
<div className="row"><button onClick={async()=>{try{await navigator.clipboard.writeText(json(pkg()));N('Packet copied')}catch{N('Clipboard unavailable • export packet instead')}}}>{tr('Copy packet')}</button><button onClick={()=>save(pkg(),'packet')}>{tr('Export packet')}</button><button onClick={()=>V(json(critic?(jp?{...critique,failure:tr(critique.failure),worse:tr(critique.worse),test:tr(critique.test)}:critique):sample(mode===1?source:r)))}>{tr('Load sample')}</button><label className="file">{tr('Import JSON')}<input hidden type="file" accept=".json" onChange={async e=>{let f=e.target.files?.[0];if(f)V(await f.text())}}/></label></div>
<textarea placeholder={jp?'ここにJSONを貼り付けてください':'Paste JSON here'} value={text} onChange={e=>V(e.target.value)}/><div className="row"><button className="blue" onClick={()=>{if(!critic)return apply(text);try{let result=validate(text,r,p,true);R(result.a);log({event:'Critique',proposal:ai.a,critic:result.a});open('Compare')}catch(e){N(String(e))}}}>{critic?tr('Validate critique'):tr('Validate & rerun')}</button><button onClick={()=>{try{save(JSON.parse(text),'response')}catch{N('Invalid JSON')}}}>{tr('Export response')}</button>{critic&&<button onClick={()=>open('AI')}>{tr('New proposal')}</button>}</div></>}
{modal==='Compare'&&<>
{pr&&<Trace r={a} p={originPlan} jp={jp} tr={tr} text={JSON.stringify(ai.a)}/>}
{pr&&ai.residual.length>0&&<p className="denied" role="alert">{jp?'無条件採用不可':'Unconditional acceptance blocked'} · {ai.residual.map(label).join(' · ')}</p>}
{pr&&ai.sensitive.length>0&&<p className="denied">{jp?'感度依存 · 条件付きで要確認':'Sensitivity reversal · conditional review'} · {ai.sensitive.map(label).join(' · ')}</p>}
{pr&&ai.overload&&<p className="denied" role="alert">{tr('Load utilization')} {fmt(r.physical.use)}% &gt; 100% · {jp?'過負荷が残るため無条件採用不可':'Residual overload blocks unconditional acceptance'}</p>}
{pr&&<h3>{tr(ai.a.origin)} · {ai.conditional?(jp?'再実行済み · 条件付きのみ':'Rerun complete · conditional only'):jp?'検証を通過 → 再実行済み':'Passed checks → rerun complete'}</h3>}
<div className="summary">{jp?'超過件数':'Flags'} <b>{a.failures.length} → {r.failures.length}</b>　{b?tr('Expected yield'):tr('Added stress')+' · '+tr(targets[3])} <b>{b?fmt(a.derived['Expected yield'][0])+' → '+fmt(r.derived['Expected yield'][0])+'%':fmt(a.rows[3][6])+' → '+fmt(r.rows[3][6])+' kPa'}</b></div>
<Trade {...{r,a,jp,tr}}/>
<div className="compareTime"><button onClick={()=>{if(time>=endTime)T(0);P(!play)}}><I n={play?'pause':'play'}/>{tr(play?'Pause':'Play')}</button><input aria-label="A/B" type="range" min={0} max={endTime} step={.05} value={time} onChange={e=>{replay.current=null;T(+e.target.value)}}/></div>
<div className="twins">{[a,r].map((v,i)=><div key={i}><h3>{i?'B · '+(mode===1?'AI / '+tr(ai.a.origin):tr('Custom')):(jp?'A · 比較元':'A · Reference')} — {fmt(v.derived[b?'Thermal stress':'Contact pressure'][0])} {b?'MPa':'kPa'}</h3><View jp={jp} r={v} t={Math.min(v.stopAt??v.total,time/r.total*v.total)} layer={layer} target={target}/></div>)}</div>
{pr&&<p><b>{tr(pr.metric)} · {tr(ai.a.origin)}</b>　{jp?'事前予測 ':'Predicted '}{fmt(pr.value)} {jp?'→ 計算結果 ':'→ simulated '}{fmt(actual)} {pr.unit}{jp?'　·　予測誤差 ':'　·　Error '}{fmt(actual-pr.value)}<br/>{jp?'新たな超過 · ':'New flags · '}{r.failures.filter(k=>!a.failures.includes(k)).map(label).join(', ')||tr('None')}<br/>{jp?'残る超過 · ':'Remaining · '}{r.failures.length}　·　{jp?'所要時間の差 ':'Duration Δ '}{fmt(r.total-a.total)} min</p>}
<details><summary>{jp?'因果経路の比較 · ':'Cause comparison · '}{b?'PCB':tr(targets[target])}</summary>{r.labels.map((k,i)=>i in r.rows[target]&&<p key={i}><b>{tr(k)}</b> · {driver(a,i)} → {driver(r,i)}<br/>{tr(r.paths[i])}<br/>{fmt(a.rows[target][i])} → {fmt(r.rows[target][i])} {tr(r.u[i])} · {tr(r.tips[i])}</p>)}</details><div className="row"><button onClick={()=>open(mode===1?'Critic':'AI')}><I n="spark"/>{mode===1?tr('Import critique'):tr('AI review')}</button><button onClick={()=>{open('Evidence');Z(1)}}>{tr('Sensitivity & causes')}</button></div>
{review&&mode===1&&<><p>{tr(review.origin)}{jp?'の批判 · ':' critique · '}{tr(review.failure)} {tr(review.worse)} {tr(review.test)}</p><input className="reason" placeholder={jp?'判断理由（必須）':'Decision rationale (required)'} value={reason} onChange={e=>H(e.target.value)}/><div className="row">{['Accept','Conditional','Reject'].map(v=><button key={v} disabled={!reason.trim()||(v==='Accept'&&!canAccept(ai))} onClick={()=>{log({event:v,reason,review,...ai,actual,low:low.rows,high:high.rows});if(v!=='Reject')edit(x,p);else if(json(source.x)===json(base.x)&&json(originPlan)===json(plan(b)))M(0);else edit(source.x,originPlan);open('Evidence');Z(3)}}>{tr(v)}</button>)}</div></>}{diff()}</>}
{modal==='Evidence'&&<><div className="row">{['Differences','Sensitivity','Materials','Ledger','Model',...(b?[]:[jp?'実測照合':'Field check'])].map((s,i)=><button className={tab===i?'active':''} key={i} onClick={()=>Z(i)}>{tr(s)}</button>)}</div>
{tab===0&&<><p>{jp?'全対象の最大値は閾値との比で比較します。騒音は音圧比 10^((L−上限)/20) に変換します。':'Worst channel uses value / limit. Noise is converted to an amplitude ratio 10^((L−limit)/20).'}</p><p>{r.failures.map(label).join(' · ')||tr('Within assumed limits')}</p>{diff()}</>}
{tab===1&&<><p>{jp?'応答係数を0.8倍・1倍・1.2倍に変えた結果です。統計的な信頼区間ではありません。対象 · ':'Response stress test · 0.8 / 1 / 1.2, not statistical confidence bounds. Selected target · '}{b?'PCB':tr(targets[target])}</p>{r.labels.map((k,i)=>i in r.rows[target]&&<p key={i}><b>{tr(k)}</b>　{[low,r,high].map(z=>fmt(z.rows[target][i])).join(' / ')} {tr(r.u[i])}{jp?' · 閾値 ':' · limit '}{fmt(r.limits[target][i])}<br/>{driver(a,i)} → {driver(r,i)}<br/>{tr(r.paths[i])} → {tr(r.tips[i])} {low.rows[target][i]<=r.limits[target][i]&&high.rows[target][i]>r.limits[target][i]?' · '+tr('Sensitive to assumptions'):''}</p>)}</>}
{tab===2&&<details><summary>{jp?'衝突試験 23区分 · 推定':'Impact · 23 families · estimates'}</summary><p>{jp?'Strata v2.13 仮定・低確度。温度20°Cの試験片。±20%は感度試験幅。':'Strata v2.13 · low confidence · 20°C specimen · ±20% illustrative variation.'}</p>{materials.map(m=><p key={m.en}>{m.group} · {jp?m.ja:m.en} · {m.rho} kg/m³ · E {m.E} MPa · μ {m.mu} · e {m.bounce} · ζ {m.damping} · {m.strength} MPa · {m.energy} J/kg · {m.alpha} ppm/K</p>)}</details>}
{tab===2&&names.map((k,i)=><details key={k}><summary>{tr(k)} · {jp?'推定値':'Estimated'}</summary><p>{jp?'Strata v2 説明用プリセット · ':'Strata v2 illustrative preset · '}{tr(property(i,0).condition)}{jp?' · 確度は低、範囲 ±20%':' · low confidence, ±20%'}</p>{props.map((s,j)=>{let v=property(i,j);return <div className="pair" key={s}>{tr(s)}<b>{fmt(v.value)} {v.unit} ({v.range.map(fmt).join(' – ')})</b></div>})}</details>)}
{tab===3&&<><button onClick={()=>save(logs,'evidence')}>{tr('Export ledger')}</button><p>{jp?'v2.13 · 初期仮定は乾燥材料、均一な支持、説明用の閾値、乱数種42です。判断はこのブラウザに保存されます。':'v2.13 · Initial assumptions: dry materials, uniform supports, illustrative thresholds, fixed seed 42. Decisions stored locally.'}</p>{logs.map((l,i)=><details key={i}><summary>{tr(l.event)} · {tr(l.scenario)} · {tr(l.a?.origin||l.critic?.origin||'user')} · {l.at}</summary><pre>{json(l)}</pre></details>)}</>}
{tab===5&&!b&&<FieldCheck {...{r,jp,save}} record={log}/>}
{tab===4&&<><p>{jp?'SI単位系 · 体積 V = LWH、質量 m = ρV、重量 F = mg、接地圧 p = F/A。単純支持梁の応力 σ = 0.75FL/bh²、たわみ δ = 5FL³/(32Ebh³)。滑りの限界 μF。落下速度 √(2gh)、エネルギー mgh。風荷重 0.613 Cd A v²。沈下 p√A/E。騒音 101 + 10 log₁₀(強度) − 20 log₁₀(r)。熱ひずみ差 Δα ΔT。':'SI · V = LWH, m = ρV, F = mg, p = F/A. Simply supported beam · σ = 0.75FL/bh², δ = 5FL³/(32Ebh³). Slide threshold μF. Drop v = √(2gh), energy mgh. Wind = 0.613 Cd A v². Settlement = p√A/E. Sound = 101 + 10 log₁₀(power) − 20 log₁₀(r). Thermal strain Δα ΔT.'}</p><p>{jp?'実測で校正していない簡略モデルです。破壊、地盤の非線形連成、法規上の閾値、疲労寿命の検証、実生産の歩留まりデータは含みません。式と仮定の詳細はREADMEを参照してください。':'Uncalibrated proxies. No fracture, nonlinear ground coupling, regulatory thresholds, fatigue life validation or production yield data. See README for equations, assumptions and omissions.'}</p>{values(Object.keys(r.derived))}</>}
</>}
</section></div></div>}</>}
createRoot(document.getElementById('root')!).render(<App/>)
