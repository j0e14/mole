import React,{useState,useMemo} from 'react'
import {actions,trace,progress,mitigations,suggested,scenario} from './field.ts'
import {phase,channels,instant,targets,resources,running,inputs,capMultipliers} from './engine.ts'
import type {Plan,Result} from './engine.ts'
import {response} from './materials.ts'
type Shared={r:Result,t:number,jp:boolean,tr:(v:string)=>string}
const f=(n:number|null)=>n==null?'—':(+n.toFixed(2)).toLocaleString('en')
const layerFor=[0,1,2,3,3,4,3]
export function Brief({r,t,jp,tr,launch}:Shared&{launch:()=>void}){
 const {current,finished,next,done,stop}=progress(r,t,jp)
 const job=current[0]
 return <button className="brief" onClick={launch}>
 <strong>{jp?'被害・対策を試算':'Simulate impacts'} ↗ <span>{Math.floor(done*100)}%</span></strong>
 <span className="briefBar"><i style={{width:done*100+'%'}}/></span>
 <span>{finished}/16 · {stop?tr('Strong wind stop'):job?r.x.recipe?tr(job.name):actions[job.i][jp?0:1]:finished===16?tr('Handover'):tr('Idle')}{next&&!stop?' → '+tr(next.name):''}</span>
 </button>
}
type Plot=ReturnType<typeof trace>
function Curve({a,b,t,jp,seek}:{a:Plot,b:Plot,t:number,jp:boolean,seek:(n:number)=>void}){
 const max=Math.max(1,a.cap,b.cap,a.peak??0,b.peak??0)*1.1
 const y=(v:number)=>92-88*Math.max(0,v)/max
 const line=(s:Plot)=>{
  let pen=false,path=''
  for(const p of s.points){
   if(p.value===null){pen=false;continue}
   path+=(pen?'L':'M')+(540*p.work/s.total).toFixed(2)+' '+y(p.value).toFixed(2)
   pen=true
  }
  return path
 }
 const nearest=a.points.find(p=>p.t>=t)??a.points.at(-1)
 return <div className="fieldCurve"><svg role="img" aria-label={jp?'各案の勤務時間と応答':'Response by worked shift time'} viewBox="0 0 540 96" preserveAspectRatio="none" onClick={e=>{
 const k=(e.clientX-e.currentTarget.getBoundingClientRect().left)/e.currentTarget.getBoundingClientRect().width
 const p=a.points.find(v=>v.work>=a.total*k)??a.points.at(-1)
 if(p)seek(p.t)
 }}>
 <rect width="540" height={y(a.cap)} fill="#ffede4"/>
 {[24,48,72,96].map(i=><path key={i} d={'M0 '+i+' h540'} stroke="#92a5bc44"/>)}
 <path d={'M0 '+y(a.cap)+' h540'} stroke="#ca5222" strokeDasharray="4 3"/>
 <path d={line(a)} fill="none" stroke="#234fc4" strokeWidth="1.8"/>
 <path d={line(b)} fill="none" stroke="#00806a" strokeWidth="1.8" strokeDasharray="6 2"/>
 {nearest&&<path d={'M'+540*nearest.work/a.total+' 0 v96'} stroke="#132038" strokeWidth="2"/>}
 </svg><small>{jp?'各案の勤務時間 0–100% · 橙は上限超過域 · クリックで現案を移動':'0–100% of each shift timeline · orange above limit · click to seek current'}</small></div>
}
export function Field({r,t,jp,tr,p,start,go,apply}:Shared&{p:Plan,start:number[],go:(n:number,target:number,layer:number,follow:boolean,metric:number,task?:number)=>void,apply:(z:Result,target:number,layer:number,k:number,metric:number,data:object)=>void}){
 const [i,I]=useState(start[0]),[j,J]=useState(start[1]),[opts,set]=useState([suggested[start[1]]])
 const text=(ja:string,en:string)=>jp?ja:en
 const z=useMemo(()=>scenario(r,p,opts),[r,p,opts])
 const a=useMemo(()=>trace(r,i,j),[r,i,j]),b=useMemo(()=>trace(z,i,j),[z,i,j])
 const info=progress(r,t,jp)
 const unit=r.u[j],layer=layerFor[j]
 const name=(s:string)=>s.split(/( · | \/ )/).map(tr).join('')
 const changed=Object.keys(z.x).filter(k=>r.x[k]!==z.x[k])
 const extra=z.failures.filter(s=>!r.failures.includes(s))
 const on=info.current.map(v=>v.i)
 function select(i:number,j:number){I(i);J(j);set([suggested[j]])}
 const modes=[
 ['繰返し振動・継手変位の確認','Check joint movement under vibration'],['騒音曝露・遮音の不足','Noise exposure and screening'],['粉塵の累積曝露','Accumulated dust exposure'],['沈下の進展','Settlement progression'],['沈下差による傾きの兆候','Tilt from differential settlement'],['落下時の到達と最短離隔','Possible reach vs route clearance'],['追加荷重による変形','Deformation under added stress']]
 const first=(v:Plot)=>v.first==null?'—':f(v.first)+' min'
 const event=(v:Plot)=>v.active.map(k=>tr(r.jobs[k].name)).join(' + ')||'—'
 const outcome=(v:Plot,s:Result)=>{
 if(v.peak===null)return '—'
 if(i===3&&j===6)return f(100*response(s.x.pipeType?22:11,v.peak,20,0,0).ring)+'%'
 if(i===2&&j===6)return f(100*response(16,v.peak,s.x.roadTemp,s.jobs[0].dur*60,s.x.rain).strain)+'%'
 return f(v.cap-v.peak)+' '+unit
 }
 const shape=(v:Plot,s:Result)=>{
 const raw=100*response(s.x.pipeType?22:11,v.peak??0,20,0,0).ring
 const d=Math.min(.64,raw*.2)
 return <div><svg viewBox="0 0 120 90" width="110" height="78" aria-hidden="true">
 <rect x="0" y="0" width="120" height="90" rx="6" fill="#eee5d6"/>
 <path stroke="#b35d21" d="M30 5v11l-4 -5m4 5l4 -5M60 5v11l-4 -5m4 5l4 -5M90 5v11l-4 -5m4 5l4 -5" fill="none" strokeWidth="2"/>
 <ellipse cx="60" cy="53" rx={28*(1+d)} ry={28*(1-d)} stroke="#294e6c" fill="#b8dfef" strokeWidth="5"/>
 <circle cx="60" cy="53" r="28" stroke="#ad511e" strokeWidth="1.7" strokeDasharray="3 3" fill="none"/>
 </svg><b>{f(raw)}%</b></div>
 }
 const rows=[
 [text('標本ピーク','Sample peak'),f(a.peak)+' '+unit,f(b.peak)+' '+unit],
 [text('発生工程','At peak'),event(a),event(b)],
 [text('最初の超過','First above'),first(a),first(b)],
 [text('超過時間の概算','Time above ≈'),f(a.over)+' min',f(b.over)+' min'],
 [i===3&&j===6?tr('Pipe ovality'):i===2&&j===6?tr('Road strain'):text('ピーク時余裕','Peak margin'),outcome(a,r),outcome(b,z)],
 ...resources.map((s,k)=>[tr(s),...[r,z].map(v=>f(v.derived[s][0])+' '+tr(v.derived[s][1]))]),
 [text('全計画の警告','Plan flags'),String(r.failures.length),String(z.failures.length)]]
 const caps=resources.filter((s,k)=>z.derived[s][0]>r.derived[s][0]*capMultipliers[k])
 const data={target:targets[i],metric:r.labels[j],rows,extra,caps,remaining:z.failures}
 return <div className="fieldDesk">
 <div className="fieldNow"><strong>{text('計画進捗','Planned progress')} {Math.floor(info.done*100)}% · {f(t)} min</strong>
 <span>{text('完了','Done')} {info.finished}/16 · {info.stop?tr('Strong wind stop'):info.next?'→ '+tr(info.next.name)+' '+info.next.start+' min':tr('Handover')}</span></div>
 {info.stop&&<p className="denied">{text('強風停止までを集計。工期と費用は未停止の計画値。','Trace ends at wind stop. Duration and costs use the uninterrupted plan.')}</p>}
 <div className="fieldGrid">
 <div><h3>{text('作業と出来高の目安','Work and modeled quantities')}</h3>
 {info.current.map(v=><button key={v.i} className="operation" onClick={()=>go(t,i,layer,true,j,v.i)}><b>{r.x.recipe?tr(v.name):actions[v.i][jp?0:1]} ↗</b><span>{tr(v.resource)} · {info.output(v.i)}</span><span>{text('残り','Left')} {Math.ceil(v.dur*(1-(progressOf(v))))} min</span></button>)}
 <div className="jobList">{p.order.map(k=>{
 const v=r.jobs[k],q=progressOf(v)
 return <button key={k} disabled={v.start>=a.end} onClick={()=>go(v.start,i,layer,true,j,k)} className={on.includes(k)?'now':''}><span>{q===1?'✓ ':on.includes(k)?'▶ ':''}{tr(v.name)}</span><small>{v.start}–{v.end}</small><b>{Math.floor(q*100)}%</b><i style={{width:q*100+'%'}}/></button>
 })}</div>
 <small>{text('工程を選ぶと作業点を追跡。進捗は作業分数加重の予定値。','Select a task to follow it. Progress weights planned working minutes.')}</small>
 </div>
 <div className="fieldBody">
 <div className="fieldSelect"><select aria-label={text('被害対象','Receptor')} value={i} onChange={e=>{const k=+e.target.value;select(k,channels[k].includes(j)?j:0)}}>{targets.map((s,k)=><option key={k} value={k}>{tr(s)}</option>)}</select>
 <select aria-label={text('被害指標','Response')} value={j} onChange={e=>select(i,+e.target.value)}>{channels[i].map(k=><option key={k} value={k}>{tr(r.labels[k])}</option>)}</select></div>
 <b>{j===0&&i!==3?text('振動伝達と応答','Vibration transmission'):modes[j][jp?0:1]}</b>
 <p>{text('時点値','At cursor')} {f(instant(r,i,t)[j])} / {f(a.cap)} {unit} · {tr(r.paths[j])}</p>
 <div className="fieldOpts">{mitigations.map((m,k)=><button key={k} aria-pressed={opts.includes(k)} onClick={()=>set(opts.includes(k)?opts.filter(n=>n!==k):[...opts.filter(n=>!(n===0&&k===2||n===2&&k===0)),k])}>{opts.includes(k)?'✓ ':'+ '}{m[jp?0:1]}</button>)}</div>
 <small>{changed.map(k=>tr(inputs[k][0])+' '+[r.x[k],z.x[k]].map(v=>inputs[k][6]?tr(inputs[k][6]![v]):f(v)+' '+inputs[k][1]).join(' → ')).join(' · ')||text('変更なし','Unchanged')}</small>
 <Curve {...{a,b,t,jp}} seek={n=>go(n,i,layer,false,j)}/>
 <div className="fieldOpts"><button disabled={a.first===null} onClick={()=>go(a.first!,i,layer,false,j)}>{text('初回超過で停止','Seek first crossing')}</button><button disabled={a.peak===null||!a.active.length} onClick={()=>go(a.at,i,layer,false,j)}>{text('ピークで停止','Inspect peak')} · {f(a.at)} min</button></div>
 {i===3&&j===6&&<div className="pipePair">{shape(a,r)}{shape(b,z)}<small>{text('管扁平率 · 破線は元形状、変形20倍（上限あり）','Pipe ovality · dashed original, deformation ×20, capped')}</small></div>}
 <div className="fieldTable"><div><span>{text('簡略試算','Model only')}</span><b>━ {text('現案','Current')}</b><b>┄ {text('対策案','Trial')}</b></div>{rows.map(([key,v,w],k)=><div key={key}><span>{key}</span><b>{v}</b><b className={k===3&&b.over>a.over?'red':''}>{w}</b></div>)}</div>
 <small>{text('勤務時間内の中点標本。標本間隔は最大','Worked-time midpoint sampling. Max step ')} {Math.max(a.maxStep,b.maxStep).toFixed(2)} min. {text('短い衝撃は見逃し得ます。超過は被害確定を意味しません。','Short impacts may be missed. Exceedance does not establish damage.')}{j===5&&text(' 全経路の最短距離を用いた包絡比較。',' Uses full-route minimum distance.')}</small>
 {caps.length>0&&<p className="denied">{text('資源枠超過','Resource cap exceeded')} · {caps.map(tr).join(' / ')}</p>}
 {extra.length>0&&<p className="denied">{text('新規警告','New flags')} · {extra.map(name).join(', ')}</p>}
 <details><summary>{text('対策後も残る警告','Residual flags')} · {z.failures.length}</summary>{z.failures.map((s,k)=><p key={k}>{name(s)}</p>)}</details>
 <button className="blue" disabled={!changed.length} onClick={()=>apply(z,i,layer,b.at,j,data)}>{text('試算をカスタム案に反映・記録','Copy trial to custom and log')}</button>
 </div></div></div>
 function progressOf(v:Result['jobs'][number]){return phase(r,v.i,t)}
}
