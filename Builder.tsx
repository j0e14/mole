import {Canvas} from './Execution.tsx'
import {methodPlan,methods,workEnd} from './method.ts'
import React,{useMemo,useState} from 'react'
import {type Design,type Plan,type Result,solve,worst,targets,inputs} from './engine.ts'
import {catalog,contexts,recipe,library} from './catalog.ts'
import {generate,preset,randomSite,packSite,unpackSite} from './generate.ts'

type RecordSet={x:Design,p:Plan}
type Props={r:Result,p:Plan,jp:boolean,tr:(s:string)=>string,view:(r:Result,t:number)=>React.ReactNode,load:(s:RecordSet,guide:boolean,resume:boolean)=>void,saved:Record<number,RecordSet>,save:(v:any,n:string)=>void}
export function Trio({view,jp}:{view:Props['view'],jp:boolean}){
 const runs=useMemo(()=>[1,5,6].map(i=>{const {x,p}=generate(preset(i));return solve(x,p)}),[])
 return <div className="trio">{runs.map(r=>{
 const t=recipe(r.x),w=worst(r)
 return <div key={t.name}><b>{jp?t.ja:t.name}</b>{view(r,r.total)}<small>{r.total} min · {r.failures.length} {jp?'件':'flags'}<br/>{targets[w.i]} · {r.labels[w.j]}</small></div>
 })}</div>
}
export function Builder({r,p,jp,tr,load,save,saved,view}:Props){
 const l=(ja:string,en:string)=>jp?ja:en
 const [d,set]=useState<Design>(()=>{const z=preset(r.x.recipe||1);return r.x.recipe?Object.fromEntries(Object.keys(z).map(k=>[k,r.x[k]])):z}),[error,E]=useState('')
 const {x,p:plan}=useMemo(()=>generate(d),[d])
 const z=useMemo(()=>solve(x,methodPlan(x)),[x])
 const focus=z.jobs.find(j=>j.key===methods[x.recipe-1].focus)
 const viewTime=Math.min(workEnd(z),focus.from+.46*focus.dur)
 const t=recipe(x),w=worst(z)
 const change=(k:string,v:number)=>{
 const patch={...d,[k]:v}
 if(k==='front')patch.siteW=Math.max(d.siteW,Math.ceil(v+8))
 if(k==='depth')patch.siteD=Math.max(d.siteD,Math.ceil(v+8))
 set(patch);E('')
 }
 const dropdown=(key:string,name:string,items:string[])=><label>{name}<select aria-label={name} value={d[key]} onChange={e=>change(key,+e.target.value)}>{items.map((s,i)=><option key={s} value={i}>{s}</option>)}</select></label>
 const range=(k:string,name:string,min:number,max:number,step=1)=><label key={k}>{name} <b>{d[k]} {inputs[k][1]}</b><input aria-label={name} type="range" min={min} max={max} step={step} value={d[k]} onChange={e=>change(k,+e.target.value)}/></label>
 const read=async(file:File)=>{try{if(file.size>2000000)throw Error('2 MB');load(unpackSite(JSON.parse(await file.text())),false,false)}catch(e){E(String(e))}}
 return <div className="buildLab">
 <div className="row"><b>{l('共通エンジン · 8工種','One engine · eight sites')}</b>
 <button onClick={()=>load({x:r.x,p},false,true)}>{l('現在案に戻る','Back to current')}</button>
 {!!r.x.recipe&&<button onClick={()=>save(packSite(r.x,p),'Strata-current')}>{l('現在案を保存','Save current')}</button>}
 <label>{l('復元','Restore')} <input type="file" accept=".json" onChange={e=>e.target.files?.[0]&&read(e.target.files[0])}/></label></div>
 {error&&<p className="red" role="alert">? {error}</p>}
 <div className="tiles">{catalog.map((v,i)=><button key={i} aria-pressed={d.recipe===i+1} onClick={()=>set(preset(i+1,d.variant))}>{jp?v.ja:v.name}<small>{v.focus.map(tr).join(' · ')} {saved[i+1]?'●':''}</small></button>)}</div>
 <p>{l('生成プレビュー。現場を開くと新しい配置と工程を作成。前の手編集は「前回の編集を復元」から。','Generated preview. Open site creates fresh geometry and jobs. Use Resume edits to restore a previous site.')}</p>
 <div className="builderGrid"><section>
 <div className="seedLine"><label>Seed <input type="number" value={d.variant} min="1" max="999999" onChange={e=>change('variant',Math.min(999999,Math.max(1,Math.floor(+e.target.value))))}/></label>
 <button onClick={()=>set(randomSite(d.variant))}>{l('再生成','Replay seed')}</button>
 <button onClick={()=>set(randomSite(1+Math.floor(Math.random()*999999)))}>{l('未知の現場','New seed')}</button></div>
 {dropdown('environment',l('周辺','Context'),jp?['住宅密集','幹線道路','学校・病院','河川沿い']:contexts)}
 {dropdown('shape',l('敷地','Lot'),jp?['矩形','台形','L字']:['Rectangle','Trapezoid','L-shaped'])}
 {dropdown('season',l('季節','Season'),jp?['春','夏','秋','冬']:['Spring','Summer','Autumn','Winter'])}
 {dropdown('night',l('時間帯','Shift'),jp?['昼','夜']:['Day','Night'])}
 {['building','demolition'].includes(t.form)&&range('floors',l('階数','Levels'),1,40)}
 {range('front',l('スパン・延長','Span / length'),4,90,.5)}
 {range('depth',l('幅','Width'),4,60,.5)}
 {range('dig',l('掘削深さ','Dig depth'),0,30,.1)}
 {range('siteW',l('敷地幅','Site width'),24,240)}
 {range('siteD',l('敷地奥行','Site depth'),22,240)}
 {range('wind',l('風速','Wind'),0,35,.5)}{range('rain',l('雨量','Rain'),0,30)}
 </section><section>
 <div className="methodPreview"><Canvas r={z} jp={jp} w={viewTime} plan={false} follow={false} reset={0}/></div>
 <h3>{jp?t.ja:t.name} · {Math.round(z.physical.land.area)} m²</h3>
 <p>{z.total} min · {z.jobs.filter(j=>j.lift).length} {l('揚重工程','hoist tasks')} · {x.qty} pcs · {z.failures.length} {l('件','flags')}</p>
 <p>▲ {tr(targets[w.i])} / {tr(z.labels[w.j])} {w.value.toFixed(2)} / {w.limit.toFixed(2)} {z.u[w.j]}</p>
 <p>{z.physical.hard.length>0&&'× '+z.physical.hard.join(' · ')+' / '}{z.stopAt!==null?'× '+tr('Strong wind stop')+' · '+z.stopAt+' min':l('仮定による比較 · 応答 ±20%','Illustrative · response ±20%')}</p>
 <div className="row"><button className="blue" onClick={()=>load({x,p:plan},false,false)}>{l('この現場を開く','Open site')}</button><button onClick={()=>load({x,p:plan},true,false)}>▶ 90s</button><button onClick={()=>save(packSite(x,plan),'Strata-'+d.variant)}>{l('生成案保存','Save draft')}</button></div>
 {saved[d.recipe]&&<button onClick={()=>load(saved[d.recipe],false,true)}>{l('前回の編集を復元','Resume edits')} · {saved[d.recipe].x.variant}</button>}
 {saved[0]&&<button onClick={()=>load(saved[0],false,true)}>{l('元の都市工事へ','Restore original site')}</button>}
 <p>{l('機材','Equipment')} · {[...new Set(z.jobs.map(j=>jp?j.e.ja:j.e.en))].join(' / ')}</p>
 <p>{l('荷材','Cargo')} · {tr(inputs.material[6]![x.material])} · {tr(inputs.structure[6]![x.structure])}</p>
 <p>{z.jobs.length} {l('工程','tasks')} · {z.jobs.filter(j=>!j.zone||j.zone===1).map(j=>jp?j.ja:j.en).join(' → ')}</p>
 <small>{l('施工計画の比較専用。実測未検証。','Planning screen only. No field validation.')}</small>
 </section></div>
 <b>{l('従来の16工程・比較用プレビューと90秒ガイド','16-stage reference preview and 90s guide')}</b><Trio {...{view,jp}}/>
 </div>
}
