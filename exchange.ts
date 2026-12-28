import {zipSync,unzipSync,strToU8,strFromU8,deflateSync,inflateSync} from 'fflate'
import {site,check,defaults} from './engine.ts'
import type {Plan,Design} from './engine.ts'
import {put} from './terrain.ts'
import type {XY} from './terrain.ts'
import {restore} from './operations.ts'
import type {Pack,Survey,Settings} from './operations.ts'
const names=['搬入','荷下ろし','積み上げ','杭打ち','クレーン搬送','撤去','掘削','基礎','床版','躯体','屋根','外装','設備','内装','外構','引渡し']
const xml=(v:string)=>v.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&')
const text=(x:string)=>xml(x.replace(/<[^>]+>/g,''))
export function sheet(buf:Uint8Array){
 let bytes=0
 const parts=unzipSync(buf,{filter:file=>{
  if(!/^xl\/(sharedStrings|worksheets\/sheet1)\.xml$/.test(file.name))return false
  bytes+=file.originalSize
  if(bytes>8000000)throw Error('Sheet > 8 MB')
  return true
 }})
 const read=(s:string)=>strFromU8(parts['xl/'+s+'.xml']||new Uint8Array())
 const shared=[...read('sharedStrings').matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map(m=>text(m[1]))
 const rows:string[][]=[]
 for(const match of read('worksheets/sheet1').matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)){
  const row:string[]=[]
  for(const [,atts,val] of match[1].matchAll(/<c\b([^>]*?)(?<!\/)>([\s\S]*?)<\/c>/g)){
   const col=atts.match(/\br="([A-Z]+)\d+"/)?.[1]
   const n=col?[...col].reduce((v,ch)=>v*26+ch.charCodeAt(0)-64,0)-1:row.length
   if(n>255)continue
   if(/<f\b/.test(val))throw Error('Paste values only / 数式を値に変換')
   row[n]=/\bt="s"/.test(atts)?shared[Number(text(val))]:text(val)
  }
  if(row.length)rows.push(row)
 }
 return rows
}
export function table(p:Plan){
 return [['id','工程名','task','start_min','duration_min'],...p.order.map(i=>[String(i+1),names[i],site[i],String(p.start[i]),String(p.duration[i])])]
}
export function workbook(p:Plan){
 const ns='http://schemas.openxmlformats.org/',main=ns+'spreadsheetml/2006/main'
 const link=(type:string,target:string)=>strToU8('<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="rId1" Type="'+ns+'officeDocument/2006/relationships/'+type+'" Target="'+target+'"/></Relationships>')
 const rows=table(p).map((row,i)=>'<row r="'+(i+1)+'">'+row.map((v,j)=>'<c r="'+String.fromCharCode(65+j)+(i+1)+'" '+(i&&![1,2].includes(j)?'><v>'+v+'</v>':'t="inlineStr"><is><t>'+v+'</t></is>')+'</c>').join('')+'</row>').join('')
 return zipSync({'[Content_Types].xml':strToU8('<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'),
 '_rels/.rels':link('officeDocument','xl/workbook.xml'),'xl/_rels/workbook.xml.rels':link('worksheet','worksheets/sheet1.xml'),
 'xl/workbook.xml':strToU8('<workbook xmlns="'+main+'" xmlns:r="'+ns+'officeDocument/2006/relationships"><sheets><sheet name="Strata" sheetId="1" r:id="rId1"/></sheets></workbook>'),
 'xl/worksheets/sheet1.xml':strToU8('<worksheet xmlns="'+main+'"><sheetData>'+rows+'</sheetData></worksheet>')})
}
export function parseRows(rows:string[][],p:Plan){
 const norm=(v:string)=>v?.toLowerCase().replace(/[ \s()（）_\-]/g,'')||''
 const header=rows.findIndex(r=>r.some(v=>['工程名','工程','task','作業名','id'].includes(norm(v))))
 if(header<0)throw Error('Missing headers / 見出し不足')
 const index=(...list:string[])=>rows[header].findIndex(k=>list.includes(norm(k)))
 const id=index('id'),task=index('工程','工程名','task','作業名'),start=index('startmin','開始分','開始','start'),dur=index('durationmin','所要時間分','所要分','所要時間','duration','工期分')
 if(start<0||dur<0)throw Error('start_min / duration_min')
 const out=structuredClone(p),changed:number[]=[]
 for(const row of rows.slice(header+1)){
  if(!row.some(v=>v?.trim()))continue
  const n=norm(row[task])
  const k=row[id]?Number(row[id])-1:site.findIndex((v,i)=>norm(v)===n||norm(names[i])===n)
  if(!Number.isInteger(k)||!site[k]||changed.includes(k)||!row[start]?.trim()||!row[dur]?.trim()||n&&![norm(names[k]),norm(site[k])].includes(n))throw Error('Check task ID / 工程名・重複・空欄 '+(row[task]||row[id]||'?'))
  changed.push(k);out.start[k]=Number(row[start]);out.duration[k]=Number(row[dur])
 }
 if(!changed.length)throw Error('Empty sheet')
 if(changed.length===16)out.order=changed
 check(out,false)
 return out
}
function xyz(c:Settings,a:number,b:number):XY{return [(a-c.ox)*c.scale,(c.oz-b)*c.scale]}
function building(x:Design,p:XY[],h:number){
 if(p.length>2&&p[0][0]===p.at(-1)![0]&&p[0][1]===p.at(-1)![1])p=p.slice(0,-1)
 const id=x.meshCount||0,k='mesh'+id
 if(id>=64||p.length<3||p.length>80||!Number.isFinite(h)||h<=0||h>300||p.some(v=>v.some(a=>!Number.isFinite(a)||Math.abs(a)>500)))throw Error('Check units and origin / ±500m, 64 solids, 80 vertices')
 x[k+'H']=h;x[k+'N']=p.length
 p.forEach(([u,v],j)=>{x[k+'p'+j+'X']=u;x[k+'p'+j+'Z']=v})
 x.meshCount=id+1
}
export function dxf(src:string,c:Settings,base:Design){
 const lines=src.replace(/\r/g,'').split('\n').map(v=>v.trim())
 let x={...base},count=0,ignored=0
 const seen=new Set<string>()
 for(let i=0;i<lines.length-1;){
  if(lines[i]!=='0'){i+=2;continue}
  const type=lines[i+1];i+=2
  let layer='',h=9,pts:XY[]=[],px=0
  while(i<lines.length-1&&lines[i]!=='0'){
   const k=lines[i],v=lines[i+1];i+=2
   if(k==='8')layer=v.toUpperCase()
   if(k==='39'&&Number(v)>0)h=Number(v)*c.scale
   if(k==='42'&&Number(v)!==0)throw Error('DXF bulge unsupported')
   if(k==='10'||k==='11')px=Number(v)
   if(k==='20'||k==='21')pts.push(xyz(c,px,Number(v)))
  }
  if(!['LWPOLYLINE','LINE'].includes(type))continue
  if(layer==='BUILDING'){building(x,pts,h)}
  else{
   const name=layer==='LOT'?'lot':layer==='ROAD'?'street':layer==='PIPE'?'pipe':null
   if(!name){ignored++;continue}
   if(seen.has(name)||pts.length<(name==='lot'?3:2))throw Error(layer+' · one polyline')
   seen.add(name);x=put(x,name,pts)
  }
  count++
 }
 if(!count)throw Error('DXF · LOT / ROAD / PIPE / BUILDING')
 return {x,info:count+' · ignored layers '+ignored}
}
// Narrow IFC STEP subset. Resolve each product placement separately. Reject tilted axes.
export function ifc(src:string,c:Settings,base:Design){
 const data=new Map<string,{type:string,args:string[]}>()
 for(const m of src.matchAll(/(#\d+)\s*=\s*(IFC\w+)\s*\(([\s\S]*?)\)\s*;/gi)){
  const args:string[]=[];let d=0,s=0,q=false
  for(let i=0;i<m[3].length;i++){
   const v=m[3][i]
   if(v==="'")q=!q
   if(q)continue
   if(v==='(')d++
   if(v===')')d--
   if(!d&&v===','){args.push(m[3].slice(s,i).trim());s=i+1}
  }
  args.push(m[3].slice(s).trim());data.set(m[1],{type:m[2].toUpperCase(),args})
 }
 type Vec=[number,number,number]
 const get=(id:string)=>{const v=data.get(id);if(!v)throw Error('IFC reference '+id);return v}
 const vec=(id:string):Vec=>{
  const [a,b,z=0]=get(id).args[0].slice(1,-1).split(',').map(Number)
  if(!Number.isFinite(a+b+z))throw Error('IFC coordinates')
  return [a,b,z]
 }
 function place(id:string,p:Vec,depth=0):Vec{
  if(!id||id==='$')return p
  if(depth>32)throw Error('IFC hierarchy')
  const {type,args}=get(id)
  if(type==='IFCLOCALPLACEMENT')return place(args[0],place(args[1],p,depth+1),depth+1)
  if(!['IFCAXIS2PLACEMENT2D','IFCAXIS2PLACEMENT3D'].includes(type))throw Error(type)
  const [x,y,z]=vec(args[0]),ref=args.at(-1)!
  if(args.length===3&&args[1]!=='$'&&vec(args[1])[2]!==1)throw Error('Tilted axis')
  const [u,v]=ref==='$'?[1,0]:vec(ref),s=Math.hypot(u,v)
  return [x+(p[0]*u-p[1]*v)/s,y+(p[0]*v+p[1]*u)/s,z+p[2]]
 }
 const refs=(s:string)=>s.match(/#\d+/g)||[]
 const solids:[string,string][]=[]
 for(const v of data.values()){
  if(!data.has(v.args[6])||get(v.args[6]).type!=='IFCPRODUCTDEFINITIONSHAPE')continue
  for(const rep of refs(get(v.args[6]).args[2]))for(const id of refs(get(rep).args[3]||''))if(get(id).type==='IFCEXTRUDEDAREASOLID')solids.push([id,v.args[5]])
 }
 const x={...base}
 let count=0,ignored=0
 for(const [id,local] of solids){
  const [profile,pos,dir,depth]=get(id).args,t=get(profile)
  if(t.type!=='IFCRECTANGLEPROFILEDEF'||vec(dir)[2]!==1){ignored++;continue}
  const w=Number(t.args[3])/2,d=Number(t.args[4])/2
  if(!(w>0&&d>0))throw Error('IFC dimensions')
  const pts=[[-w,-d],[w,-d],[w,d],[-w,d]].map(([a,b])=>place(local,place(pos,place(t.args[2],[a,b,0]))))
  building(x,pts.map(([a,b])=>xyz(c,a,b)),(pts[0][2]+Number(depth))*c.scale);count++
 }
 if(!count)throw Error('IFC · placed vertical rectangular extrusions only')
 return {x,info:count+' IFC · other solids excluded '+ignored}
}
export function survey(bytes:Uint8Array,ext:string,c:Settings){
 const cells=new Map<string,number[]>()
 let n=0,low=Infinity
 function add(a:number,b:number,z:number){
  const [u,v]=xyz(c,a,b),h=z*c.scale
  if(!Number.isFinite(u+v+h)||Math.max(Math.abs(u),Math.abs(v))>500)return
  const k=Math.floor(u)+','+Math.floor(v),p=cells.get(k)
  if(!p||p[2]<h)cells.set(k,[u,v,h])
  n++;low=Math.min(low,h)
 }
 if(ext==='las'){
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.length)
  const k=v.getUint32(96,true),size=v.getUint16(105,true),count=v.getUint32(107,true)||Number(v.getBigUint64(247,true))
  if(strFromU8(bytes.slice(0,4))!=='LASF'||v.getUint8(104)>10||size<12||k+size*count>bytes.length)throw Error('LAS uncompressed')
  for(let i=0;i<count;i++){
   const axis=(j:number)=>v.getInt32(k+i*size+4*j,true)*v.getFloat64(131+j*8,true)+v.getFloat64(155+j*8,true)
   add(axis(0),axis(1),axis(2))
  }
 }else{
  const lines=strFromU8(bytes).trim().split(/\r?\n/)
  let start=0,end=lines.length
  if(ext==='ply'){
   if(!lines[1].includes('format ascii'))throw Error('PLY ASCII XYZ')
   start=lines.findIndex(v=>v.trim()==='end_header')+1
   end=start+Number(lines.find(v=>v.startsWith('element vertex '))?.split(' ').at(-1))
  }
  for(let i=start;i<end;i++){
   const [x,y,z]=(lines[i]||'').trim().split(/[,\s]+/).map(Number)
   add(x,y,z)
  }
 }
 if(!n)throw Error('No XYZ in ±500 m')
 const cloud:Survey=[...cells.values()].sort((a,b)=>b[2]-a[2]).slice(0,1600).map(([a,b,h])=>[a,b,Math.min(1000,h-low)])
 return {cloud,info:n+' → '+cloud.length+' XYZ · 1 m grid'}
}
export function encode(data:Pack){
 const minimal={...data,x:Object.fromEntries(Object.entries(data.x).filter(([k,v])=>defaultsMap[k]!==v))}
 const bytes=deflateSync(strToU8(JSON.stringify(minimal)))
 let bin='';for(const u of bytes)bin+=String.fromCharCode(u)
 return btoa(bin).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}
const defaultsMap=defaults()
export function decode(code:string){
 if(code.length>450000)throw Error('File too large')
 const bytes=Uint8Array.from(atob(code.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
 const raw=inflateSync(bytes,{out:new Uint8Array(1000000)})
 if(raw.length>=1000000)throw Error('Too large')
 return restore(JSON.parse(strFromU8(raw)))
}
