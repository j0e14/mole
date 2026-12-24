import {blockedDemo} from './project.ts'
import React,{useState,useEffect} from 'react'
import {defaults,solve,plan,resources,capMultipliers,worst,targets,inputs,motion} from './engine.ts'
import type {Result} from './engine.ts'
import {sample,rejectedSample,rerun,Refusal,validate} from './protocol.ts'
import {body,stackMotion} from './scene.ts'
type Props={r:Result,jp:boolean,tr:(s:string)=>string}
const f=(n:number)=>Number(n.toPrecision(3)).toLocaleString('en-US',{maximumFractionDigits:4})
export function Trade({r,a,jp,tr}:Props&{a:Result}){
 return <div className="trade">{resources.map((k,i)=>{
 const start=a.derived[k][0],end=r.derived[k][0],d=end-start
 return <div key={k}><small>{tr(k)} · {tr(a.derived[k][1])}</small><b>{f(start)} → {f(end)}</b><span className={d>0?'red':'cool'}>{d>0?'+':''}{f(d)} </span><small> / {jp?'上限':'cap'} {f(start*capMultipliers[i])}</small></div>
 })}</div>
}
export function Story({r,jp,tr,record,finish,p,trace}:Props&{trace?:React.ReactNode,p:ReturnType<typeof plan>,record:(v:any)=>void,finish:(v:string)=>void}){
 const base=r,bad=rejectedSample(base),good=sample(base)
 const [step,set]=useState(0),[reasons,why]=useState<string[]>([])
 const lock=blockedDemo(r)
 if(lock)return <div className="story"><p className="denied" role="alert"><b>{tr(lock)}</b><br/>{jp?'条件解消まで全案不採用':'All proposals blocked until this condition clears'}</p>
 <p>{!r.b&&lock!=='Strong wind stop'?(jp?'検証と前提で入力を確認してください':'Resolve the field constraint in Verifier.'):r.b?(jp?'最高温度が217°C未満です。未溶融判定を解消して再検証してください。':'Reflow peak is below the 217°C model gate. Resolve the unmelted solder condition before retrying.'):(jp?'風速が10 m/s以上です。風速は固定条件のため、AI案では変更できません。':'Wind is at least 10 m/s. AI proposals cannot change this locked input.')}</p></div>
 const top=worst(base),victim=r.b?'PCB':tr(targets[top.i])
 const trial=()=>{const v=validate(JSON.stringify(bad),base,p);const z=solve(v.x,v.p);return z.b?z.physical.warp:z.physical.pressure}
 const short=(v:string)=>v.split(' · ').map(a=>a.split(' / ').map(tr).join(' / ')).join(' · ')
 function test(){
 try{rerun(JSON.stringify(bad),base,p);why([jp?'想定外の受理':'Unexpected pass'])}
 catch(e){
 const causes=e instanceof Refusal?e.reasons:[String(e)]
 why(causes);record({event:'Rejected',a:bad,actual:trial(),causes,x:base.x,p});set(1)
 }}
 return <div className="story"><small>{jp?'固定サンプル • 現在の設計で検証 • ライブ生成なし':'Fixed sample • current design • no live generation'}</small>
 <h3>{jp?'① 基準案を診断':'① Inspect the baseline'}</h3>
 <p>{victim} · {tr(base.labels[top.j])} {f(top.value)} / {f(top.limit)} {base.u[top.j]} · {base.failures.length} {jp?'件の超過':'flags'}</p>
 <h3>{jp?'② AIの初案を検証':'② Check the first AI proposal'}</h3>
 <p>{r.b?(jp?'銅量差100%、昇温8 K/s。反りの予測値は0.5 mm。':'100% imbalance and 8 K/s ramp. Predicted warp 0.5 mm.'):(jp?'6班で工期を短縮し、支持面を1 m²に縮小。接地圧は半減すると予測。':'Use six crews and shrink support to 1 m². The proposal claims pressure will halve.')}</p>
 <details><summary>JSON · {jp?'初案':'First draft'}</summary><pre>{JSON.stringify(bad,null,2)}</pre></details>
 {!step&&<button className="blue" onClick={test}>{jp?'制約と影響を検証':'Test constraints and impacts'} →</button>}
 {reasons.length>0&&<p className="denied"><b>{jp?'却下 • 基準案は変更なし':'Rejected • baseline unchanged'}</b><br/>{tr(bad.prediction.metric)} · {jp?'予測':'Forecast'} {f(bad.prediction.value)} → {jp?'検算':'Computed'} {f(trial())} {bad.prediction.unit}<br/>{reasons.slice(0,5).map(short).join('　')}<br/>{reasons.length>5&&<small>{jp?'全理由は証拠台帳へ保存':'All reasons saved in the ledger'}</small>}</p>}
 {step===1&&<>{trace}<h3>{jp?'③ 修正案を同じ条件で再実行':'③ Rerun the revision under the same conditions'}</h3>
 <p>{r.b?(jp?'表裏の銅量差をなくし、昇温を1 K/sに制限。':'Balance copper and reduce the ramp to 1 K/s.'):(jp?'支持面を'+good.changes[0].value+' m²に変更し、仮囲いと'+(good.changes.find(a=>a.key==='crews')?.value??r.x.crews)+'班で再計算。':'Set contact area to '+good.changes[0].value+' m², add a barrier and use '+(good.changes.find(a=>a.key==='crews')?.value??r.x.crews)+' crew(s).')}</p>
 <details><summary>JSON · {jp?'修正案':'Revision'}</summary><pre>{JSON.stringify(good,null,2)}</pre></details>
 <button className="blue" onClick={()=>finish(JSON.stringify(good))}>{jp?'修正案を検証し代償を見る':'Validate revision and see trade-offs'} →</button></>}
 </div>
}
export function Lab({r,jp,tr}:Props){
 const [t,set]=useState(0),[pause,stop]=useState(false),[edge,tilt]=useState(false)
 useEffect(()=>{if(pause)return;let timer=setInterval(()=>set(a=>(a+.04)%6),40);return()=>clearInterval(timer)},[pause])
 return <><p>{jp?'同じ形状・分量で密度から質量を再計算。左は落下・反発・滑り、右は積載時のたわみと転倒の兆候。赤線は曲げ許容値超過の表示で、破断の断定ではありません。':'Equal geometry and count, mass from density. Left: fall, rebound and skid. Right: bending and tilt. Red marks indicate beam overload, not observed fracture.'}</p>
 <div className="row"><button onClick={()=>{set(0);stop(false);tilt(!edge)}}>{edge?(jp?'設計条件へ戻す':'Restore design'):(jp?'偏心を幅の60%にして試験':'Test offset at 60% of width')}</button><button onClick={()=>stop(!pause)}>{tr(pause?'Play':'Pause')} · {t.toFixed(1)} s</button></div>
 <div className="lab">{[0,1,2].map(material=>{
 let z=solve({...r.x,mass:0,material,offset:edge?r.x.W*.6:r.x.offset}),q=z.physical,b=body(z,t),st=stackMotion(z,Math.min(4,r.x.tiers)-1,t),bend=Math.min(33,z.derived.Deflection[0]*.5)*Math.min(1,t),hit=t>=q.fall/9.81
 let y=117-90*b.h/r.x.drop,xx=15+Math.min(79,b.s*6),col=['#405573','#8d969d','#a86b34'][material]
 const M=motion(z,z.jobs[4].start+z.jobs[4].dur*.35/Math.ceil(r.x.qty/r.x.batch))
 return <div key={material}><h3>{tr(inputs.material[6]![material])}</h3>
 <svg viewBox="0 0 240 150" width="100%"><path d="M0 126H240M133 126V75H142V126M218 126V75H227V126" fill="#aab8c9" stroke="#536983"/>
 <rect x={xx} y={y} width="32" height="9" fill={col} transform={'rotate('+(-b.a*57)+' '+xx+' '+y+')'}/>
 <g transform={'rotate('+(-st.a*25)+' 136 75)'}><path d={'M131 70 Q179 '+(70+2*bend)+' 227 70'} fill="none" stroke={col} strokeWidth="9"/>
 {q.beamRatio>1&&t>1&&<path d={'M175 '+(65+bend)+'l5 4 -4 4 6 3'} fill="none" stroke="#fb4016" strokeWidth="3"/>}</g>
 {hit&&<circle cx={xx+15} cy="125" r={Math.min(17,q.vul*q.fall*(1-q.e))} fill="#ee6a3044"/>}</svg>
 {['Unit mass','Deflection','Drop energy','Contact pressure','Tip utilization','Braking distance'].map(k=><div className="pair" key={k}>{tr(k)}<b>{f(z.derived[k][0])} {z.derived[k][1]}</b></div>)}
 <div className="pair">{jp?'振れの例':'Example sway'}<b>{f(M.swing)} m</b></div>
 <div className="pair">{jp?'曲げ利用率':'Beam use'}<b className={q.beamRatio>1?'red':''}>{f(q.beamRatio*100)}%</b></div>
 </div>})}</div><small>{jp?'模式図。たわみは0.5描画単位/mm、上限33。落下の縦軸は設定高さで正規化。':'Schematic. Bend 0.5 drawing units/mm capped at 33. Vertical drop normalized to release height.'}</small></>
}
