import {projectData,projectPlan} from './project.ts'
import {sector} from './envelope.ts'
import type {Plan} from './engine.ts'
import {bounds,fleet,areaIssues,routes} from './site.ts'
import React,{useState} from 'react'
import {inputs,defaults,footprint,floorArea,positions} from './engine.ts'
import type {Design} from './engine.ts'
import {points,put,coords,local,geo,brief,trace,meshKey,kinds} from './terrain.ts'
import type {Kind,XY} from './terrain.ts'

import {unpackSite} from './generate.ts'
export function Studio({x,jp,apply,save,image,schedule}:{schedule:Plan,x:Design,jp:boolean,apply:(d:Design,source:string,img:string,plan:Plan)=>void,save:(v:any,n:string)=>void,image:string}){
 const [d,set]=useState({...x}),[url,U]=useState(''),[img,I]=useState(image),[span,W]=useState(d.mapSpan||100),[ratio,R]=useState(d.mapRatio||1),[mode,M]=useState('lot'),[raw,V]=useState(''),[msg,N]=useState(''),[history,H]=useState<{d:Design,plan:Plan}[]>([]),[plan,setPlan]=useState(schedule)
 const t=(a:string,b:string)=>jp?b:a
 const [sources,S]=useState<string[]>([])
 function change(delta:Design,why='',nextPlan=plan){
 const next={...d,...delta}
 for(let [k,v] of Object.entries(delta)){
 if(meshKey(k,v))continue
 const spec=Object.hasOwn(inputs,k)?inputs[k]:null
 if(!spec||!Number.isFinite(v)||v<spec[3]||v>spec[4]||spec[5]===1&&!Number.isInteger(v)){N(k+' '+t('outside range','範囲外')+' '+(spec?spec.slice(3,5).join('–'):''));return}
 }
 for(let i=0;i<next.meshCount;i++){
 if(!next['mesh'+i+'H']||!next['mesh'+i+'N']){N('Missing building');return}
 for(let j=0;j<next['mesh'+i+'N'];j++)for(let axis of ['X','Z'])if(!Number.isFinite(next['mesh'+i+'p'+j+axis])){N('Missing vertex');return}
 }
 H([...history.slice(-39),{d,plan}]);setPlan(nextPlan);set(next);N(why)
 if(why)S([...sources,why])
 }
 function parse(text:string){
 try{
 if(text.trim().startsWith('{')){
 const v=JSON.parse(text)
 if(v.type==='FeatureCollection'){change(geo(d,v),'GeoJSON');return}
 if(v.schema==='Strata/site/1'){const site=unpackSite(v);change(site.x,'Template JSON',site.p);return}
 if(v.design&&['material','wind','area','qty','floors','soil'].some(k=>!Number.isFinite(v.design[k])))throw Error('Unknown · incomplete project')
 change(v.design||v,'JSON',projectPlan(v,plan));if(v.design?.mapSpan>=30&&v.design.mapSpan<=800)W(v.design.mapSpan);if(v.design?.mapRatio>0&&v.design.mapRatio<=50)R(v.design.mapRatio)
 }else{
 const delta=brief(text),keys=Object.keys(delta)
 if(!keys.length)throw Error(t('No dimensions found','認識できる条件がありません'))
 change(delta,t('Read ','読取 ')+keys.map(k=>inputs[k][0]+' '+delta[k]).join(' / '))
 }
 }catch(e){N(String(e))}
 }
 async function file(file?:File,map=false){
 if(!file)return
 try{
 if(file.size>12000000)throw Error('12 MB max')
 if(!/\.(png|webp|jpe?g|svg)$/i.test(file.name)){parse(await file.text());return}
 const src=URL.createObjectURL(file)
 const im=new Image()
 try{im.src=src;await im.decode()}finally{URL.revokeObjectURL(src)}
 const c=document.createElement('canvas'),scale=Math.min(1,1500/Math.max(im.width,im.height))
 c.width=Math.max(1,Math.round(im.width*scale))+4;c.height=Math.max(1,Math.round(im.height*scale))+4
 const ctx=c.getContext('2d')!;ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,2,2,c.width-4,c.height-4)
 if(map){I(c.toDataURL('image/jpeg',.9));R(c.height/c.width);N(t('Set the map width below.','下で地図の実幅を設定してください。'));return}
 change(trace(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height),file.name+' · 8×8')
 }catch(e){N(String(e))}
 }
 const dots=positions(d.distance,d)
 const draw=(a:number,b:number)=>{
 if(kinds.includes(mode as Kind))change(put(d,mode as Kind,[...points(d,mode as Kind),[a,b]]))
 else change({mapped:1,[mode+'X']:a,[mode+'Z']:b})
 }
 const names=jp?['敷地境界','道路中心線','周辺棟','埋設管','木造住宅','RC棟','歩行者']:['Lot','Road','Buildings','Pipe','House','RC','People']
 const tools=[...kinds,'house','rc','person']
 const styles=['#e38b1c','#505976','#697a91','#0c92da','#ca5919','#555ad0','#0e8169']
 function num(key:string,name:string){const [,unit,,min,max,step,opts]=inputs[key]
 return <label key={key}>{name} {opts?<select value={d[key]} onChange={e=>change({[key]:+e.target.value})}>{opts.map((o,i)=><option key={i} value={i}>{jp?({Office:'事務所',Residential:'住宅',Workshop:'工場',Steel:'鋼材',Concrete:'コンクリート',Timber:'木材'} as Record<string,string>)[o]||o:o}</option>)}</select>:<><input type="number" key={d[key]} defaultValue={d[key]} min={min} max={max} step={step} onBlur={e=>{change({[key]:+e.target.value});if(+e.target.value<min||+e.target.value>max)e.target.value=String(d[key])}}/>{unit}</>}</label>}
 const preset=(i:number)=>change({...defaults(),meshCount:0,front:[14,16,20][i],depth:[10,12,14][i],floors:[6,3,1][i],storey:[3.5,3,5][i],usage:i,structure:[1,2,0][i],material:[1,2,0][i],...i===1?{mask0:15,mask1:15,mask2:15,mask3:15}:{}},t('Preset','プリセット')+' '+i)
 const land=bounds(d),team=fleet(d),roads=routes(d)
 const valid=footprint(d).length>0&&(!d.lotN||d.lotN>=3)&&d.streetN!==1&&d.pipeN!==1
 return <div className="studio">
 <div className="row">{(jp?['6階オフィス','L字住宅','平屋工場']:['Office tower','L-shaped homes','Workshop']).map((v,i)=><button key={i} onClick={()=>preset(i)}>{v}</button>)}<button onClick={()=>{change({...defaults(),meshCount:0,siteW:96,siteD:80,front:60,depth:46,floors:24,cranes:4,crews:4,spacing:52,sky:150,jib:19},'96 × 80 m');W(220);R(1);I('')}}>{t('Large site · 4 cranes','大型街区 · 4台')}</button><button disabled={!history.length} onClick={()=>{set(history.at(-1)!.d);setPlan(history.at(-1)!.plan);H(history.slice(0,-1))}}>{t('Undo','元に戻す')}</button></div>
 <div className="studioGrid"><div>
 <h3>{t('Plan and brief','図面と企画書')}</h3>
 <p>{t('Upload a cropped closed footprint or a text brief. Check all inferred cells and dimensions. Other values retain the current design.','外形を切り抜いた閉じた図面、または企画書のテキストを読み込みます。認識区画と寸法を確認してください。不明な条件は現在値を維持します。')}</p>
 <input aria-label="Plan" type="file" accept=".svg,.png,.jpg,.jpeg,.webp,.txt,.md,.json,.geojson" onChange={e=>file(e.target.files?.[0])}/>
 <textarea placeholder="RC office 14m × 10m, 6 floors / 木造住宅 間口12m 奥行8m 地上3階" value={raw} onChange={e=>V(e.target.value)}/>
 <button onClick={()=>parse(raw)}>{t('Read brief or JSON','企画文・JSONを反映')}</button>
 <b>{t('Site & surroundings','敷地・周辺環境')} · {land.area.toFixed(1)} m² · {team.conflicts} {t('overlapping pairs','組の旋回重複')}</b>
 <div className="dims">{['siteW','siteD','spacing','density','sky','cranes','crews','jib'].map((k,i)=>(i<2&&land.custom||i>=2&&i<=4&&d.mapped)?null:num(k,jp?['敷地幅','敷地奥行','街区間隔','建物密度','周辺高さ','クレーン','作業班','補助機半径'][i]:inputs[k][0]))}</div>
 <small>{t('16–240 m per side · 1–6 cranes · Traced boundaries override size.','各辺16〜240 m・1〜6台・取込境界を優先します。')}{areaIssues(d).length>0?t(' Review footprint and crane positions.',' 敷地と建物・重機の位置を要確認。'):''}</small>
 {d.mapped>0&&<button onClick={()=>change({mapped:0,meshCount:0,lotN:0,contextN:0,streetN:0,pipeN:0})}>{t('Use generated district','自動生成の街区に戻す')}</button>}
 <h4>{t('Building','建設する建物')}</h4>
 <div className="dims">{['front','depth','floors','storey','usage','structure'].map((k,i)=>num(k,jp?['間口','奥行','階数','階高','用途','構造'][i]:inputs[k][0]))}</div>
 <div className="mask">{Array.from({length:64},(_,i)=>{let k='mask'+Math.floor(i/8),v=1<<(i%8);return <button key={i} aria-label={'Cell '+i} aria-pressed={!!(d[k]&v)} onClick={()=>change({[k]:d[k]^v})}/>})}</div>
 <small>{t('Toggle footprint cells · gross area','区画をクリックして修正・延床面積')} {(floorArea(d)*d.floors).toFixed(1)} m²</small>
 </div><div>
 <h3>{t('Map and site geometry','地図・敷地の設定')}</h3>
 <p>{t('Use a north-up map centered on the build. Trace boundaries and roads in order. URLs provide coordinates only. Set the center before adding pins or importing GeoJSON.','建設中心を中央にした北が上の地図を指定。境界や道路は順番にクリック。URLは座標のみを使用。地点追加・GeoJSON読込の前に中心を設定。')}</p>
 <input aria-label="Map image" type="file" accept=".jpg,.jpeg,.png,.webp" onChange={e=>file(e.target.files?.[0],true)}/>
 <input className="url" placeholder="Google Maps @lat,lng / lat,lng" value={url} onChange={e=>U(e.target.value)}/>
 <div className="row"><button onClick={()=>{try{let [lat,lon]=coords(url);change({lat,lon},lat+', '+lon)}catch(e){N(String(e))}}}>{t('Set center','中心を指定')}</button><button onClick={()=>{try{draw(...local(d,...coords(url)))}catch(e){N(String(e))}}}>{t('Add pin','座標を追加')}</button></div>
 <small>{d.lat}, {d.lon} · {t('Map width','地図の実幅')} <input type="number" defaultValue={span} onBlur={e=>W(Math.min(800,Math.max(30,+e.target.value)))}/> m</small>
 <div className="row">{tools.map((k,i)=><button key={k} className={mode===k?'active':''} onClick={()=>M(k)}>{names[i]}</button>)}</div>
 <svg viewBox={[-span/2,-span*ratio/2,span,span*ratio].join(' ')} style={{aspectRatio:'1 / '+ratio}} onClick={e=>{let box=e.currentTarget.getBoundingClientRect();try{draw(+((e.clientX-box.left-box.width/2)*span/box.width).toFixed(2),+((e.clientY-box.top-box.height/2)*span*ratio/box.height).toFixed(2))}catch(err){N(String(err))}}}>
 {img&&<image href={img} x={-span/2} y={-span*ratio/2} width={span} height={span*ratio}/>}
 {!img&&!d.lotN&&<rect x={-land.X} y={-land.Z} width={land.w} height={land.d} fill="#e0bd702f" stroke="#be8633" strokeWidth=".25"/>}
 {!img&&!d.streetN&&roads.xs.map((a,i)=><path key={i} d={'M'+a+' -500 v1000 M-500 '+roads.zs[i]+' h1000'} stroke="#9aabbb" strokeWidth={d.roadWidth}/>)}
 {team.towers.map(c=>!c.id&&d.slew?<g key={0}>{[false,true].map(back=><polygon key={+back} points={sector(c.a,team.moved[0].a,c.b,back).map(pt=>pt.join(",")).join(" ")} fill="#ffaa0033" stroke="#b26e0d" strokeWidth=".25"/>)}</g>:<circle key={c.id} cx={c.a} cy={c.b} r={c.radius} fill="#ffaa0033" stroke="#b26e0d" strokeDasharray="1 1" strokeWidth=".25"/>)}
 {kinds.map((k,i)=><g key={k}>{i!==2&&<polyline fill={i===0?'#ec9d2044':'none'} stroke={styles[i]} strokeWidth={i===1?d.roadWidth:span*.006} points={points(d,k).map(a=>a.join(',')).join(' ')}/>}
 {points(d,k).map(([x,y],j)=><circle key={j} cx={x} cy={y} r={i===2?3:span*.012} fill={styles[i]}/>)}</g>)}
  {Array.from({length:d.meshCount||0},(_,i)=><polygon key={i} fill="#667e8b" stroke="#fff" strokeWidth=".2" points={Array.from({length:d['mesh'+i+'N']},(_,j)=>[d['mesh'+i+'p'+j+'X'],d['mesh'+i+'p'+j+'Z']].join(',')).join(' ')}/>)} 
 {footprint(d).map(([u,v])=><rect key={8*v+u} x={(u-4)*d.front/8} y={(v-4)*d.depth/8} width={d.front/8} height={d.depth/8} fill="#0d62edd1"/>)}
 {[0,1,4].map((id,j)=><g key={id}><circle cx={dots[id][0]} cy={dots[id][1]} r={span*.024} fill={styles[j+4]}/><text x={dots[id][0]} y={dots[id][1]-span*.03} fontSize={span*.04} textAnchor="middle" stroke="white" strokeWidth={span*.009} paintOrder="stroke">{names[j+4]}</text></g>)}
 </svg>
 <div className="row">{num('roadWidth',t('Road width','道幅'))}<button disabled={!kinds.includes(mode as Kind)} onClick={()=>change(put(d,mode as Kind,[]))}>{t('Clear layer','選択層を消去')}</button></div>
 </div></div>
 <div className="studioFoot"><span role="status">{valid?msg:t('Check boundaries and paths','輪郭と頂点数を確認')}</span><button onClick={()=>save(projectData({...d,mapSpan:span,mapRatio:ratio},plan),'Strata-site')}>JSON ↓</button><button className="blue" disabled={!valid} onClick={()=>apply({...d,mapSpan:span,mapRatio:ratio},sources.join(' · '),img,plan)}>{t('Build and play','設計を反映して再生')}</button></div>
 </div>
}
