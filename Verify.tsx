import {Trio} from './Builder.tsx'
import React,{useState,useMemo,useEffect} from 'react'
import {worst,targets,sound,inputs,preview,type Result,type Plan} from './engine.ts'
import {assuranceFields,chart} from './assurance.ts'
import {cards,rank,trace,tornado,story,domain} from './trust.ts'
const fmt=(v:number)=>Number(v.toFixed(2))
type Props={r:Result,p:Plan,jp:boolean,tr:(k:string)=>string}
function Rows({items,jp}:{items:any[],jp:boolean}){
 return <div className="scroll"><table><thead><tr>{(jp?['判定','入力','式','計算値','閾値','超過量']:['Rule','Input','Expression','Result','Limit','Excess']).map(k=><th key={k}>{k}</th>)}</tr></thead><tbody>{items.map((a,i)=><tr key={i}><td>{a.delta>1e-7?'▲':'○'} {a.id}</td><td>{a.input}</td><td>{a.formula}</td><td>{fmt(a.value)} {a.unit}</td><td>{fmt(a.limit)} {a.unit}</td><td className={a.delta>1e-7?'red':''}>{a.delta>1e-7?'+'+Number(a.delta.toPrecision(3))+' '+a.unit:'—'}</td></tr>)}</tbody></table></div>
}
export function Trace({r,p,text,jp}:Props&{text:string}){
 const v=useMemo(()=>trace(r,p,text),[r,text,JSON.stringify(p)])
 return <div className="audit"><b>{jp?'検証経路 · 残存する超過を含む':'Decision trace · including residual flags'}</b>{v.issue||<Rows items={v.list} jp={jp}/>}</div>
}
export function Verify({r,p,jp,tr,input,go,calibrate}:Props&{input:(k:string)=>React.ReactNode,go:(i:number)=>void,calibrate:()=>void}){
 const [tab,set]=useState(0),q=r.physical,flags=rank(r),{i,j,value,limit}=worst(r),guard=domain(r.x)
 const chartData=useMemo(()=>tab===2?tornado(r,p):[],[tab,r])
 const scale=Math.max(.00001,...chartData.map(d=>d.spread))
 const s=useMemo(()=>tab===3?story(r,p):null,[tab,r])
 const state=guard.issues.length?(jp?'？ 不明':'? Unknown'):q.hard.length||r.stopAt!==null?(jp?'✕ 却下':'× Rejected'):jp?'△ 条件付き':'△ Conditional'
 const flag=(z:typeof flags[number])=><p key={z.id}><b>▲ {z.score}　{tr(z.id)}</b>　{z.severity} × {z.exposure} × {z.irreversible}</p>
 return <div className="audit">
 <div className="row">{(jp?['判定','入力条件','感度','検証器の効果','モデルカード','実測CSV']:['Decision','Conditions','Sensitivity','Without verifier','Model cards','Field CSV']).map((k,i)=><button key={i} className={i===tab?'active':''} onClick={()=>i===5?calibrate():set(i)}>{k}</button>)}</div>
 <p className="verdict"><b>{state}</b>　{guard.issues.join(' · ')||q.hard.join(' · ')|| (jp?'既定値・推定係数あり。無条件採用不可':'Illustrative defaults and estimated coefficients block unconditional acceptance')} · {jp?'応答試算':'Response band'} ±{Math.round(guard.band*100)}% {guard.edge.join(', ')}</p>
 {tab===1?<><div className="checksGrid">{[...Object.keys(assuranceFields),...(r.x.recipe?['surveyed','intercept']:[])].map(input)}</div></>:guard.issues.length?<p>{jp?'入力条件を確認してください。':'Resolve missing or unsupported inputs first.'}</p>:<>
 {tab===0&&<>
 <div className="row"><button onClick={()=>go(6)}>{jp?'離隔・動線を3Dで見る':'Inspect pit & walkway in 3D'} ↗</button><button onClick={()=>go(4)}>{jp?'玉掛けを見る':'Inspect sling'} ↗</button></div>
 <h3>{jp?'優先確認':'Priorities'} · {flags.length}</h3>
 <small>{jp?'深刻度 × 想定人数 × 不可逆性。比較用の仮定':'Severity × assumed people × irreversibility · illustrative'}</small>
 {flags.slice(0,3).map(flag)}{flags.length>3&&<details><summary>+ {flags.length-3}</summary>{flags.slice(3).map(flag)}</details>}
 <h3>{jp?'騒音ピーク · 計算値 / 仮定上限':'Peak noise · model / assumed limit'}</h3>
 <p>{jp?'発生源 1m':'Source at 1 m'} {fmt(sound(101,1,r.peak))} dB　{[5,0,1].map(i=><span key={i}>{tr(targets[i])} {fmt(r.rows[i][1])} / {fmt(r.limits[i][1])} dB　</span>)}</p>
 <p>{jp?'受音点の感受性を反映。80%超で時間帯を見直し、100%超は作業変更または事前連絡を検討。時刻は仮定。':'Quiet windows are assumptions. Review above 80%. Reschedule or notify above 100%.'}</p>
 <p>{jp?'掘削沈下上限':'Pit peak'} {fmt(q.pit.peak)} mm · {jp?'地耐力倍率':'Wet bearing'} ×{fmt(q.wetBearing)} · {jp?'埋設位置誤差':'Pipe uncertainty'} ±{r.x.trialPit?.1:.6} m</p>
 <p>{jp?'計画段階の仮定。WBGTは補正後の入力。張り出し不足では定格表を適用しない。':'Screening assumptions. Enter adjusted WBGT. No chart credit for partial extension.'}</p>
 <Rows items={q.audit.filter((a:any)=>r.x.outrigger===100||!a.id.includes('load chart'))} jp={jp}/>
 <p>{jp?'仮定の定格表 · 全張り出し・線形補間':'Illustrative capacity chart · full extension, linear interpolation'}</p>
 {r.x.outrigger===100&&<p>{chart.map(([a,b])=>a+' m → '+b+' kg').join(' · ')}</p>}
 <small>{jp?'WBGTを除き独自の試算条件。法令判定には使用不可。':'Project assumptions except WBGT references. No legal or field clearance.'} <a href="https://www.mhlw.go.jp/content/11303000/001412263.pdf#page=9" target="_blank" rel="noreferrer">厚労省 WBGT Table 1-1 · 2026-12-24</a></small>
 </>}
 {tab===2&&<><h3>{tr(targets[i])} / {tr(r.labels[j])} · {fmt(value)} / {fmt(limit)} {r.u[j]}</h3>
 <p>{jp?'入力を1つずつ ±20%。仮囲いなしでは高さ変更の効果ゼロ。個数は丸め。':'One input at a time ±20%. Height has no effect without a wall. Counts rounded.'}</p>
 {chartData.map(z=><div className="tornado" key={z.key}><b>{tr(inputs[z.key][0])} {z.flip&&(jp?'◆ 判定反転':'◆ Reversal')}</b>{z.vals.map((v,k)=><div key={k}><span>{k?'＋':'−'}20%</span><div>{v!==null&&<i style={{left:50+Math.min(0,v-value)*50/scale+'%',width:Math.abs(v-value)*50/scale+'%',background:k?'#bd600c':'#1869d1'}}/>}</div><span>{v===null?'?':(v>limit?'▲ ':'○ ')+fmt(v)}</span></div>)}</div>)}</>}
 {s&&<><h3>{jp?'同じサンプル案を無検証で実行した場合':'Counterfactual · unchecked sample'}</h3>
 <p>{s.refused}</p><div className="scroll"><table><thead><tr><th></th>{['Baseline','Unchecked','Revision'].map(k=><th key={k}>{tr(k)}</th>)}</tr></thead><tbody>{['Contact pressure','Duration','Emissions estimate','Flags'].map(k=><tr key={k}><td>{tr(k)}</td>{[r,s.bad.result,s.revision?.result].map((v,i)=><td key={i}>{v?k==='Flags'?v.failures.length:fmt(v.derived[k][0])+' '+v.derived[k][1]:'—'}</td>)}</tr>)}</tbody></table></div>
 <Rows items={s.bad.list} jp={jp}/>{s.blocked}</>}
 {tab===4&&<><p>{cards.filter(c=>c.ok).length} / {cards.length} · M L T Θ · {jp?'登録式の次元検査。実測精度は未検証':'Registered dimension contracts only. Field accuracy unverified.'}</p>{cards.map(c=><details key={c.id}><summary>◇ {tr(c.id)}</summary><p>{c.description}</p><p>{c.left} → {c.right} · {c.source} · {c.scope}</p></details>)}<details><summary>Input domains</summary>{Object.values(inputs).filter(c=>c[1]!=='bits').map(([k,u,,l,h])=><p key={k}>{tr(k)} {l}–{h} {u}</p>)}</details></>}
 </>}
 </div>
}
export function Tour({r,p,jp,view,exit,record}:Props&{view:(z:Result,t:number,i:number,l:number,guide?:number)=>React.ReactNode,exit:(n:number,proposal?:string)=>void,record:(o:any)=>void}){
 const [t,T]=useState(0),[play,P]=useState(true)
 const s=useMemo(()=>story(r,p),[r])
 useEffect(()=>{if(!play)return
 const start=performance.now()-1000*t,handle=setInterval(()=>{const sec=(performance.now()-start)/1000;T(Math.min(90,sec));if(sec>=90)P(false)},90)
 return ()=>clearInterval(handle)},[play])
 const a=worst(r),fixed=s.revision?.result,bad=s.bad.result
 useEffect(()=>{record({event:'Offline guide · sample preview only',rejected:s.first,reason:s.refused,revision:s.fixed,flags:fixed?.failures,blocked:s.blocked,x:r.x,p})},[])
 if(!fixed||!bad||!s.refused)return <p className="denied">{jp?'条件を解消して再実行してください':'Resolve before replay'} · {s.blocked||'Check inputs'}</p>
 const step=Math.min(7,Math.floor(t/11.25)),frac=t/11.25-step
 const z=step>=3?fixed:step===2?bad:r
 const cursor=step===7?z.total*Math.min(1,.7+.5*frac):step>=4?z.total*(step-4+frac)/3:preview(z)+frac*5
 const lines=[
 [targets[a.i]+' has the highest relative exposure · '+r.labels[a.j],fmt(a.value)+' '+r.u[a.j]],
 ['The first sample proposal promises lower pressure.',fmt(s.first.prediction.value)+' kPa'],
 ['Rejected. Less support area raises actual pressure.',fmt(bad.physical.pressure)+' kPa'],
 ['A wider support spreads the same load. Review remains conditional.',fmt(fixed.physical.pressure)+' kPa'],
 ['Check the revised handover time.',fixed.total+' min'],
 ['The proposed controls also carry an emissions cost.',fmt(fixed.derived['Emissions estimate'][0])+' kg CO₂e'],
 ['Open issues still require a human decision.',fixed.failures.length+' flags'],
 ['Inspect the final state before choosing a plan.',Math.round(cursor/z.total*100)+'%']]
 return <div className="tour"><div className="row"><b>STRATA　/　OFFLINE SAMPLE</b><button onClick={()=>P(!play)}>{play?'Ⅱ Pause':'▶ Play'}</button><button onClick={()=>exit(cursor,step>=3?JSON.stringify(s.fixed):undefined)}>{jp?'手動操作へ':'Take control'}</button></div>
 {step===6?<Trio jp={false} view={(o,n)=>view(o,n,0,5)}/>:view(z,cursor,step===0?a.i:3,step===7?5:step===0?[0,1,2,3,3,4,3][a.j]:3,t)}
 <div className="caption"><span>{lines[step][0]}</span><strong>{lines[step][1]}</strong></div>
 <input type="range" aria-label="Guide time" min="0" max="90" step=".1" value={t} onChange={e=>T(+e.target.value)}/></div>
}
