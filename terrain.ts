export type XY=[number,number]
type D=Record<string,number>
export const kinds=['lot','street','context','pipe'] as const
export type Kind=typeof kinds[number]
export function points(x:D,k:Kind):XY[]{
 return Array.from({length:x[k+'N']||0},(_,i)=>[x[k+i+'X'],x[k+i+'Z']])
}
export function put(x:D,k:Kind,list:XY[]):D{
 if(list.length>40||list.some(a=>a.length!==2||a.some(v=>!Number.isFinite(v)||Math.abs(v)>500)))throw Error('≤ 40 vertices, ±500 m')
 const out={...x,mapped:1} as D
 out[k+'N']=list.length
 list.forEach(([a,b],i)=>{out[k+i+'X']=a;out[k+i+'Z']=b})
 return out
}
export function pathPoint(p:XY[],t:number):XY{
 if(p.length<2)return p[0]||[0,0]
 const lengths=p.slice(1).map(([a,b],i)=>Math.hypot(a-p[i][0],b-p[i][1]))
 let dist=t*lengths.reduce((a,b)=>a+b,0)
 for(let i=0;i<lengths.length;i++){
 if(dist<=lengths[i]){let f=dist/(lengths[i]||1);return [p[i][0]*(1-f)+p[i+1][0]*f,p[i][1]*(1-f)+p[i+1][1]*f]}
 dist-=lengths[i]
 }
 return p[p.length-1]
}
export function nearest(p:XY[],x=0,z=0):XY{
 let best=p[0]||[0,0]
 for(let i=1;i<p.length;i++){
 const [a,b]=p[i-1],u=p[i][0]-a,v=p[i][1]-b,f=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v||1)))
 if(Math.hypot(a+u*f-x,b+v*f-z)<Math.hypot(best[0]-x,best[1]-z))best=[a+u*f,b+v*f]
 }
 return best
}
export function coords(s:string):XY{
 let raw=decodeURIComponent(s)
 const match=raw.match(/!3d(-?[\d.]+)!4d(-?[\d.]+)/)||raw.match(/(?:@|[?&](?:q|query|ll|center)=|^)(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/)
 if(!match||!Number.isFinite(+match[1]+ +match[2])||Math.abs(+match[1])>85||Math.abs(+match[2])>180)throw Error('lat,lng / @lat,lng')
 return [+match[1],+match[2]]
}
export function local(x:D,lat:number,lon:number):XY{return [(lon-x.lon)*111320*Math.cos(x.lat*Math.PI/180),(x.lat-lat)*111320]}
export function geo(x:D,data:any){
 let d={...x,meshCount:0} as D
 // When no map pin was specified, use the lot bounding box as a local origin.
 if(x.recipe&&!x.lat&&!x.lon){
  const lot=data.features.find((f:any)=>f.geometry?.type==='Polygon'&&f.properties?.role==='lot')
  if(!lot)throw Error('Set map centre or supply role=lot')
  const coords=lot.geometry.coordinates[0] as XY[]
  if(!coords.length||coords.length>41)throw Error('Lot vertices')
  const mid=(i:number)=>{const v=coords.map(s=>s[i]);return (Math.min(...v)+Math.max(...v))/2}
  d.lon=mid(0);d.lat=mid(1)
 }
 const buildings:XY[]=[],seen=new Set<string>()
 for(const item of data.features){
 const g=item.geometry,k=item.properties?.role
 if(!g)continue
 const xy=([lon,lat]:XY)=>local(d,lat,lon)
 if(g.type==='Polygon'){
 let coords=g.coordinates[0].slice(0,-1).map(xy)
 if(k==='building'||item.properties?.building){
 const id=d.meshCount
 if(id>=64||coords.length>80||coords.length<3)throw Error('64 buildings / 80 corners max')
 const height=Number(item.properties.height??Number(item.properties['building:levels']||3)*3)
 if(!(height>0&&height<=300))throw Error('Height 0–300 m')
 d['mesh'+id+'H']=height;d['mesh'+id+'N']=coords.length
 coords.forEach(([a,b]:XY,i:number)=>{
 if(!Number.isFinite(a+b)||Math.max(Math.abs(a),Math.abs(b))>500)throw Error('Check center ±500 m')
 d['mesh'+id+'p'+i+'X']=a;d['mesh'+id+'p'+i+'Z']=b
 })
 d.meshCount++
 }
 else {if(seen.has('lot'))throw Error('Mark surrounding polygons with role building');seen.add('lot');d=put(d,'lot',coords)}
 }
 if(g.type==='LineString'){
 const key=k==='pipe'?'pipe':'street'
 if(seen.has(key)||g.coordinates.length<2)throw Error('One road and one pipe polyline per file')
 seen.add(key);d=put(d,key,g.coordinates.map(xy))
 }
 if(g.type==='Point'){
 let [a,b]=xy(g.coordinates)
 if(['house','rc','person'].includes(k)){d[k+'X']=a;d[k+'Z']=b}else buildings.push([a,b])
 }
 }
 if(buildings.length)d=put(d,'context',buildings)
 return {...d,mapped:1}
}
export function brief(text:string){
 const out:D={}
 const s=text.normalize('NFKC').replace(/(敷地幅|敷地奥行き?|道路幅|クレーン|site width|site depth|road width|cranes)\s*[:=]?\s*([\d.]+)/gi,(_,k,v)=>{
 out[/敷地幅|site width/i.test(k)?'siteW':/奥行|depth/i.test(k)?'siteD':/道路|road/i.test(k)?'roadWidth':'cranes']=+v
 return ' '
 })
 for(let [k,pattern] of Object.entries({front:/(?:間口|幅|frontage|width)\s*[:=]?\s*([\d.]+)/i,depth:/(?:奥行き?|depth)\s*[:=]?\s*([\d.]+)/i,storey:/(?:階高|storey height)\s*[:=]?\s*([\d.]+)/i,floors:/(?:地上\s*)?(\d+)\s*(?:階(?!高)|floors?|storeys?)/i,qty:/(?:個数|数量|quantity)\s*[:=]?\s*(\d+)/i})){
 let m=s.match(pattern);if(m)out[k]=+m[1]
 }
 let dims=s.match(/([\d.]+)\s*m?\s*[x×*]\s*([\d.]+)\s*m/i)
 if(dims){out.front=+dims[1];out.depth=+dims[2]}
 if(/住宅|マンション|residential/i.test(s))out.usage=1
 else if(/工場|倉庫|workshop/i.test(s))out.usage=2
 else if(/オフィス|事務所|office/i.test(s))out.usage=0
 if(/RC|鉄筋|concrete/i.test(s))out.structure=1
 else if(/鉄骨|steel/i.test(s))out.structure=0
 else if(/木造|timber/i.test(s))out.structure=2
 if(out.structure!=null)out.material=out.structure
 return out
}
export function trace(data:Uint8ClampedArray,w:number,h:number){
 const ink=(i:number)=>data[i*4+3]>100&&data[i*4]+data[i*4+1]+data[i*4+2]<540
 let l=w,r=0,t=h,b=0
 for(let i=0;i<w*h;i++)if(ink(i)){l=Math.min(l,i%w);r=Math.max(r,i%w);t=Math.min(t,Math.floor(i/w));b=Math.max(b,Math.floor(i/w))}
 if(r<=l||b<=t)throw Error('No outline')
 const seen=new Uint8Array(w*h),todo=[0]
 while(todo.length){const i=todo.pop()!;if(i<0||i>=w*h||ink(i)||seen[i])continue
 seen[i]=1;todo.push(i-w,i+w);if(i%w)todo.push(i-1);if(i%w<w-1)todo.push(i+1)}
 const out:D={}
 for(let v=0;v<8;v++){let bits=0
 for(let u=0;u<8;u++)if(!seen[Math.round(t+(b-t)*(v+.5)/8)*w+Math.round(l+(r-l)*(u+.5)/8)])bits|=1<<u
 out['mask'+v]=bits}
 if(!Object.values(out).some(Boolean))throw Error('Open outline')
 return out
}

export function meshKey(key:string,v:number){
 return Number.isFinite(v)&&(key==='meshCount'?Number.isInteger(v)&&v>=0&&v<=64:/^mesh\d{1,2}N$/.test(key)?Number.isInteger(v)&&v>=3&&v<=80:/^mesh\d{1,2}H$/.test(key)?v>0&&v<=300:/^mesh\d{1,2}p\d{1,2}[XZ]$/.test(key)&&Math.abs(v)<=500)
}
