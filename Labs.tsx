import {reachRatio} from './envelope.ts'
import React,{useRef,useEffect,useMemo,useState} from 'react'
import * as T from 'three'
import {SVGRenderer} from 'three/examples/jsm/renderers/SVGRenderer.js'
import {materials,stockIDs,modes} from './materials.ts'
import {simulate,initPhysics} from './impact.ts'
import type {Clip} from './impact.ts'
import {oppositeNow,roads} from './opposite.ts'
import {frameProgress,compression,stock,motion,instant,targets} from './engine.ts'
import type {Result} from './engine.ts'
const fmt=(n:number)=>Number(n.toPrecision(3))
type Props={r:Result,jp:boolean}
function World({clip,frame,jp}:{clip:Clip,frame:number,jp:boolean}){
 const root=useRef<HTMLDivElement>(null),current=useRef(frame),draw=useRef(()=>{})
 current.current=frame
 useEffect(()=>{
 const host=root.current!,scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.03,500)
 const canvas=document.createElement('canvas')
 const gpu=!!canvas.getContext('webgl2',{antialias:true})
 const renderer=gpu?new T.WebGLRenderer({canvas,antialias:true}):new SVGRenderer()
 host.appendChild(renderer.domElement)
 scene.background=new T.Color(0xe4ecf4)
 scene.add(new T.HemisphereLight(0xffffff,0x8698b3,2))
 const sun=new T.DirectionalLight(0xfff3d5,2.2)
 sun.position.set(6,12,4);scene.add(sun)
 const grid=new T.GridHelper(60,60,0x91a0b5,0xc3d0dc);scene.add(grid)
 const geo=new T.BoxGeometry(),card=materials[clip.id],mat=new T.MeshStandardMaterial({color:card.color,roughness:.6}),base=new T.MeshStandardMaterial({color:0x8092a9}),piece=new T.MeshStandardMaterial({color:0xda7734})
 const meshes=new Map<number,T.Mesh>()
 const first=clip.frames[0].at(-1)!,height=first.p[1],cx=clip.frames[Math.max(0,Math.round(clip.hit*60))].at(-1)!.p[0]
 let yaw=.48,pitch=.34,zoom=1,prev:number[]=[]
 const edgeGeo=new T.EdgesGeometry(geo),stroke=new T.LineBasicMaterial({color:0x273a52})
 draw.current=()=>{
 const f=current.current
 for(const mesh of meshes.values())mesh.visible=false
 for(const body of clip.frames[f]){
 let box=meshes.get(body.id)
 if(!box){
 box=new T.Mesh(geo,body.part?piece:body.id<=clip.n?base:mat)
 box.add(new T.LineSegments(edgeGeo,stroke));meshes.set(body.id,box);scene.add(box)
 }
 box.visible=true;box.position.fromArray(body.p);box.quaternion.fromArray(body.q);box.scale.fromArray(body.size)
 }
 const fall=Math.max(0,1-f/Math.max(1,clip.hit*60)),size=Math.max(4,first.size[0]*1.15,clip.n*first.size[1]*1.2,height*fall)
 const radius=size*1.65*zoom,center=new T.Vector3(cx*(1-fall),Math.max(.6,height*fall*.66,clip.n*first.size[1]*.6),0)
 camera.position.set(Math.sin(yaw)*radius,Math.sin(pitch)*radius,Math.cos(yaw)*radius).add(center)
 camera.lookAt(center);renderer.render(scene,camera)
 }
 const resize=new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return
 camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);draw.current()})
 resize.observe(host)
 host.onpointerdown=e=>{host.setPointerCapture(e.pointerId);prev=[e.clientX,e.clientY]}
 host.onpointermove=e=>{if(!prev.length)return;yaw-=(e.clientX-prev[0])*.012;pitch=T.MathUtils.clamp(pitch+(e.clientY-prev[1])*.008,.06,1.4);prev=[e.clientX,e.clientY];draw.current()}
 host.onpointerup=host.onpointercancel=()=>{prev=[]}
 host.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(e.deltaY*.001),.3,5);draw.current()}
 return()=>{resize.disconnect();host.replaceChildren();host.onpointerdown=host.onpointermove=host.onwheel=null;grid.dispose();[geo,mat,base,piece,stroke,edgeGeo].forEach(g=>g.dispose());if(renderer instanceof T.WebGLRenderer)renderer.dispose()}
 },[clip])
 useEffect(()=>draw.current(),[frame])
 const c=materials[clip.id],now=frame/60,hit=now>=clip.hit&&clip.hit>0,split=clip.broken>0&&now>=clip.broken
 const tracking=clip.frames[frame].find(b=>b.id>clip.n)!
 return <div className="experiment"><div ref={root} className="world"/>
 <b>{split?(jp?'分割モデル作動':'Split triggered'):hit?(jp?'接触済み':'Contact'):(jp?'落下中':'Falling')} · {modes[c.mode][+jp]}</b>
 <p>{fmt(clip.mass)} kg · {jp?'衝突時':'Impact'} {fmt(clip.impactEnergy/1000)} kJ · {jp?'分割片':'Segments'} {clip.frames[frame].filter(b=>b.part).length}</p>
 <p>{jp?'最大水平移動':'Max travel'} {fmt(clip.maxDistance)} m · {jp?'接触開始':'Contacts'} {clip.contacts}</p>
 <details><summary>{jp?'6軸の状態と物性':'6-DOF state and properties'}</summary>
 {Object.entries({XYZ:tracking.p,'q xyzw':tracking.q,'v m/s':tracking.v,'ω rad/s':tracking.omega}).map(([k,a])=><p key={k}>{k} · {a.map(fmt).join(' / ')}</p>)}
 <p>ρ {c.rho} kg/m³ · E {fmt(clip.model.E)} MPa · μ {c.mu} · e {c.bounce} · ζ {c.damping}</p>
 <p>{jp?'参考応力':'Reference stress'} {c.strength} MPa · {jp?'比エネルギー仮定':'Energy proxy'} {fmt(clip.model.energy)} J/kg</p>
 <p>{jp?'静的ひずみ':'Static strain'} {fmt(clip.model.strain*100)}% · ΔL/L {fmt(clip.model.expansion*100)}% · {jp?'扁平率':'Ovality'} {fmt(clip.model.ring*100)}% · α {fmt(clip.model.absorption)}</p>
 </details></div>
}
export function ImpactLab({r,jp}:Props){
 const [left,L]=useState(stockIDs[r.x.material]??0),[right,R]=useState(left===1?0:1),[ok,ready]=useState(false),[error,E]=useState(''),[frame,F]=useState(0),[playing,P]=useState(true),[speed,S]=useState(.5)
 const [height,H]=useState(r.x.drop||8),[temperature,setTemp]=useState(20)
 useEffect(()=>{initPhysics().then(()=>ready(true)).catch(e=>E(String(e)))},[])
 const clips=useMemo(()=>ok?[left,right].map(id=>simulate({...r.x,drop:height},id,temperature)):[],[ok,left,right,height,r,temperature])
 useEffect(()=>{F(0);P(true)},[clips])
 useEffect(()=>{if(!ok||!playing)return
 let time=performance.now(),carry=0
 const id=setInterval(()=>{const next=performance.now();carry+=(next-time)*speed*.06;time=next
 const n=Math.floor(carry);carry-=n;F(i=>(i+n)%301)},16)
 return()=>clearInterval(id)},[playing,speed,ok])
 const opts=materials.map((m,i)=><option key={i} value={i}>{String(m.group).padStart(2,'0')} · {jp?m.ja:m.en}</option>)
 return <><b>Three.js × Rapier · 120 Hz · {jp?'23区分の比較試験':'23 material families'}</b>
 <p>{jp?'同寸法の試験片を同じ積み方で落下。青灰は積み荷、橙は分割片。ドラッグで回転。':'Equal geometry and stack. Blue-grey is the stack, orange marks fragments. Drag to orbit.'}</p>
 <div className="row">{[[0,1],[9,10],[2,12],[20,25]].map(([a,b])=><button key={a} onClick={()=>{L(a);R(b)}}>{[a,b].map(i=>jp?materials[i].ja:materials[i].en).join(' / ')}</button>)}</div>
 <div className="rigControls"><button className="blue" onClick={()=>P(!playing)}>{playing?'Ⅱ':'▶'}</button><button onClick={()=>F(0)}>↺</button>
 <select aria-label="Rate" value={speed} onChange={e=>S(+e.target.value)}>{[.1,.25,.5,1,2].map(i=><option key={i} value={i}>{i}×</option>)}</select>
 <input aria-label="Impact time" type="range" min={0} max={300} value={frame} onChange={e=>{P(false);F(+e.target.value)}}/>{(frame/60).toFixed(2)} s</div>
 {error||(!ok?'Loading Rapier…':<div className="rigPair">{clips.map((clip,i)=><section key={i}>
 <select aria-label={i?'B':'A'} value={clip.id} onChange={e=>(i?R:L)(+e.target.value)}>{opts}</select>
 <World {...{clip,frame,jp}}/></section>)}</div>)}
 <div className="row">{jp?'試験高さ':'Drop'}<select value={height} onChange={e=>H(+e.target.value)}>{[...new Set([r.x.drop,.5,2,5,8,15,30])].map(h=><option key={h} value={h}>{h} m</option>)}</select>
 {jp?'温度':'Temperature'}<select value={temperature} onChange={e=>setTemp(+e.target.value)}>{[20,60,160,245].map(h=><option key={h} value={h}>{h} °C</option>)}</select>
 {r.x.L} × {r.x.W} × {r.x.H} m · {r.x.mass?(jp?'質量固定':'Mass override'):(jp?'密度換算':'Density mass')}</div>
 <small>{jp?'全物性は説明用推定。試験片は同じ直方体。破断は初回接触の鉛直運動エネルギーで既定形状に分割する仮説。鋼・ゴム・管・粘弾性材は分割しません。実際の破片数や飛散距離は判定できません。':'Illustrative presets. Identical cuboid specimens. A first-contact energy rule releases preset pieces. Metals, rubber, pipes and viscoelastic samples stay intact. No prediction of actual fragment count or range.'}</small></>
}
export function Across({r,t,jp,tr,setTime,play,toggle}:Props&{t:number,tr:(s:string)=>string,setTime:(n:number)=>void,play:boolean,toggle:()=>void}){
 const [chosen,select]=useState(''),[metric,choose]=useState(0)
 const lines=roads(r.x),sites=r.across,selected=sites.find(s=>s.id===chosen)||sites[0]
 if(!selected)return <p>{jp?'対岸の建物が未登録です。図面・地図で工事中心と建物の間に道路中心線を設定してください。':'No building across a road. Place a road centreline between the work and a building in Plans & map.'}</p>
 const span=Math.max(30,...sites.map(s=>Math.max(Math.abs(s.a),Math.abs(s.b))))*1.12,k=240/span
 const fraction=stock(r,t),residual=compression(r,t),frame=frameProgress(r,t)
 const reach=motion(r,t).reach
 const values=sites.map(s=>s.main>=0?instant(r,s.main,t):oppositeNow(r,s,t,fraction,residual,frame,reach))
 const now=values[sites.indexOf(selected)]
 const ratio=(v:number|null,limit:number,j:number)=>v==null?0:j===1?10**((v-limit)/20):j===5?reachRatio(v,limit):v/limit
 const tone=(i:number)=>{const a=ratio(values[i][metric],sites[i].cap[metric],metric);return a>=1?'#be3c1c':a>=.8?'#ca8016':'#16707c'}
 const unit=(v:number|null,j:number)=>(v===null?'—':fmt(v))+' '+r.u[j]
 return <><b>{sites.length} {jp?'棟 · 工事中心から建物中心までに道路中心線を横切る建物':'buildings · road centreline between source and building centre'}</b>
 <div className="rigControls"><button onClick={toggle}>{play?'Ⅱ':'▶'}</button><input type="range" aria-label="Across time" min="0" max={r.stopAt??r.total} value={t} step=".05" onChange={e=>setTime(+e.target.value)}/>{fmt(t)} min</div>
 <div className="roadGrid"><div><select aria-label="Layer" value={metric} onChange={e=>choose(+e.target.value)}>{r.labels.map((s,i)=><option key={s} value={i}>{tr(s)}</option>)}</select>
 <svg viewBox="-240 -240 480 480" style={{width:'100%',background:'#eff4f9',borderRadius:10}}>
 {lines.map(([a,b,c,d],i)=><line key={i} x1={k*a} y1={k*b} x2={k*c} y2={k*d} stroke="#c3d0db" strokeWidth={Math.min(25,r.x.roadWidth*k)}/>)}
 <circle r={10} fill="#225bea"/><path d={'M0 0L'+k*selected.a+' '+k*selected.b} stroke="#275bb8" strokeDasharray="5 3" strokeWidth="2"/>
 <circle cx={selected.cross[0]*k} cy={selected.cross[1]*k} r="4" fill="#254fbe"/>
 {sites.map((s,i)=><g key={s.id} style={{cursor:'pointer'}} transform={'translate('+k*s.a+','+k*s.b+')'} onClick={()=>select(s.id)}><title>{s.id+' '+unit(values[i][metric],metric)}</title><rect x="-7" y="-7" width="14" height="14" rx="3" fill={tone(i)} stroke={s===selected?'#152d53':'white'} strokeWidth={s===selected?3:1}/>{s===selected&&<circle r="12" stroke="#185fe1" fill="none" strokeWidth="2"/>}{s.ratios[metric]>1&&<text textAnchor="middle" y={4} fill="white" fontSize="11">!</text>}</g>)}
 </svg><small>{jp?'! 全工程で超過 · 色は現在値 · 青線は経路':'! full-run exceedance · current colour · blue path'}</small></div>
 <div><select aria-label="Building" value={selected.id} onChange={e=>select(e.target.value)}>{sites.map((s,i)=><option value={s.id} key={s.id}>{s.id} {s.main>=0?tr(targets[s.main]):fmt(s.d)+' m'} · {unit(values[i][metric],metric)}</option>)}</select>
 <p>{selected.id} · {fmt(selected.d)} m · {jp?'建物高':'Height'} {fmt(selected.h)} m</p>
 <table><thead><tr>{(jp?['指標','現在','全工程','閾値']:['Metric','Now','Run','Limit']).map(s=><th key={s}>{s}</th>)}</tr></thead>
 <tbody>{r.labels.map((s,j)=><tr key={s}><td>{tr(s)} ({r.u[j]})</td><td>{now[j]===null?'—':fmt(now[j]!)}</td><td>{fmt(selected.values[j])}{selected.ratios[j]>1?' !':''}</td><td>{fmt(selected.cap[j])}</td></tr>)}</tbody></table>
 <p>{jp?'対岸での最大比':'Highest across road'} · {sites[0].id} · {tr(r.labels[sites[0].ratios.indexOf(sites[0].score)])} · {fmt(sites[0].score)}×</p>
 <small>{jp?'追加棟は高さから固有振動数を仮定。中心点で評価。道路構造の減衰や地中構造は未校正。':'Added buildings use an assumed frequency from height. Centre samples only. Road and subsoil transmission are uncalibrated.'}</small>
 </div></div></>
}
import {header,checkField} from './validation.ts'
export function FieldCheck({r,jp,save,record}:Props&{save:(v:any,name:string)=>void,record:(v:any)=>void}){
 const [csv,change]=useState(header+'\n'),[report,set]=useState<ReturnType<typeof checkField>|null>(null),[err,fail]=useState('')
 function update(s:string){change(s);fail('');set(null)}
 return <><h3>{jp?'実測照合 · 現場判定は未検証':'Field comparison · unvalidated'}</h3>
 <p>{jp?'時刻は現在の工程表に合わせた分。測点は調整用 fit と評価用 holdout で分離。実測の誤差幅を同じ単位で入力してください。現場の時計と自動同期しません。':'Align minutes to this schedule. Keep fit and holdout stations separate. Supply absolute observation uncertainty in matching units. No automatic clock alignment.'}</p>
 <p>{targets.join(' / ')} / B01…<br/>Vibration (mm/s), Noise (dB), Settlement (mm), Differential (mm), Added stress (kPa)</p>
 <input type="file" accept=".csv" onChange={async e=>{const file=e.target.files?.[0];if(file)update(await file.text())}}/>
 <textarea value={csv} onChange={e=>update(e.target.value)} aria-label="CSV"/>
 <button className="blue" onClick={()=>{try{const data=checkField(r,csv);set(data);record({event:'Field comparison',stats:data.stats,safetyValidated:false,x:r.x})}catch(e){fail(String(e))}}}>{jp?'照合する':'Compare measurements'}</button>
 {err&&<p role="alert">{err}</p>}
 {report&&<><div className="scroll"><table><thead><tr>{['Metric','Set','n','Bias','MAE','RMSE','> ±u'].map(k=><th key={k}>{k}</th>)}</tr></thead><tbody>{report.stats.map(s=><tr key={s.key+s.split}>{[s.key+' · '+s.unit,s.split,s.n,fmt(s.bias),fmt(s.MAE),fmt(s.RMSE),s.outside].map((v,i)=><td key={i}>{v}</td>)}</tr>)}</tbody></table></div>
 <button onClick={()=>save({...report,x:r.x,jobs:r.jobs},'field-comparison')}>JSON ↓</button></>}
 <small>{jp?'誤差＝モデル値−観測値。±u は入力した観測不確かさ。モデルの誤差保証・校正・認証ではありません。':'Residual = model minus observation. ±u describes observed uncertainty only. No automatic calibration or certification.'}</small></>
}
