import React,{useState as use,useRef,useMemo,useEffect} from 'react'
import * as THREE from 'three'
import {check,phase,running,motion,site,solve,instant,targets,channels} from './engine.ts'
import type {Plan,Result} from './engine.ts'
import {hookTrace,siteDiff,yardTrial,fitDelivery,progressLog,park,dayTime,analyze,layout,drive,vehicle,controls,settings,critical,costs,recover,restore,scaffoldAt,rig,shadows,box,warnings,vehicles} from './operations.ts'
import type {Pack,Settings,Flag,Delay} from './operations.ts'
import {workbook,encode,decode,sheet,parseRows,dxf,ifc,survey} from './exchange.ts'
import {actions,front} from './field.ts'
import {CityGPU} from './threeCity.ts'
import {paint,home} from './scene.ts'
import type {XY} from './terrain.ts'
const unit=(v:number)=>Number(v.toFixed(2)).toLocaleString('en')
const money=(v:number)=>'¥'+unit(v)
const path=(v:XY[])=>v.map(p=>p.join(',')).join(' ')
type Tr=(s:string)=>string
type RecordSet=ReturnType<typeof analyze>
const names:Record<keyof Settings,string[]>={
 yardX:['ヤード X','Yard X'],yardZ:['ヤード Z','Yard Z'],yardW:['区画幅 m','Width m'],yardD:['区画奥行 m','Depth m'],walk:['歩道 Z','Walk Z'],walkX:['歩道始点 X','From X'],walkEnd:['歩道終点 X','To X'],wire:['架空線 Z','Line Z'],wireH:['線高 m','Line height m'],wireOn:['架空線','Overhead line'],leg:['張出し全幅 m','Base width m'],edge:['検討離隔 m','Buffer m'],ramp:['勾配 %','Grade %'],grade:['想定上限 %','Grade limit %'],truck:['車種','Truck'],turn:['旋回半径 m','Turn radius m'],gate:['開口幅 m','Gate m'],arrival:['到着間隔 分','Headway min'],service:['処理時間 分','Service min'],lane:['待機可能長 m','Queue space m'],scaffold:['足場幅 m','Scaffold m'],up:['足場設置開始','Erect at start'],down:['足場撤去完了','Clear at end'],sun:['太陽高度 °','Elevation °'],az:['方位角 °','Azimuth °'],wage:['人件費 円/時','JPY / person-h'],hire:['重機 円/台日','JPY / crane-day'],rent:['足場 円/日','JPY / scaffold-day'],idle:['遅延時待機率 %','Standby %'],partial:['不足人数','Partial crew'],standby:['待機人時','Standby h'],ox:['原点 東','Easting'],oz:['原点 北','Northing'],scale:['1単位の長さ m','m per unit']}
const storeKey='strata.ops.29'
export function incoming(){
 if(typeof location==='undefined')return
 const code=typeof document==='undefined'?null:document.documentElement.dataset.brief
 if(!code&&!location.hash.startsWith('#brief='))return
 try{return decode(code||location.hash.slice(7))}catch{return null}
}
function download(name:string,data:string|Uint8Array){
 const el=document.createElement('a')
 el.href=URL.createObjectURL(new Blob([typeof data==='string'?data:new Uint8Array(data)],{type:name.endsWith('.html')?'text/html':'application/octet-stream'}))
 el.download=name;el.click();setTimeout(()=>URL.revokeObjectURL(el.href),30000)
}
function eyeMask(g:CityGPU,points:XY[],h:number,col:string){
 const pts=points.map(([a,b])=>Object.assign([a,b] as XY,{xyz:[a,h,b]}))
 g.add(pts,col,'',0)
}
function Eye({r,t,c,scan,jp,worker,focus}:{r:Result,t:number,c:Settings,scan:RecordSet,jp:boolean,worker:boolean,focus?:Flag}){
 const pin=useRef<HTMLSpanElement>(null)
 const [orbit,rotate]=use(()=>({...home(),pitch:.68,zoom:1.16})),drag=useRef<{a:number,b:number,view:ReturnType<typeof home>,pan:boolean}|null>(null),[revision,resize]=use(0)
 const [pan,togglePan]=use(false)
 function zoom(scale:number){rotate(v=>({...v,zoom:Math.min(6,Math.max(.25,v.zoom*scale))}))}
 const el=useRef<HTMLCanvasElement>(null),gpu=useRef<CityGPU|null>(null),off=useRef<HTMLCanvasElement|null>(null)
 const [angle,turn]=use(0),[tilt,T]=use(0),[walk,W]=use(.15),[failed,E]=use(false)
 useEffect(()=>{
  try{gpu.current=new CityGPU(el.current!);off.current=document.createElement('canvas')}catch{E(true)}
  const observer=new ResizeObserver(()=>resize(v=>v+1))
  observer.observe(el.current!)
  return ()=>{observer.disconnect();gpu.current?.dispose();gpu.current=null}
 },[])
 useEffect(()=>{
  const canvas=el.current,g=gpu.current,aux=off.current
  if(!g||!canvas||!aux||!canvas.clientWidth||!canvas.clientHeight)return
  Object.defineProperties(aux,{clientWidth:{value:canvas.clientWidth,configurable:true},clientHeight:{value:canvas.clientHeight,configurable:true}})
  const cam=new THREE.PerspectiveCamera(72,canvas.clientWidth/Math.max(canvas.clientHeight,1),.06,1700)
  const a=c.walkX+(c.walkEnd-c.walkX)*walk,z=c.walk
  const yaw=Math.atan2(-a,z)+angle*Math.PI/180
  cam.position.set(a,1.6,z);cam.lookAt(a+Math.sin(yaw),1.6+Math.tan(tilt*Math.PI/180),z-Math.cos(yaw))
  const car=vehicle(scan.lane.route,c,phase(r,0,t)-phase(r,5,t))
  paint(aux,r,t,5,worker?{...home(),angle:-yaw,pitch:.5}:orbit,0,jp,g,undefined,{...c,truck:car.pos,truckAngle:car.yaw,truckSize:vehicles[c.truck]})
  eyeMask(g,box((c.walkX+c.walkEnd)/2,c.walk,Math.abs(c.walkEnd-c.walkX),1.25),.155,'#00896aac')
  scan.lane.route.forEach(([a,b],i,path)=>{
   if(!i)return
   const [x,z]=path[i-1],d=Math.hypot(a-x,b-z)||1,u=.19*(b-z)/d,v=.19*(x-a)/d
   eyeMask(g,[[x-u,z-v],[x+u,z+v],[a+u,b+v],[a-u,b-v]],.18,'#e79613d9')
  })
  if(t<r.jobs[6].start)for(const tr of [false,true])hookTrace(r,tr).forEach(([a,b],i,curve)=>{
   if(i===0||tr&&i%6>=4)return
   const [u,v]=curve[i-1],d=Math.hypot(a-u,b-v)||1,m=.1*(b-v)/d,n=.1*(u-a)/d
   eyeMask(g,[[a+m,b-n],[a-m,b+n],[u-m,v+n],[u+m,v-n]],.225,r.physical.route.blocked?'#bc381c':tr?'#035bca':'#6741b6')
  })
  if(focus){
   const [x,z]=focus.xy
   eyeMask(g,Array.from({length:32},(_,k)=>[x+2*Math.sin(k*Math.PI/16),z+2*Math.cos(k*Math.PI/16)]),.36,'#ed231cb9')
   const tip=focus.kind==='wire'?c.wireH+1:5
   for(const [a,b] of [[.16,0],[0,.16]])g.add([[x-a,z-b,.25],[x+a,z+b,.25],[x+a,z+b,tip],[x-a,z-b,tip]].map(([a,b,y])=>Object.assign([a,b] as XY,{xyz:[a,y,b]})),'#e82915','',0)
  }
  eyeMask(g,scan.o.yard,.26,'#ff9029aa')
  for(const u of rig(r,t)){
   if(phase(r,5,t)<.65)eyeMask(g,box(u.a,u.b,c.leg,c.leg),.12,'#215cc049')
   if(u.loaded)eyeMask(g,Array.from({length:40},(_,k)=>[u.hook[0]+Math.cos(k*Math.PI/20)*r.physical.craneStats[u.id].reach,u.hook[1]+Math.sin(k*Math.PI/20)*r.physical.craneStats[u.id].reach]),.3,'#f9442c88')
  }
  if(c.wireOn)eyeMask(g,[[scan.o.wire[0][0],c.wire-.05],[scan.o.wire[1][0],c.wire-.05],[scan.o.wire[1][0],c.wire+.05],[scan.o.wire[0][0],c.wire+.05]],c.wireH,'#cf310d')
  if(scaffoldAt(r,c,t))scan.o.scaffold.forEach(([a,b],i,ps)=>{
   const [u,v]=ps[(i+1)%ps.length],h=r.x.floors*r.x.storey
   g.add([[a,b,0],[u,v,0],[u,v,h],[a,b,h]].map(([a,b,y])=>Object.assign([a,b] as XY,{xyz:[a,y,b]})),'#34969366','',0)
  })
  g.render(worker?cam:undefined)
  if(focus&&pin.current&&!worker){
   const [u,v]=focus.xy
   const pt=new THREE.Vector3(u,focus.kind==='wire'?c.wireH:1,v).project(g.camera)
   pin.current.style.left=(50+pt.x*50)+'%'
   pin.current.style.top=(50-pt.y*50)+'%'
  }
 },[r,t,angle,tilt,walk,c,scan,worker,focus,orbit,revision,jp])
 return <div className={worker?"opEye":"opEye opOrbit"}>{failed?<p>WebGL 2 · {jp?'非対応。平面図を使用してください':'Unavailable. Use plan.'}</p>:<canvas ref={el} aria-label={worker?'POV':'3D'} onWheel={e=>!worker&&zoom(Math.exp(-e.deltaY*.001))}
 onContextMenu={e=>e.preventDefault()} onPointerDown={e=>{
  if(worker)return
  e.currentTarget.setPointerCapture(e.pointerId)
  drag.current={a:e.clientX,b:e.clientY,view:orbit,pan:pan||e.shiftKey||e.button===2}
 }} onPointerMove={e=>{
  const v=drag.current
  if(!v||!e.currentTarget.hasPointerCapture(e.pointerId))return
  const dx=e.clientX-v.a,dy=e.clientY-v.b
  rotate(v.pan?{...v.view,x:v.view.x+dx,y:v.view.y+dy}:{...v.view,angle:v.view.angle-dx*.01,pitch:Math.min(.97,Math.max(.13,v.view.pitch+dy*.005))})
 }} onLostPointerCapture={()=>drag.current=null}/>}
 {focus&&!worker&&!failed&&<span ref={pin} className="opPin" aria-hidden="true">!</span>}
 {!worker&&!failed&&<div className="orbitControls">
 <button onClick={()=>zoom(1.25)} aria-label={jp?'拡大':'Zoom in'}>＋</button>
 <button onClick={()=>zoom(.8)} aria-label={jp?'縮小':'Zoom out'}>−</button>
 <button onClick={()=>togglePan(!pan)} aria-pressed={pan}>{pan?(jp?'移動':'Pan'):(jp?'回転':'Orbit')}</button>
 <button aria-label={jp?'視点リセット':'Reset camera'} onClick={()=>{togglePan(false);rotate({...home(),pitch:.68,zoom:1.16})}}>↺</button></div>}
 {worker&&[[jp?'通路':'Path',walk,W,0,1,.01],[jp?'向き':'Yaw',angle,turn,-180,180,1],[jp?'仰角':'Pitch',tilt,T,-55,75,1]].map(([label,value,change,min,max,step])=><label key={String(label)}>{String(label)}<input type="range" min={+min} max={+max} step={+step} value={+value} onChange={e=>(change as any)(Number(e.target.value))}/></label>)}</div>
}
function PlanView({r,t,scan,c,move,cloud,jp,focus,shade}:{r:Result,t:number,scan:RecordSet,c:Settings,move?:(s:Settings)=>void,cloud:Pack['cloud'],jp:boolean,focus?:Flag,shade:boolean}){
 const svg=useRef<SVGSVGElement>(null),drag=useRef(''),[hold,H]=use<Settings|null>(null)
 const v=hold||c,{x,physical:q}=r,m=motion(r,t),o=hold?layout(r,v):scan.o
 const span=Math.max(27,q.land.X+13,q.land.Z+16,...(focus?focus.xy.map(n=>Math.abs(n)*1.25):[]),...o.route.flatMap(p=>p.map(Math.abs)))+2
 const size=span/27,u=m.p[0]-m.p[5],car=vehicle(scan.lane.route,v,u),row=park(r,c,t)
 function pointer(e:React.PointerEvent<SVGSVGElement>){
  if(!drag.current)return
  const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse())
  const snap=(n:number)=>Math.max(-500,Math.min(500,Math.round(n*2)/2))
  H({...c,...drag.current==='yard'?{yardX:snap(pt.x),yardZ:snap(pt.y)}:{[drag.current]:snap(pt.y)}})
 }
 function handle(k:string,a:number,b:number){
  if(!move)return null
  return <g onPointerDown={e=>{e.preventDefault();drag.current=k;svg.current?.setPointerCapture(e.pointerId)}} style={{cursor:'grab',touchAction:'none'}}>
  <circle cx={a} cy={b} r={2.55*size} fill="transparent"/><circle cx={a} cy={b} r={1.05*size} fill="#fff" stroke="#13365d" strokeWidth={.26*size}/>
  <path d={`M${a-.62*size} ${b} h${1.24*size} M${a} ${b-.62*size} v${1.24*size}`} stroke="#153652" strokeWidth={.18*size}/></g>
 }
 return <svg className="opMap" ref={svg} aria-label={jp?'時間別の現場配置':'Timed site plan'} viewBox={[-span,-span*.88,2*span,1.88*span].join(' ')} onPointerMove={pointer} onPointerCancel={()=>{drag.current='';H(null)}} onPointerUp={()=>{if(hold)move?.(hold);H(null);drag.current=''}}>
 <defs><pattern id="fieldGrid" width={5} height={5} patternUnits="userSpaceOnUse"><path d="M0 5V0H5" stroke="#b9cbd8" strokeWidth=".09" fill="none"/></pattern>
 <pattern id="haz" width={size} height={size} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width={.45*size} height={size} fill="#df4819" opacity=".4"/></pattern></defs>
 <rect x={-span} y={-span} width={span*2} height={span*2} fill="url(#fieldGrid)"/>
 <polyline points={path(o.route)} stroke="#b1bfcb" strokeWidth={x.roadWidth} fill="none"/>
 <polygon points={path(o.parcel)} fill="#fffcf4" stroke="#52667b" strokeWidth=".24" strokeDasharray=".75 .42"/>
 {o.buildings.map((b,k)=><polygon key={k} points={path(b.poly)} fill="#c8d2df" stroke="#8598ab" strokeWidth=".12"/>)}
 {cloud.map(([a,b,h],i)=><circle key={i} cx={a} cy={b} r=".36" fill={h>.3?'#546983':'#b1cfad'}/>)}
 <polygon points={path(o.frame)} fill={m.p[6]?'#ddc2a9':'#e4ebee'} stroke="#8c9bae" strokeWidth=".12"/>
 {m.p[9]>0&&<text textAnchor="middle" y={-x.depth*.25}>{Math.floor(m.p[9]*x.floors)} F</text>}
 {scaffoldAt(r,c,t)&&<polygon points={path(o.scaffold)} fill="none" stroke="#657c8e" strokeWidth={c.scaffold} strokeDasharray=".45 .25"/>}
 {shade&&!x.night&&[...o.buildings,{poly:o.frame,h:x.floors*x.storey*m.p[9]},...(scaffoldAt(r,c,t)?[{poly:o.scaffold,h:x.floors*x.storey}]:[])].flatMap((b,k)=>shadows(b.poly,b.h,c).map((p,j)=><polygon key={k+'-'+j} fill="#253659" opacity=".24" points={path(p)}/>))}
 <polyline points={path(scan.lane.route)} stroke="#dfa441" strokeWidth={vehicles[c.truck][1]} strokeOpacity=".36" strokeLinejoin="round" fill="none"/>
 <polyline points={path(scan.lane.route)} stroke="#a46809" strokeWidth=".22" strokeDasharray="1 .5" fill="none"/>
 {!hold&&t<r.jobs[6].start&&[false,true].map((transfer,i)=><polyline key={i} points={path(hookTrace(r,transfer))} fill="none" stroke={r.physical.route.blocked?'#bc381c':transfer?'#035bca':'#6741b6'} strokeWidth={.33*size} strokeDasharray={transfer?'1 .44':'none'}/>)}
 <polygon points={path(o.yard)} fill={row.overflow?'url(#haz)':'#eed082'} stroke="#ba8123" strokeWidth=".18"/>
 {v.wireOn===1&&<polyline points={path(o.wire)} stroke="#9a39a9" strokeWidth=".25" strokeDasharray="1 .3"/>}
 <polyline points={path(o.walk)} stroke="#00836e" strokeWidth="1.25" opacity=".68"/>
 <polyline points={path(o.walk)} stroke="white" strokeWidth=".18" strokeDasharray=".5 .5"/>
 {rig(r,t).map(g=>m.p[5]<.65&&<g key={g.id}>
 <polygon points={path(box(g.a,g.b,c.leg,c.leg))} fill="#6b90c022" stroke="#57799b" strokeWidth=".16"/>
 <circle cx={g.a} cy={g.b} r={q.team.towers[g.id].radius} fill="#4789d008" stroke="#558ac2" strokeDasharray=".5 .4" strokeWidth=".13"/>
 <polyline points={path(g.boom)} fill="none" stroke={g.active?'#dc7309':'#697986'} strokeWidth=".52"/>
 <circle cx={g.a} cy={g.b} r=".74" fill="#15385c"/>
 {g.loaded&&<><circle cx={g.hook[0]} cy={g.hook[1]} r={q.craneStats[g.id].reach} fill="url(#haz)" stroke="#dd491c" strokeWidth=".13"/><polygon points={path(box(...g.hook,x.L,x.W))} fill="#b5311b"/></>}
 </g>)}
 {r.jobs.map(j=>{
 if(!running(j,t))return null
 const [a,b]=j.i===0||j.i===5?car.pos:front(r,m,j.i)
 return <g key={j.i}>{[3,6].includes(j.i)&&<circle cx={a} cy={b} r={2+c.edge} fill="url(#haz)"/>}<text x={a} y={b-1.8} style={{fontSize:1.6*size}} textAnchor="middle">{j.i+1}</text></g>
 })}
 {(m.p[1]<1||m.p[5]>0&&m.p[5]<1)&&<polygon points={path(car.body)} fill="#163452" stroke="#fff" strokeWidth=".25"/>}
 {focus&&<g transform={`translate(${focus.xy})`}><circle r={1.7*size} fill="#bb3319" stroke="white" strokeWidth=".2"/><text textAnchor="middle" y={.61*size} style={{fill:'white',stroke:'none',fontSize:1.9*size}}>!</text></g>}
 <g style={{fontSize:1.48*size}}><text x={-span*.94} y={-span*.77}>N ↑</text><text x={span*.65} y={span*.91}>5 m ▦</text>
 <text x={v.yardX} y={v.yardZ-v.yardD/2-.5} textAnchor="middle">{jp?'仮置':'Yard'} {unit(row.area)} m²</text>
 <text x={v.walkEnd+1} y={v.walk-1}>{jp?'歩行':'Walk'}</text>
 {v.wireOn===1&&<text x={-q.land.X} y={v.wire-.6}>{jp?'架空線':'Line'} {v.wireH} m</text>}</g>
 {handle('yard',v.yardX,v.yardZ)}{handle('walk',v.walkEnd,v.walk)}{v.wireOn===1&&handle('wire',q.land.X,v.wire)}
 </svg>
}
type Props={initial:Pack,jp:boolean,tr:Tr,language:()=>void,apply?:(v:Pack)=>void,close?:()=>void}
function numberCell(title:string,value:number,min:number,max:number,change:(n:number)=>void,step='any'){
 return <label key={title}>{title}<input type="number" key={title+value} aria-label={title} step={step} min={min} max={max} defaultValue={value} onFocus={e=>e.target.select()} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}} onBlur={e=>{const n=e.target.valueAsNumber;if(e.target.checkValidity()&&Number.isFinite(n)&&n!==value)change(n);else e.target.value=String(value)}}/></label>
}
export function Ops({initial,jp,tr,language,apply,close}:Props){
 const root=useRef<HTMLDivElement>(null)
 const read=!apply, l=(a:string,b:string)=>jp?a:b
 const [data,set]=use(initial),[past,undo]=use<Pack[]>([]),[tab,page]=use(0),[view,display]=use(()=>window.innerWidth>=1000?2:1),[clock,tick]=use(initial.t),[playing,play]=use(false),[sel,mark]=use<Flag>(),[msg,say]=use(''),[link,url]=use(''),[draft,load]=use<Pack>(),[filter,filterBy]=use(-1)
 const [change,changeTo]=use<Delay>({job:8,days:3,minutes:0,absent:0,extra:0})
 const {x,p,c,note,cloud}=data
 const r=useMemo(()=>solve(x,p),[x,p])
 const site:string[]=r.jobs.map(j=>j.name)
 const end=r.stopAt??r.total,t=Math.min(end,clock)
 const scan=useMemo(()=>analyze(r,c,cloud),[r,c,cloud])
 const original=useRef({r,flags:scan.flags}).current
 const prior=original.r
 const diff=useMemo(()=>siteDiff(original.flags,scan.flags),[scan,original])
 const invalid:string[]=r.physical.yardFlags
 const current=r.jobs.filter(j=>running(j,t))
 const today=Math.floor(t/1440)
 const row=park(r,c,t),cost=costs(r,c)
 const crit=useMemo(()=>critical(r,p),[r,p])
 const flags=scan.flags,dayFlags=flags.filter(v=>v.at<(today+1)*1440&&v.until>=today*1440)
 const visible=read?dayFlags:filter<0?flags:flags.filter(v=>v.task===filter)
 const options=useMemo(()=>{
  if(tab!==2||read)return []
  return [change,{...change,extra:Math.min(6-r.x.crews,change.extra+1)}].map(d=>{
   try{const a=recover(r,p,c,d);return {...a,d,events:analyze(a.after,a.c,cloud).flags.length}}
   catch{return null}
  })
 },[r,p,c,cloud,change,tab,read])
 const update=(v:Pack)=>{
  play(false);url('');say('');mark(undefined);filterBy(-1)
  undo([...past.slice(-9),{...data,t}]);set(v);tick(v.t);load(undefined)
 }
 const amend=(v:Settings)=>update(yardTrial({...data,t},v))
 const seek=(v:number,f?:Flag)=>{play(false);tick(Math.min(end,Math.max(0,v)));mark(f);if(f)root.current?.scrollTo(0,0)}
 const notePack=()=>({...data,t})
 useEffect(()=>{
  if(!playing)return
  const id=setInterval(()=>tick(n=>{
   let next=n+.15
   if(next%1440>=x.hours*60)next+=1440-next%1440
   if(!r.jobs.some(j=>running(j,next)))next=Math.min(end,...r.jobs.filter(j=>j.start>next).map(j=>j.start))
   return Math.min(next,end)
  }),75)
  return()=>clearInterval(id)
 },[r,playing,end])
 useEffect(()=>{if(clock>=end)play(false)},[clock,end])
 const focus=sel&&t>=sel.at&&t<=sel.until?sel:undefined
 const flagsAt=flags.filter(v=>t>=v.at&&t<=v.until)
 function form(keys:(keyof Settings)[]){
  return <div className="opForm">{keys.map(k=>{
   const title=names[k][jp?0:1]
   const items=k==='up'||k==='down'?site.map(tr):k==='truck'?(jp?['ダンプ 8m','ミキサー 9m','長尺車 12m']:['Dump 8m','Mixer 9m','Long 12m']):k==='wireOn'?(jp?['なし','あり']:['Off','On']):null
   return items?<label key={k}>{title}<select value={c[k]} onChange={e=>amend({...c,[k]:+e.target.value})}>{items.map((s,n)=><option key={n} value={n}>{s}</option>)}</select></label>:numberCell(title,c[k],controls[k][1],controls[k][2],n=>amend({...c,[k]:n}))
  })}</div>
 }
 const setPlan=(k:number,field:'start'|'duration',value:number)=>{
  const plan=structuredClone(p);plan[field][k]=value;check(plan,false)
  update({...data,p:plan,t})
 }
 const goto=(v:number)=>{root.current?.scrollTo(0,0);page(v);play(false);say('');load(undefined);url('');if(v===1||v===4)display(window.innerWidth>=1000?2:0)}
 const report=(e:unknown)=>say(e instanceof Error?e.message:String(e))
 async function file(f?:File){
  if(!f)return
  say('');load(undefined)
  try{
   if(f.size>40000000)throw Error('40 MB max')
   const ext=f.name.toLowerCase().split('.').pop()!,bytes=new Uint8Array(await f.arrayBuffer()),src=()=>new TextDecoder().decode(bytes)
   let v=notePack(),info=''
   if(ext==='json')v=restore(JSON.parse(src()))
   else if(ext==='xlsx'||ext==='csv'||ext==='tsv'){
    const rows=ext==='xlsx'?sheet(bytes):src().trim().split(/\r?\n/).map(s=>s.split(/[,\t]/).map(v=>v.trim().replace(/^"|"$/g,'')))
    v.p=parseRows(rows,p)
   }else if(ext==='dxf'||ext==='ifc'){
    const a=(ext==='dxf'?dxf:ifc)(src(),c,x);v.x=a.x;info=a.info
   }else if(['xyz','las','ply'].includes(ext)){
    const a=survey(bytes,ext,c);v.cloud=a.cloud;info=a.info
   }else throw Error('XLSX / CSV / DXF / IFC / XYZ / LAS / PLY / Strata JSON')
   const z=solve(v.x,v.p)
   load(v);say(f.name+' · '+info+' · '+dayTime(r.total)+' → '+dayTime(z.total)+' · '+l('要確認','flags')+' '+flags.length+' → '+analyze(z,v.c,v.cloud).flags.length)
  }catch(e){report(e)}
 }
 const review=(v:Flag,k:number)=><button key={k} className={'opFlag '+(focus===v?'selected':'')} onClick={()=>{if(view===3)display(2);seek(v.at,v)}}>
 <span>{dayTime(v.at)}<small>{tr(site[v.task])}</small></span><span><b>{warnings[v.kind][jp?0:1]} {v.kind==='crew'?tr(site[Number(v.detail)]):v.detail}</b><small>{warnings[v.kind][jp?2:3]}</small></span><b>↗</b></button>
 const timeline=<div className="opTimeline">{p.order.map(i=>{
  const j=r.jobs[i],q=phase(r,i,t)
  if(read&&(j.end<=today*1440||j.start>=(today+1)*1440))return null
  return <button key={i} disabled={j.start>=end} className={running(j,t)?'active':''} onClick={()=>seek(j.start)}><b>{i+1} · {tr(j.name)}</b><span>{dayTime(j.start)} · {j.dur} min</span><em>{Math.floor(q*100)}%</em><i style={{width:q*100+'%'}}/></button>
 })}</div>
 const summary=<><h3>{l('近隣への影響','Neighbour impacts')} · {dayTime(t)}</h3>
 <div className="opReport">{[0,1,2,3,4,5].map(i=>{
  const values=instant(r,i,t)
  return <div key={i}><b>{tr(targets[i])}</b>{channels[i].filter(j=>[0,1,2,6].includes(j)).map(j=><span key={j} className={(values[j]??0)>r.limits[i][j]?'over':''}>{tr(r.labels[j])} {values[j]==null?'—':unit(values[j])} / {unit(r.limits[i][j])} {r.u[j]}</span>)}</div>
 })}</div></>
 const traffic=scan.traffic
 const records=progressLog(r,data.actual)
 const recordList=records.length>0&&<><h3>{l('実績と同時刻の予定差','Reported vs planned at log time')}</h3>{records.map(z=><div key={z.i} className="opDiff">
 <span>{tr(site[z.i])}<br/>{dayTime(z.t)}</span><b>{z.pct}% / {unit(z.planned)}%</b><span className={z.delta<0?'over':''}>{z.delta>0?'+':''}{unit(z.delta)} pt</span>
 </div>)}</>
 const queue=<p>{l('搬入','Inbound')} {traffic.n} · {l('ピーク待機','Peak queue')} {traffic.queue} / {unit(traffic.length)} m · {l('総待ち','Total wait')} {unit(traffic.wait)} min<br/>{l('最終処理まで / 搬入枠','Last service / delivery window')} <b className={traffic.end>r.jobs[0].dur?'over':''}>{unit(traffic.end)} / {r.jobs[0].dur} min</b></p>
 const keymap=<div className="opLegend"><span>▰ {l('歩行','Walk')}</span><span>┄ {l('搬入','Haul')}</span><span>▧ {l('立入制限候補','Exclusion')}</span><span>┄ {l('電線','Wire')}</span><span>▥ {l('足場','Scaffold')}</span></div>
 return <div ref={root} className={'ops'+(read?' guest':'')} role="dialog" aria-label={l('現場ボード','Site board')}>
 <div className="opHead"><strong>Strata <i>/</i> {read?l('作業連絡・閲覧専用','Brief · read only'):l('現場ボード','Site board')}</strong>
 {!read&&<><button disabled={!past.length} onClick={()=>{const v=past.at(-1)!;update(v);undo(past.slice(0,-1))}}>↶ {l('戻す','Undo')}</button><button className="commit" disabled={!!invalid.length} onClick={()=>apply!(notePack())}>{l('カスタム案に反映','Apply to custom')}</button></>}
 <button onClick={language}>{jp?'EN':'日本語'}</button>{close&&<button aria-label={l('破棄して閉じる','Discard and close')} onClick={close}>×</button>}</div>
 {!read&&<div className="opNav">{(jp?['干渉・KY','配置・搬入','遅延と費用','工程・取込','近隣・共有']:['Conflicts','Layout','What-if','Schedule & files','Share']).map((v,i)=><button key={i} aria-pressed={tab===i} onClick={()=>goto(i)}>{v}</button>)}</div>}
 <div className="opBody">
 <div className="opLeft">
 <div className="opTitle"><div><b>{dayTime(t)}</b>　{t===r.stopAt?tr('Strong wind stop'):current.map(j=>tr(j.name)).join(' + ')||tr(t===end?'Handover':'Idle')}</div>
 <div className="opModes">{(jp?['平面図','3D','両方','作業員視点']:['Plan','3D','Both','Worker view']).map((name,i)=><button key={i} aria-pressed={view===i} onClick={()=>display(i)}>{name}</button>)}</div></div>
 <div className={'opDrawing'+(view===2?' opSplit':'')}>
 {view!==0&&<div className="opPane"><Eye {...{r,t,c,scan,jp,focus}} worker={view===3}/></div>}
 {(view===0||view===2)&&<div className="opPane"><PlanView {...{r,t,c,scan,jp,cloud,focus}} move={!read&&tab===1?amend:undefined} shade={read||tab===4}/></div>}
 </div>
 {keymap}
 <div className="opPlay"><button onClick={()=>{if(t>=end)tick(0);mark(undefined);play(!playing)}}>{playing?'Ⅱ':'▶'}</button>
 <input type="range" aria-label={l('現場時刻','Site time')} value={t} min={0} step=".01" max={end} onChange={e=>seek(+e.target.value)}/><button onClick={()=>{const f=flags.find(v=>v.at>t+.001)??flags[0];if(f)seek(f.at,f)}} disabled={!flags.length}>{l('次の注意点','Next flag')} ›</button></div>
 <div className="opStats"><span>{l('ヤード使用','Stock')}<b>{unit(row.area)} / {unit(c.yardW*c.yardD)} m²</b></span><span>{l('待機列 最大','Max queue')}<b>{unit(traffic.length)} m</b></span><span>{l('引渡予定','Handover')}<b>{dayTime(r.total)}</b></span></div>
 <p className="opNotice">{focus?warnings[focus.kind][jp?0:1]+' · '+focus.detail+'　'+warnings[focus.kind][jp?2:3]:view===3?l('通路上の目線 1.6 m · 位置と角度を調整','Eye 1.6 m · adjust position and angles'):view===1?l('ドラッグで回転。緑は歩行経路、橙は搬入経路、赤は吊り荷の到達範囲。','Drag to orbit. Green walk, amber haul, red suspended load reach.'):l('図の数字は工程ID。斜線はモデル上の検討範囲。','Numbers mark job IDs. Hatching indicates modeled exposure.')}</p>
 {invalid.length>0&&<p role="alert" className="yardAlert">{invalid.map(tr).join(' · ')}　{l('試算のみ。配置・搬入で修正してください。','Preview only. Revise under Layout.')}</p>}
 {r.stopAt!==null&&<p className="over">{tr('Strong wind stop')} · {dayTime(r.stopAt)} · {l('以降は未実行','Later jobs not run')}</p>}
 </div>
 <div className="opRight" key={tab}>
 {!!msg&&<p role="status" className="opMsg">{msg}</p>}
 {(tab===0||read)&&<>
 <h3>{l('作業前の確認','Pre-task review')} · {visible.length}</h3>
 {note&&<p className="opNote">{note}</p>}{recordList}
 <p>{current.map(j=>tr(j.name)).join(' / ')}　{l('記録区間','Flag windows')} {flagsAt.length}</p>
 {!read&&<select aria-label={l('工程フィルター','Filter tasks')} value={filter} onChange={e=>filterBy(+e.target.value)}><option value={-1}>{l('全工程の注意点','All flags')}</option>{p.order.map(i=><option key={i} value={i}>{tr(site[i])}</option>)}</select>}
 {visible.length===0&&<p>{l('該当標本なし。未検証範囲あり。','No flagged samples. Coverage is limited.')}</p>}
 {visible.map(review)}
 <h3>{l('作業順序','Job sequence')}</h3>{timeline}
 {read&&<>{queue}{summary}<button onClick={()=>{display(0);requestAnimationFrame(()=>window.print())}}>{l('印刷・PDF','Print / PDF')}</button></>}
 </>}
 {tab===1&&<>
 <h3>{l('仮置きと動線','Yard and routes')}</h3>
 {form(['yardX','yardZ','yardW','yardD'])}
 <div className="opBtns">{[1,4].map(i=><button key={i} disabled={r.jobs[i].start>=end} onClick={()=>{
 const j=r.jobs[i],run=j.dur*(i===1?.315:.35)/r.physical.team.waves.length
 seek(j.start+run+Math.floor((j.start%1440+run)/j.shift)*(1440-j.shift))
 root.current?.scrollTo(0,0)
 }}>{i===1?l('━ 荷下ろし','━ Unloading'):l('┄ クレーン搬送','┄ Transfer')}</button>)}</div>
 <p>{l('紫の実線は荷下ろし、青の破線は搬送。主機はヤード中心を経由。補助機の経路は個別です。','Solid violet unloading, dashed blue transfer. C1 routes via the yard centre. Auxiliary cranes retain individual routes.')}</p>
 <div className="yardCompare">
 <b>{l('主機・埋設管','C1 and pipe')}</b><b>{l('開始案','Original')}</b><b>{l('現在案','Draft')}</b>
 {['C1 radius','Unload travel','Transfer travel','Peak sway','Fall reach','Pipe stress'].map((k,i)=>{
 const value=(s:Result)=>i===5?s.rows[3][6]:i===4?s.physical.craneStats[0].reach:i===3?s.physical.paths3[1].peak:s.derived[k][0]
 const a=value(prior),b=value(r)
 return <React.Fragment key={k}><span>{i===5?l('追加応力 kPa','Stress kPa'):tr(k)+' m'}</span><span>{unit(a)}</span><strong className={(i===5&&b>r.limits[3][6])||(i===0&&invalid.length)?'over':''}>{unit(b)}</strong></React.Fragment>
 })}
 </div>
 <div className="opDiff"><span>{l('計画開始から引渡しまで','Planned duration')}</span><b>{prior.total} → {r.total} min</b></div>
 <p>{l('主機の移動による最短枠（荷下ろし / 搬送）','Minimum C1 slots (unload / transfer)')} {r.jobs[1].liftFloor} / {r.jobs[4].liftFloor} min</p>
 <p>{l('埋設管の試算幅','Pipe range')} {unit(.8*r.rows[3][6])}–{unit(1.2*r.rows[3][6])} kPa · {l('上限','Limit')} {unit(r.limits[3][6])} kPa</p>
 <details open={diff.added.length>0}><summary>{l('注意点の変化','Flag changes')}　+{diff.added.length} / −{diff.cleared.length}</summary>
 {diff.added.map(review)}
 {diff.cleared.map((z,i)=><p key={i}>− {tr(site[z.task])} · {warnings[z.kind][jp?0:1]} {z.kind==='crew'?tr(site[+z.detail]):z.detail}</p>)}
 </details>
 <p>{l('図の＋をドラッグ。離すと全工程を再計算。座標は m。','Drag + on the map. Release to rescan. Units in m.')}</p>
 <button onClick={()=>seek(scan.when)}>{l('最大占有へ','Peak stock')} · {unit(scan.peak)} m²</button>
 <svg className="opSpark" viewBox="0 0 360 52" preserveAspectRatio="none"><polyline stroke="#2157be" strokeWidth="2" fill="none" points={scan.stats.map(s=>[360*s.at/end,50-46*s.area/Math.max(1,scan.peak,c.yardW*c.yardD)].join(',')).join(' ')}/><path d={'M0 '+(50-46*c.yardW*c.yardD/Math.max(1,scan.peak,c.yardW*c.yardD))+'h360'} stroke="#bb431c" strokeDasharray="4 3"/><path d={'M'+360*t/end+' 0v52'} stroke="#18283c"/></svg>
 <p>{l('山数 / 整列上限','Stacks / fit')} {row.stacks} / {row.capacity} · {l('不足','Overflow')} {row.overflow}</p>
 {form(['walkX','walkEnd','walk','edge','leg','wireOn','wire','wireH'])}
 <h3>{l('搬入・退出','Haul and reverse')}</h3>{queue}
 {traffic.end>r.jobs[0].dur&&<button className="commit" onClick={()=>{
 try{
  const revised=fitDelivery(r,p,c),z=solve(x,revised)
  update({...data,t,p:revised})
  say(l('搬入枠を延長 · 引渡し','Delivery extended · handover')+' '+dayTime(r.total)+' → '+dayTime(z.total))
 }catch(e){report(e)}
 }}>{l('最終車に合わせて搬入枠を延長','Extend delivery to fit last truck')}</button>}
 {form(['truck','turn','gate','ramp','grade','lane','arrival','service'])}
 <h3>{l('仮設','Temporary works')}</h3>{form(['scaffold','up','down'])}
 <button onClick={()=>goto(0)}>{l('干渉を確認','Review flags')} · {flags.length}</button>
 </>}
 {tab===2&&<>
 <h3>{l('何が遅れるか','Disruption and recovery')}</h3>
 <div className="opForm"><label>{l('延期する工程','Postponed task')}<select value={change.job} onChange={e=>changeTo({...change,job:+e.target.value})}>{p.order.map(i=><option value={i} key={i}>{tr(site[i])}</option>)}</select></label>
 {(['days','minutes','absent','extra'] as const).map((k,i)=>numberCell((jp?['延期 日','追加 分','欠員 人','応援 班']:['Days lost','Extra min','Absent','Extra crews'])[i],change[k],0,[90,1440,17,5][i],n=>changeTo({...change,[k]:n}),'1'))}</div>
 <p>{l('欠員と応援は計画全体の人力工程に適用。1班3人を仮定。','Absences and extra crews affect manual work across the plan. Three workers per crew.')}</p>
 {options.some(v=>!v)&&<p className="over">{l('残員・班数・所要時間の範囲外。条件を修正。','Check staffing, crew and duration bounds.')}</p>}
 <div className="opCompare">{[null,...options].map((s,i)=>{
 if(i&&!s||i===2&&s?.d.extra===change.extra)return null
 const z=s?.after??r,fees=costs(z,s?.c??c)
 return <div key={i}><strong>{[l('現案','Current'),l('変更案','Trial'),l('応援＋1班','+1 crew')][i]}</strong>
 <b>{dayTime(z.total)}</b><span>Δ {unit(z.total-r.total)} min</span>
 <b>{money(s?.cost??cost.total)}</b><span>Δ {money((s?.cost??cost.total)-cost.total)}</span>
 <span>{l('人員','Trade')} {fees.staff}</span>
 <span>{l('労務','Labor')} {money(fees.labour)}</span><span>{l('重機','Plant')} {money(fees.plant)}</span><span>{l('足場','Scaffold')} {money(fees.temp)}</span>
 <span>{l('待ち','Wait')} {unit(fees.wait)} min</span><span>{l('確認','Flags')} {s?.events??flags.length}</span>
 {s&&<button onClick={()=>{update({...data,c:s.c,p:s.p,x:s.after.x,t:Math.min(s.after.jobs[change.job].start,s.after.stopAt??s.after.total)});changeTo({...change,absent:0,extra:0,days:0,minutes:0});goto(0)}}>{l('案を試す','Stage')}</button>}</div>
 })}</div>
 <p>{l('費用は労務・重機・足場の別試算。主画面の全体概算とは別集計。','Separate labor, crane and scaffold estimate. Do not add it to the main budget.')}</p>
 {form(['wage','hire','rent','idle'])}
 <h3>{l('開始のずれと資源待ち · 変更案','Start shift and resource wait · trial')}</h3>
 {options[0]&&p.order.map(k=><div className="opDiff" key={k}><span>{tr(site[k])}</span><b>{dayTime(options[0]!.after.jobs[k].start)}<br/>{l('待ち','Wait')} {unit(costs(options[0]!.after,options[0]!.c).waits[k])} min</b><span>{options[0]!.delta[k]>0?'+':''}{options[0]!.delta[k]} min</span></div>)}
 </>}
 {tab===3&&<>
 <h3>{l('工程と配置を更新','Update inputs')}</h3>
 <div className="opBtns"><button onClick={()=>download('Strata-schedule.xlsx',workbook(p))}>Excel ↓</button><button onClick={()=>download('Strata-site.json',JSON.stringify(notePack()))}>JSON ↓</button>
 <button onClick={()=>{try{localStorage.setItem(storeKey,JSON.stringify(notePack()));say(l('この端末に保存','Saved locally'))}catch(e){report(e)}}}>{l('端末保存','Save local')}</button>
 <button onClick={()=>{try{const s=localStorage.getItem(storeKey);if(!s)throw Error(l('保存なし','Empty'));load(restore(JSON.parse(s)));say(l('保存案を読込','Saved draft loaded'))}catch(e){report(e)}}}>{l('復元','Restore')}</button></div>
 <label className="opUpload">{l('ファイルを読み込む','Select file')} · XLSX / CSV / DXF / IFC / XYZ / LAS / PLY / JSON<input type="file" onChange={e=>{file(e.target.files?.[0]);e.target.value=''}}/></label>
 {draft&&<button className="commit" onClick={()=>update(draft)}>{l('読込内容を試す','Stage import')}</button>}
 <details><summary>{l('対応形式・原点・単位','File limits & coordinates')}</summary>
 <p>{l('Excelは1枚目の値のみ。id、開始分、所要分。列名と工程IDは書き出した表を参照。マクロ・数式は使えません。','First sheet values. Use exported headers and IDs. No macros or formulas.')}</p>
 <p>{l('東・北の原点を引いて倍率を適用。DXFはLOT・ROAD・PIPE・BUILDINGの直線ポリライン、建物の既定高9m。IFCは鉛直矩形押出の外形のみ。点群は XYZ・非圧縮LAS・ASCII PLY。1m格子の上端1600点まで、最低標高基準。未対応要素は検査されません。','Subtract origin then scale. DXF linear LOT, ROAD, PIPE, BUILDING polylines, 9m default. IFC vertical rectangular extrusions only. XYZ, LAS uncompressed, ASCII PLY. Up to 1600 cell tops at 1m, relative to lowest point. Unsupported geometry is unchecked.')}</p>
 {form(['ox','oz','scale'])}</details>
 <h3>{l('実績を記録','Record progress')} · {dayTime(t)}</h3>
 <p>{l('時刻を合わせ、工程ごとに実績を入力。空欄は未報告。再入力で最新の記録に更新します。予定は変更しません。','Seek to the observation time. Leave unreported jobs blank. One latest entry per task. Schedule stays unchanged.')}</p>
 {recordList}
 <h3>{l('工程を直接編集','Edit jobs')}</h3>
 <p>{l('◆ 1分延長で引渡しが遅れる工程。開始は最早時刻。入力は分。','◆ A one-minute extension delays completion. Earliest starts and nominal durations in minutes.')}</p>
 {p.order.map(k=><div className="opEdit" key={k}><button className={crit[k]?'keyJob':''} onClick={()=>seek(r.jobs[k].start)}>{crit[k]?'◆ ':''}{tr(site[k])}</button>
 {numberCell(l('開始','Start'),p.start[k],0,525600,v=>setPlan(k,'start',v),'1')}
 {numberCell(l('所要','Duration'),p.duration[k],1,720,v=>setPlan(k,'duration',v),'1')}
 <label>{l('実績 %','Done %')}<input type="number" min="0" max="100" step="any" aria-label={tr(site[k])+l(' 実績 %',' Done %')} placeholder="—" key={String(data.actual?.[k])} defaultValue={data.actual?.[k]?.[1]??''} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}} onBlur={e=>{
  const a=e.currentTarget,actual={...data.actual}
  if(!a.checkValidity()){a.value=String(actual[k]?.[1]??'');return}
  if(a.value===String(actual[k]?.[1]??''))return
  if(a.value==='')delete actual[k]
  else actual[k]=[t,a.valueAsNumber]
  update({...data,t,actual})
 }}/></label></div>)}
 </>}
 {tab===4&&<>
 <h3>{l('当日の連絡事項','Briefing notes')}</h3>
 <textarea maxLength={500} value={note} aria-label={l('連絡メモ','Notes')} onChange={e=>{set({...data,note:e.target.value});url('')}}/>
 <p>{l('閲覧用にも図面・工程・メモを含みます。共有先と機密性を確認してください。リンクには同じアプリの配信環境が必要です。','The brief includes site data, schedule and notes. Share carefully. The link requires access to this hosted app.')}</p>
 <div className="opBtns"><button className="commit" onClick={()=>{
 const code=encode(notePack()),src=document.querySelector('script[defer]')?.textContent
 if(!src){say(l('単一HTML版を使用してください','Use standalone HTML'));return}
 const css=Array.from(document.querySelectorAll('style')).map(v=>v.outerHTML).join('')
 download('Strata-brief.html','<!doctype html><html data-brief="'+code+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+css+'</head><body><div id="root"></div><script defer>'+src+'<'+ '/script></body></html>')
 }}>{l('閲覧HTML ↓','Offline brief ↓')}</button>
 <button onClick={async()=>{const s=location.href.split('#')[0]+'#brief='+encode(notePack())
 if(s.length>8000||location.protocol==='file:'){say(l('閲覧HTMLをご使用ください','Use offline brief'));return}
 url(s);try{await navigator.clipboard.writeText(s);say(l('リンクをコピーしました','Copied'))}catch{say(l('下のURLをコピー','Copy URL below'))}}}>{l('閲覧URL','Brief URL')}</button>
 <button onClick={()=>{display(0);requestAnimationFrame(()=>window.print())}}>{l('印刷・PDF','Print / PDF')}</button></div>
 {link&&<input aria-label="URL" style={{width:'100%'}} readOnly value={link} onFocus={e=>e.target.select()}/>}
 <p>{l('日影は指定角度から平地に投影。夜間は非表示。','Shadows on level ground from specified angles. Disabled at night.')}</p>
 {form(['sun','az'])}{recordList}{queue}{summary}
 <h3>{l('当日の注意点','Shift flags')}</h3>{dayFlags.map(review)}</>}
 <p className="opNotice">{l('仮定に基づく離散検査。無印でも未確認。安全判定・作業許可には使用不可。','Sampled estimates. Unflagged locations remain unverified. No safety or work authorization.')}</p>
 </div></div>
 </div>
}
