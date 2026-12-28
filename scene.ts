import {skyAt} from './light.ts'
import {facade,type Draw} from './districtArt.ts'
import {front,sweep} from './field.ts'
import {dustAt} from './sources.ts'
import {sector,reachRatio,towerX,frameYaw,auxPose} from './envelope.ts'
import {noiseLimit} from './engine.ts'
import {routes} from './site.ts'
import type {Pose} from './impact.ts'
import type {CityGPU} from './threeCity.ts'
import {oppositeNow} from './opposite.ts'
import {district,blocks} from './opposite.ts'
import {stockIDs,materials} from './materials.ts'
import {screening,groundAt} from './dynamics.ts'
import {frameProgress,compression} from './engine.ts'
const fieldCache=new WeakMap<Result,number[][]>()
const cellStep=(r:Result)=>Math.max(2,(Math.max(r.physical.land.rx,r.physical.land.rz)+20)/20)
export function mesh(r:Result){
 let prev=fieldCache.get(r)
 if(prev)return prev
 const data:number[][]=[],q=r.physical,x=r.x
 for(let i=-20;i<=20;i++)for(let j=-20;j<=20;j++){
 const a=i*cellStep(r),b=j*cellStep(r),d=Math.max(1,Math.hypot(a,b)),w=x.wind*Math.cos(Math.atan2(b,a)-x.direction*Math.PI/180)
 const k=screening(x,q.edges,a,b)
 data.push([a,b,55*q.amp/r.peak/d**1.12/5,10**((101-noiseLimit(x))/10)*k.sound*q.factor*Math.exp(w/40)/d**2,k.dust*Math.exp(w/12-.07*x.rain)/(1+d/6)**2/16])
 }
 fieldCache.set(r,data);return data
}
import {points,pathPoint} from './terrain.ts'
import {footprint,positions,activity,g,elapsed,motion,instant,running} from './engine.ts'
import type {Result} from './engine.ts'
export const home=()=>({angle:.57,pitch:.48,zoom:1,task:-1,focus:0,x:0,y:0})
export function body(r:Result,seconds:number){
let {x,physical:q}=r,h=x.drop,v=0,s=0,a=0,w=0,u=x.speed
for(let i=0;i<Math.floor(Math.min(seconds,10)*120);i++){
v-=g/120;h+=v/120
if(h<=0){h=0;v=Math.abs(v)*q.e;if(v<.12)v=0;u=Math.max(0,u-q.mu*g/120);w+=q.alpha/120}
else u+=q.liftWind/q.payload/120
s+=u/120;a=Math.min(Math.PI/2,a+w/120)
}
return {s,h,a}
}
// Section through a failed support. Each tier releases after the layer below.
export function stackMotion(r:Result,level:number,seconds:number){
const q=r.physical, x=r.x, dt=1/120
let a=0,w=0,u=0,s=0,h=level*(x.H+.04),v=0
const unstable=q.ratio>1||q.wind>r.derived['Friction limit'][0]
if(!unstable)return {a,s,h}
for(let i=0;i<Math.floor(Math.max(0,Math.min(6,seconds-level*.06))/dt);i++){
w+=q.alpha*dt
a=Math.min(Math.PI/2,a+w*dt)
u+=Math.max(0,q.wind/q.stack-q.mu*g)*dt
s+=u*dt
if(a>.12||s>x.W/2){v-=g*dt;h+=v*dt;if(h<0){h=0;v=-v*q.e}}
}
return {a,s:s+(level+.5)*(x.H+.04)*Math.sin(a),h}
}
export function paint(canvas:HTMLCanvasElement,r:Result,t:number,layer:number,cam:ReturnType<typeof home>,target:number,jp=false,gpu?:CityGPU,trial?:Pose[],ops?:{yardX:number,yardZ:number,yardW:number,yardD:number,truck?:number[],truckAngle?:number,truckSize?:number[]}){
let c=canvas.getContext('2d')!,width=canvas.clientWidth,height=canvas.clientHeight,dpr=Math.min(2,devicePixelRatio)
if(!width||!height)return
if(canvas.width!==Math.round(width*dpr)||canvas.height!==Math.round(height*dpr)){canvas.width=width*dpr;canvas.height=height*dpr}
c.setTransform(dpr,0,0,dpr,0,0)
let {x,physical:q,jobs,across:receivers}=r,scale=Math.min(width/65,height/51)*cam.zoom,A=Math.cos(cam.angle),B=Math.sin(cam.angle),C=cam.pitch,D=Math.sqrt(1-C*C),seed=r.seed,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
if(!r.b&&cam.focus){
 const m=motion(r,t)
 const active=jobs.find(j=>j.i===cam.task&&running(j,t))??jobs.find(j=>running(j,t))
 if(cam.focus===7&&!active){cam={...home()};scale=Math.min(width/65,height/51)}
 let [a,b,h]=cam.focus===7&&active?front(r,m,active.i):cam.focus===6?[-5,1,1.8]:cam.focus===1?[m.truckX,m.truckZ,1]:cam.focus===2?[m.mx,m.mz,m.height*.68]:cam.focus===3?[x.yardX,x.yardZ,1]:cam.focus===4?[...positions(x.distance,x)[0],3]:[0,0,3]
 if(cam.focus===7&&active&&active.i>=6){
  // Track the row and floor while keeping the lateral work area in view.
  scale=Math.min(scale,width/(x.front+9),height/(x.depth+9))
  a*=.3;b*=.45;h+=1.5
 }
 if(cam.focus)cam={...cam,x:cam.x-scale*(a*A-b*B),y:cam.y-scale*((a*B+b*A)*C-h*D)}
}
if(!r.b&&!cam.focus)scale*=Math.min(1,Math.min(36/(Math.max(q.land.X,q.land.Z)+15),width*cam.zoom/(scale*(2.35*(q.land.X*Math.abs(A)+q.land.Z*Math.abs(B))+10)),height*cam.zoom/(scale*(2.65*C*(q.land.X*Math.abs(B)+q.land.Z*Math.abs(A))+35))))
if(!r.b&&!cam.focus&&(q.template?.form==='demolition'||t>jobs[8].start)){
 const y=x.storey*x.floors*(q.template?.form==='demolition'?1-elapsed(jobs[9],t)/jobs[9].dur:elapsed(jobs[9],t)/jobs[9].dur)
 scale=Math.min(scale,Math.min(width/65,height/51)*cam.zoom*36/(y+18));cam={...cam,y:cam.y+scale*y*.33}
}
const sky=skyAt(x.night,x.clock,t)
gpu?.sun?.set(gpu.renderer,r.b?null:sky,72)
gpu?.begin(width,height,dpr,scale,A,B,C,D,cam.x,cam.y)
let xray=false
type P=[number,number]
let deform:(a:number,b:number,y:number)=>P=()=>[0,0]
let truckLocal=false
let proj=(a:number,b:number,y=0):P=>{
 if(truckLocal&&ops?.truck&&ops.truckSize){
  const [x,z]=ops.truck,[l,w,h]=ops.truckSize,theta=ops.truckAngle??0
  const u=(a-x)*l/6,v=(b-z)*w/2.3
  a=x+u*Math.cos(theta)-v*Math.sin(theta);b=z+u*Math.sin(theta)+v*Math.cos(theta);y*=h/2.71
 }
 const [dx,dy]=deform(a,b,y)
 const pt:P=[width/2+cam.x+dx+scale*(a*A-b*B),height*.55+cam.y+dy+scale*((a*B+b*A)*C-y*D)]
 if(gpu)(pt as P&{xyz:number[]}).xyz=[a+dx*A/scale,y-dy/(D*scale),b-dx*B/scale]
 return pt
}
function poly(pts:P[],color:string,line='',size=1){
if(!xray&&gpu?.add(pts,color,line,size))return
c.beginPath();pts.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));if(color){c.closePath();c.fillStyle=color;c.fill()}if(line){c.strokeStyle=line;c.lineWidth=size;c.stroke()}
}
function rect(a:number,b:number,w:number,d:number,color:string,y=0){poly([proj(a-w/2,b-d/2,y),proj(a+w/2,b-d/2,y),proj(a+w/2,b+d/2,y),proj(a-w/2,b+d/2,y)],color)}
function line(p:P,z:P,color:string,s=1){poly([p,z],'',color,s)}
function circle(a:number,b:number,r:number,color:string){c.beginPath();c.arc(a,b,r,0,7);c.fillStyle=color;c.fill()}
function block(a:number,b:number,w:number,d:number,h:number,color:string,y=0){
let l=a-w/2,m=a+w/2,k=b-d/2,n=b+d/2
function side(i:number,j:number,o:number,p:number,alpha:number){
let pts=[proj(i,j,y),proj(o,p,y),proj(o,p,y+h),proj(i,j,y+h)]
poly(pts,color);poly(pts,'rgba(24,44,66,'+alpha+')')}
if(ops){side(l,A>0?k:n,m,A>0?k:n,.16);side(B>0?l:m,k,B>0?l:m,n,.34)}side(l,A>0?n:k,m,A>0?n:k,.16);side(B>0?m:l,k,B>0?m:l,n,.34);rect(a,b,w,d,color,y+h)
}
let queue:[number,()=>void][]=[]
function obj(a:number,b:number,fn:()=>void){queue.push([a*B+b*A,fn])}
function flush(){queue.sort((a,b)=>a[0]-b[0]).forEach(v=>v[1]());queue=[]}
function shadow(a:number,b:number,w:number,d:number,h:number){rect(a+h*.24,b-h*.15,w+h*.5,d+h*.3,'#3b4f6925')}
let labeled=false
function label(a:number,b:number,y:number,name:string,on=false){
let [l,m]=proj(a,b,y);c.font='600 11px -apple-system, sans-serif';let w=c.measureText(name).width+20
if((l-w/2<345&&m<250)||m>height-138||l<w/2+4||l>width-w/2-4||m<65||m>height-72)return
const at=(canvas as any).pointer
if(labeled||!on&&(!at||Math.hypot(at[0]-l,at[1]-m)>55))return
labeled=true
line([l,m],[l,m-16],'#536478');circle(l,m,3,'#334155')
c.beginPath();c.roundRect(l-w/2,m-37,w,23,5);c.fillStyle=on?'#225ce2':'#ffffffef';c.shadowBlur=5;c.shadowColor='#22335233';c.fill();c.shadowBlur=0;c.fillStyle=on?'white':'#283952';c.textAlign='center';c.fillText(name,l,m-21)
}
if(gpu)c.clearRect(0,0,width,height);else {c.fillStyle='#e6ecf2';c.fillRect(0,0,width,height)}
if(!gpu||r.b)for(let a=-90;a<=90;a+=3){line(proj(a,-90),proj(a,90),'#d7dfe9',.7);line(proj(-90,a),proj(90,a),'#d7dfe9',.7)}
let progress=(i:number)=>Math.max(0,Math.min(1,elapsed(jobs[i],t)/jobs[i].dur))
if(r.b){
let w=x.L/4,d=x.W/4,warp=(a:number)=>q.warp*(a/w)**2*4*5/4*progress(10)
shadow(0,0,w,d,3)
for(let i=0;i<40;i++){
let a=w*((i+.5)/40-.5)
obj(a,0,()=>block(a,0,w/40+.035,d,x.H/4+.03*x.layers*progress(1),progress(7)>(i/40)?'#197d69':progress(5)>i/40?'#ce8952':'#c1ae80',warp(a)))}
flush()
let point=(a:number,b:number,h=0)=>proj(a,b,warp(a)+x.H/4+.03*x.layers*progress(1)+h)
for(let i=0;i<Math.min(150,x.parts);i++){
let a=(rand()-.5)*w*.88,b=(rand()-.5)*d*.85
if(progress(6)>i/Math.min(150,x.parts)){let e=a*.3;poly([point(a,b),point(e,b),point(e,0)],'',layer===1?'#ffb741':'#69bc97',Math.max(.65,x.trace*scale))}
if(progress(9)>i/Math.min(150,x.parts))obj(a,b,()=>{block(a,b,1.6,.66,.15,'#ebc575',warp(a)+x.H/4+.03*x.layers*progress(1));block(a,b,1,.7,.55,'#24333d',warp(a)+x.H/4+.03*x.layers*progress(1)+.15)})}
let count=Math.min(450,x.vias)
for(let i=0;i<count*progress(2);i++){
 let a=(rand()-.5)*w*.96,b=(rand()-.5)*d*.96
 let shift=Math.min(1,q.drill*2)*(i%2?1:-1),p=point(a+shift,b)
 let thickness=Math.max(.07,.3+progress(4)*.07+progress(5)*(.25-q.variation*.45))
 // World-space discs participate in depth testing. In Canvas mode the
 // queued component pass is flushed only after these pads and bores.
 const disc=(cx:number,r:number,y:number,color:string)=>{
  if(!gpu)return circle(...point(cx,b),r*scale,color)
  const h=warp(cx)+x.H/4+.03*x.layers*progress(1)+y
  poly(Array.from({length:12},(_,i)=>proj(cx+r*Math.cos(i*Math.PI/6),b+r*Math.sin(i*Math.PI/6),h)),color)
 }
 disc(a,x.hole*.65,.008,'#edd699')
 disc(a+shift,x.hole*thickness,.012,progress(3)>i/count?'#d17d3d':'#6c4f39')
 disc(a+shift,x.hole*.29,.016,'#163d40')
 if(q.drill/x.hole>.5&&i%10===0)line(p,point(a,b,1),'#f7412a',2)
 if(running(jobs[2],t)&&i+1>=count*progress(2)){
 line(point(a,b,8),p,'#344967',4);circle(...p,4,'#fff3a1')
 }
}
flush()
for(let j of [1,3,4,5,6,7,8,10,11])if(running(jobs[j],t)){
 let a=(progress(j)-.5)*w
 line(point(a,-d/2,1),point(a,d/2,1),j===10?'#fd7b2a99':'#2eeaff99',Math.max(3,scale*1.6))
}
return
}
const M=motion(r,t),{p}=M,{xs,zs,range}=routes(x),{X,Z,rx,rz}=q.land
const live=activity(jobs,t),power=live/r.peak,angle=x.direction*Math.PI/180
function ring(a:number,b:number,radius:number,color:string,stroke:number,bias=0,y=0){
 if(radius<=.01)return
 let pts:P[]=[]
 for(let i=0;i<=64;i++){let phi=Math.PI*i/32,rr=radius*(1+bias*Math.cos(phi-angle));pts.push(proj(a+rr*Math.cos(phi),b+rr*Math.sin(phi),y))}
 poly(pts,'',color,stroke)
}
rect(0,0,range*2,range*2,'#d9e1e5',-.01)

const lot=points(x,'lot'),street=points(x,'street'),pipe=points(x,'pipe')
if(street.length>1){
 const path=street.map(([a,b])=>proj(a,b))
 poly(path,'','#eff2f4',scale*(x.roadWidth+2)*.85);poly(path,'','#64788a',scale*x.roadWidth*.85)
 c.setLineDash([8,7]);poly(path,'','#fff',1.4);c.setLineDash([])
 }else for(let j=0;j<6;j++){
 const a=xs[j],b=zs[j],w=x.roadWidth
 for(let k of [-1,1]){rect(a+k*(w/2+.9),0,1.9,range*2,'#eef2f3');rect(0,b+k*(w/2+.9),range*2,1.9,'#eef2f3')}
 rect(a,0,w,range*2,'#8193a2');rect(0,b,range*2,w,'#8193a2')
 for(let i=-range;i<range;i+=4){rect(i,b,1.65,.11,'#edf3f8');rect(a,i,.11,1.65,'#edf3f8')}
 for(let k of xs)for(let i=-2;i<=2;i+=.72)rect(k-w/2-3+i,b,.42,w*.86,'#e4eaf0')
}
if(lot.length>=3)poly(lot.map(([a,b])=>proj(a,b)),'#dacba9','#956635',2)
else {rect(0,0,2*X+1,2*Z+1,'#e1d7c3');rect(0,0,X*2,Z*2,'#d5c8ad')
for(let i=0;i<420;i++)rect((rand()*2-1)*X,(rand()*2-1)*Z,rand()*.6,.08,'#89775642')
}
let loaded=M.loaded
if(!q.land.custom&&Math.min(X,Z)>18&&p[5]<.75){
 const gate=Math.min(9,Z-2)
 rect((-X-7)/2,gate,X-7,4.9,'#aca28c')
 for(let i=-X;i<-9;i+=4)rect(i,gate,1.8,.16,'#faf4d4')
 for(let i=0;i<Math.min(8,Math.floor((2*X-10)/7));i++){
 const u=-X+6+i*7,v=Z-4
 block(u,v,6,3,2.7,i%3?'#d7dee1':'#337590')
 for(let j=-2.8;j<3;j+=.48)block(u+j,v,.08,3.06,2.7,'#718598')
 block(u,v,6.1,3.1,.15,'#f2f4f5',2.7)
 }
 for(const c of q.team.towers.slice(1)){
 const u=c.a*.74,v=c.b*.74
 rect(u,v,9,7,'#b3a78f')
 for(let i=0;i<3;i++)for(let j=0;j<2;j++)block(u-1,v+i*1.6-2,4,1.4,.43,'#8f9398',j*.46)
 walker(u+2,v+Math.sin(t*.7),true,true)
 }
}
if(!street.length)for(let i=-10;i<11;i++){
 const lo=rz-x.roadWidth*.48,hi=rz+x.roadWidth*.48
 const y=(a:number,b:number)=>proj(a,b,-Math.min(1,Number(instant(r,2,t)[3])*.1)*Math.exp(-a*a/19)*(1+(rz-b)*.12))
 poly([y(i,lo),y(i+1,lo),y(i+1,hi),y(i,hi)],'#718291')
 if(i%2===0)line(y(i,rz),y(i+1,rz),'white',1.3)
}
for(let i=-14;i<-7;i+=.8)rect(i,9,.41,.13,'#f7eac3')
for(let z of [7.2,10.8])for(let i=-13;i<=-8;i+=2){
 block(i,z,.36,.36,.15,'#394251')
 block(i,z,.22,.22,.45,'#f56319',.15)
 block(i,z,.23,.23,.08,'white',.4)
}
const material=materials[stockIDs[x.material]].color
if(layer<4){
 const cells=mesh(r),size=cellStep(r),dose=dustAt(jobs,t)
 const values=cells.map(([a,b,v,n,d])=>layer===0?v*live:layer===1?n*live:layer===2?d*dose:groundAt(q,a,b,M.loaded,compression(r,t),frameProgress(r,t),M.p[6])[0]/8)
 const edge='#a63421'
 cells.forEach(([a,b],i)=>{
 const v=values[i]
 if(v<.35)return
 rect(a,b,size+.01,size+.01,v>=1.25?'#e3442942':v>=1/1.2?'#ffad3570':'#ffe37537')
 if(v>=1){
 if(i%205===0||i===840)label(a,b,.4,'▲ '+v.toFixed(1)+'×',true)
 for(const [idx,dx,dz] of [[i+41,1,0],[i-41,-1,0],[i+1,0,1],[i-1,0,-1]]){
 if(values[idx]<1)line(proj(a+(dx-dz)*size/2,b+(dz+dx)*size/2),proj(a+(dx+dz)*size/2,b+(dz-dx)*size/2),edge,1.6)
 }
 }
 })
 if(layer===0&&M.pile)ring(0,0,Math.min(38,(M.beat%1)*38),'#e8582c88',1.5)
}
c.setLineDash([6,5]);if(p[5]<.65){
 const mast=towerX(x,p[6])
 if(x.slew)for(const back of [false,true]){
 const pts=sector(mast,mast,4,back)
 poly([...pts,pts[0]].map(([u,v])=>proj(u,v)),'','#715420aa',1.2)
 }else ring(mast,4,17,'#715420aa',1.2)
}c.setLineDash([])
if(layer===4){
if(!trial&&M.carrying){ring(M.mx,M.mz,q.craneStats[0].reach,'#d52d20',2);line(proj(M.mx,M.mz),proj(M.mx,M.mz,M.height),'#cf412500',1)}
}
let pts=positions(x.distance,x)
const art:Draw={box:(u,v,y,l,d,h,col)=>block(u,v,l,d,h,col,y),pad:(u,v,y,l,d,col)=>rect(u,v,l,d,col,y),rod:(a,b,col,d=.1)=>line(proj(...a),proj(...b),col,Math.max(.8,d*scale)),face:(v,col)=>poly(v.map(p=>proj(...p)),col)}
function building(a:number,b:number,w:number,d:number,h:number,main=false,kind=0){
let loc=proj(a,b)
if(cam.focus&&a*B+b*A>11&&!main)return
if(loc[0]<-scale*16||loc[0]>width+scale*16||loc[1]<-scale*15||loc[1]>height+(h+10)*scale)return
shadow(a,b,w,d,h)
obj(a,b,()=>{
if(!main&&h>0){facade(art,a,b,w,d,h,Math.floor(a*3+b),sky.night,scale>10&&Math.hypot(a,b)<30);return}
let id=kind,now=main?instant(r,id,t):[],lag=Math.hypot(a,b)/q.wave/180
const response=(now[0]||0)/r.limits[id][0],pulse=(M.beat-lag+100)%1
const shake=M.pile&&M.beat>=lag?Math.sin(pulse*12)*Math.exp(-pulse*3)*Math.min(6,response*2.4):0
if(main)deform=(u,v,y)=>[shake*y/h,Math.min(scale*2,scale*.1*((now[3]||0)+(u-a)*(now[4]||0)/w))]

block(a,b,w,d,h,main?'#f2f5f9':'#e4ebf1')
if(scale>5||main)for(let y=1;y<h-1;y+=2.7){
for(let j=1;j<w-.6;j+=1.8){let l=a-w/2+j,k=b+Math.sign(A)*(d/2+.05);poly([proj(l,k,y),proj(l+1,k,y),proj(l+1,k,y+1.45),proj(l,k,y+1.45)],x.night&&j%3?'#ffdc8a':main?'#788fa5':'#a9b8c7')}
for(let j=1;j<d-.6;j+=1.8){let k=a+Math.sign(B)*(w/2+.05),l=b-d/2+j;poly([proj(k,l,y),proj(k,l+1,y),proj(k,l+1,y+1.45),proj(k,l,y+1.45)],main?'#5f738d':'#8a9caf')}}
if(main){
 for(let y=.25;y<h;y+=2.7){
 block(a,b,w+.2,d+.2,.13,'#c3c9c7',y)
 for(let j=1;j<w-.6;j+=1.8){
 let k=b+Math.sign(A)*(d/2+.035),l=a-w/2+j
 block(l+.5,k,1.23,.27,.11,'#abb9bd',y+.65)
 line(proj(l+.5,k,y+.75),proj(l+.5,k,y+2.2),'#d5e0e1',1.3)
 }
 }
 block(a-2,b+Math.sign(A)*d/2,1.35,.24,2.25,'#745c4c')
 block(a-2,b+Math.sign(A)*d/2,2.15,1.55,.17,'#596775',2.36)
}
if(main)for(let y=1;y<h-1;y+=2.7)for(let j=1;j<w-.6;j+=1.8){
 let k=b+Math.sign(A)*(d/2+.04),l=a-w/2+j
 if(!(y===1&&Math.abs(l-a+2)<1)){
 poly([proj(l,k,y),proj(l+1,k,y),proj(l+1,k,y+1.45),proj(l,k,y+1.45)],x.night?'#ffd080':'#41617b','#edede7',1.6)
 line(proj(l+.5,k,y),proj(l+.5,k,y+1.45),'#c2d3d9',1.2)
 line(proj(l,k,y+.95),proj(l+1,k,y+.95),'#c2d3d9',1.2)}
 let x0=a+Math.sign(B)*(w/2+.04),v=b-d/2+j
 if(v<b+d/2-1){
 poly([proj(x0,v,y),proj(x0,v+1,y),proj(x0,v+1,y+1.45),proj(x0,v,y+1.45)],x.night?'#fbd788':'#436481','#fff',1.4)
 line(proj(x0,v+.5,y),proj(x0,v+.5,y+1.45),'#d8e3ef',1.1)
 }
}
if(main&&id===0){
 for(let sign of [-Math.sign(A),Math.sign(A)]){
 let z=b+sign*(d/2+.55)
 poly([proj(a-4.55,z,h),proj(a+4.55,z,h),proj(a+4.55,b,h+2),proj(a-4.55,b,h+2)],sign>0?'#57687c':'#3a5063')
 for(let i=-4.5;i<=4.5;i+=.34)line(proj(a+i,z,h),proj(a+i,b,h+2),'#8490a5',.72)
 }
 for(let k of [Math.sign(B)*4])poly([proj(a+k,b-4,h),proj(a+k,b+4,h),proj(a+k,b,h+2)],'#eee4ce')
 block(a+2,b,1,.9,2.65,'#985e48',h)
}else{
rect(a,b,w-.8,d-.8,'#d0dae4',h+.02);block(a-1,b,2.7,2,1,'#f8fafb',h);block(a+1,b-1,1.2,1.2,.65,'#a5b5c5',h)
}
if(main&&response>1&&M.pile&&M.beat>lag&&layer!==5){
 const z=b+Math.sign(A)*d/2
 poly([proj(a,z,h-.3),proj(a-.6,z,h-1),proj(a+.2,z,h-1.4),proj(a-.5,z,h-2.4)],'','#d64814',2)
}
deform=()=>[0,0]
})}
for(const [a,b,w,d,h] of district(x))building(a,b,w,d,h)
building(pts[0][0],pts[0][1],8,8,6,true);building(pts[1][0],pts[1][1],11,8,13,true,1)
for(let id=0;id<x.meshCount;id++){
 const prefix='mesh'+id,h=x[prefix+'H']
 const pts: P[]=Array.from({length:x[prefix+'N']},(_,i)=>[x[prefix+'p'+i+'X'],x[prefix+'p'+i+'Z']])
 obj(pts[0][0],pts[0][1],()=>{
 const edges=pts.map((p,i)=>[p,pts[(i+1)%pts.length]]).sort(([u,v],[a,b])=>(u[0]+v[0]-a[0]-b[0])*B+(u[1]+v[1]-a[1]-b[1])*A)
 for(const [[a,b],[u,v]] of edges){
 poly([proj(a,b),proj(u,v),proj(u,v,h),proj(a,b,h)],Math.abs(a-u)>Math.abs(b-v)?'#c4d0da':'#a1b4c4','#8295a6',.5)
 for(let y=2.8;y<h;y+=3.2)line(proj(a,b,y),proj(u,v,y),'#849aac',Math.max(.5,scale*.13))
 }
 poly(pts.map(([a,b])=>proj(a,b,h)),'#eaf0f4','#8899ac',1)
 })
}
for(const [a,b] of points(x,'context'))building(a,b,7,7,9*x.sky/100)
if(!x.mapped)
for(let [a,b,w,d,h] of blocks(x))building(a,b,w,d,h)
if(!x.mapped)for(let i=-12;i<=12;i+=4)for(let [a,b] of [[-rx-x.roadWidth/2-.6,i],[i,-rz-x.roadWidth/2-.6],[rx+x.roadWidth/2+.6,i],[i,rz+x.roadWidth/2+.6]]){
shadow(a,b,1.8,1.8,2)
obj(a,b,()=>{block(a,b,.24,.24,1.6,'#726c60');block(a,b,1.7,1.7,1.35,'#658d80',1.35);block(a-.25,b,1.2,1.2,.6,'#90b19a',2.65)})}
for(let i=0;i<(street.length?6:48);i++){
 let k=(i%2?zs:xs)[Math.floor(i/2)%6],dir=i%4<2?1:-1,along=((i*23+t*(1.4+i%3*.34)*(1-x.rain*.009))%(2*range)-range)*dir
 let a=i%2?along:k+dir*1.25,b=i%2?k+dir*1.25:along,w=i%2?3.4:1.55,d=i%2?1.55:3.4
 if(street.length>1){[a,b]=pathPoint(street,((t*.01+i/6)%1))}
 if(Math.abs(a-M.truckX)<5&&Math.abs(b-M.truckZ)<6&&(p[1]<1||p[5]>0))continue
 obj(a,b,()=>{block(a,b,w,d,.71,['#f7f9fa','#365678','#ad4737'][i%3]);block(a,b,w*.74,d*.77,.48,'#657e94',.71);rect(a,b,w*.56,d*.62,'#dfe7ef',1.23)})
}
if(!x.mapped)for(let a of [-rx-x.roadWidth/2-.7,rx+x.roadWidth/2+.7])for(let i=-36;i<40;i+=12){
 obj(a,i,()=>{line(proj(a,i),proj(a,i,6),'#516573',2);line(proj(a,i,6),proj(a,i+12,6),'#516573',.65);circle(...proj(a,i,6),2,x.night?'#ffe57d':'#627a88')})
}
function walker(a:number,b:number,staff=false,direct=false){
 obj(a,b,()=>{
 let step=Math.sin(t*4+a)*.33
 for(let sign of [-1,1]){
  line(proj(a,b,.85),proj(a+sign*.12,b+sign*step,0),'#24374e',Math.max(1,scale*.15))
  line(proj(a,b,1.15),proj(a+sign*.44,b-step,direct?1.55+step:.8),'#24374e',Math.max(1,scale*.13))
 }
 block(a,b,.5,.4,.68,staff?'#ff830a':'#374e63',.7);block(a,b,.3,.3,.32,'#bc8967',1.38);block(a,b,.42,.43,.19,staff?'#ffdf44':'#31445a',1.66)
 if(staff){
 block(a,b,.51,.41,.105,'#f4fbc3',.96)
 const u=a+.44,v=b-step,y=direct?1.55+step:.8
 line(proj(u,v,y),proj(u+.32,v,direct?y+.58:y+.6+step),'#58381c',Math.max(1,scale*.09))
 block(u+.32,v,direct?.11:.38,.14,direct?.55:.16,direct?'#ff4315':'#384f5c',direct?y+.28:y+.53+step)
 }
 })
}
if(x.mapped)for(let i=0;i<5;i++)walker(x.personX+i*.8-2,x.personZ+Math.sin(i+t*.4));else for(let i=0;i<(x.night?5:15);i++)walker((i%2?1:-1)*(X+.8),((t*.67+i*7)%64)-32)

if(running(jobs[0],t)||running(jobs[5],t))walker(-X+1+Math.sin(t*.5),7,true,true)
let {exit,road,truckX:truck,truckZ:tz}=M
if(ops?.truck){truck=ops.truck[0];tz=ops.truck[1]}
let vert=!ops&&road>.5
if(ops?(p[1]<1||p[5]>0&&p[5]<1):(!exit||p[5]>0||p[1]<1)&&p[5]<1)obj(truck,tz,()=>{
 truckLocal=!!ops
 let cabin=(exit&&!ops?-1:1)*2
 block(truck,tz,vert?2.3:6,vert?6:2.3,.8,'#334762')
 let l=truck+(vert?0:cabin),z=tz-(vert?cabin:0)
 block(l,z,2,2,1.8,'#ffb529',.8);block(l,z,2.06,2.06,.62,'#375672',1.48)
 for(let sign of [-1,1])for(let d of [-2,-1.1,2]){
 let xy=proj(truck+(vert?sign*1.13:d),tz+(vert?d:sign*1.13),.44)
 circle(...xy,scale*.43,'#192535');circle(...xy,scale*.23,'#909eae');circle(...xy,scale*.09,'#263947')
}
block(l,z,2.07,2.07,.12,'#f4c14c',2.59)
for(let sign of [-1,1]){
 let x0=l+(vert?.72*sign:Math.sign(cabin)),z0=z+(vert?-Math.sign(cabin):sign*.72)
 block(x0,z0,.22,.21,.19,'#fff4ad',.98)
 block(l+(vert?sign*1.18:0),z+(vert?0:sign*1.18),.22,.16,.35,'#263647',1.77)
}
let cargo=exit?Math.min(1,p[5]*4):1-M.delivered/x.qty
 for(let level=0;level<Math.ceil(5*cargo);level++)for(let lane of [-.65,0,.65]){
 const a=truck+(vert?lane:-cabin/2),b=tz+(vert?cabin/2:lane)
 block(a,b,vert?.6:3.8,vert?3.8:.6,.27,material,.83+level*.31)
 for(let sign of [-1,1])block(a+(vert?0:sign*1.2),b+(vert?sign*1.2:0),vert?.61:.09,vert?.09:.61,.28,'#ea9231',.83+level*.31)
}
 truckLocal=false
})
if(p[5]<.75&&lot.length>=3){
 for(let i=0;i<lot.length;i++){
 const [a,b]=lot[i],[u,v]=lot[(i+1)%lot.length],h=x.wall?x.height:.55
 poly([proj(a,b),proj(u,v),proj(u,v,h),proj(a,b,h)],x.wall?'#8da1aecc':'#f2f4f6','#ed9126',1)
 }
}else if(p[5]<.75)for(let sign of [-1,1])for(let side of [0,1]){
 const len=side?Z:X,n=Math.ceil(len)
 for(let i=0;i<n;i++){
 const l=(2*i+1)*len/n-len,a=side?sign*X:l,b=side?l:sign*Z,w=side?.16:2*len/n,d=side?2*len/n:.16
 if(side&&sign<0&&Math.abs(b-Math.min(9,Z-2))<2.6)continue
 obj(a,b,()=>{let h=x.wall?x.height:.62;block(a,b,w,d,h,x.wall===1?'#ce9c5ecc':x.wall?'#859eadcc':'#ffffff');block(a,b,w,d,.22,i%2?'#f47932':'#ffaf12',h)})
 }
}
let pad=Math.sqrt(x.area)
rect(x.yardX,x.yardZ,pad,pad,'#657281')
if(layer===3){
let y=-Math.min(.65,M.sink*.1)
block(x.yardX,x.yardZ,pad,pad,-y,'#845b42',y)
rect(x.yardX,x.yardZ,pad,pad,'#c48250',y)
for(let i=0;i<5;i++)line(proj(x.yardX-pad/2,x.yardZ-pad/2+i*pad/4,y),proj(x.yardX+pad/2,x.yardZ-pad/2+i*pad/4,y),'#713e32')
}
if(trial){
 const offset=x.speed*Math.sqrt(2*x.drop/9.81)
 for(const body of trial){
 const [px,py,pz]=body.p,[X,Y,Z,W]=body.q
 const vertices=Array.from({length:8},(_,i)=>{
 const [a,b,c]=body.size.map((n,j)=>n*((i&(1<<j))?.5:-.5))
 const u=2*(Y*c-Z*b),v=2*(Z*a-X*c),w=2*(X*b-Y*a)
 return proj(px-4-offset+a+W*u+Y*w-Z*v,pz+3+c+W*w+X*v-Y*u,.12+py+b+W*v+Z*u-X*w)
 })
 obj(px-4-offset,pz+3,()=>{
 const faces=[[0,1,5,4],[0,4,6,2],[0,2,3,1],[1,3,7,5],[4,5,7,6],[2,6,7,3]]
 for(const face of faces)poly(face.map(i=>vertices[i]),body.part?'#e6792d':body.id===trial.length?material:'#768da3','#263954',.75)
 })
 }
}
let count=trial?0:Math.max(0,M.delivered-M.placed)
for(let i=0;i<count;i++){
 const n=Math.min(x.tiers,x.qty),level=i%n,done=Math.max(0,Math.min(1,p[2]*x.qty-i))
 let z=(ops?.yardZ??3)+((Math.floor(i/n)%7)-3)*x.W+(1-done)*((i%4)-1.5)*.8
 let a=(ops?.yardX??-4)-(Math.floor(i/n/7)%3)*(x.L+.2)+x.offset*level/n+(1-done)*Math.cos(i)*2
 let rotated=false
 {
  const ops=x
  const fit=(w:number,d:number)=>Math.floor(ops.yardW/w)*Math.floor(ops.yardD/d)
  rotated=fit(x.W,x.L)>fit(x.L,x.W)
  const w=rotated?x.W:x.L,d=rotated?x.L:x.W,cols=Math.max(1,Math.floor(ops.yardW/w)),k=Math.floor(i/n)
  a=ops.yardX-ops.yardW/2+(k%cols+.5)*w+x.offset*level/n
  z=ops.yardZ-ops.yardD/2+(Math.floor(k/cols)+.5)*d
 }
 let state=stackMotion(r,level,5*p[2]),depth=-Math.min(.65,M.sink*.1)
 let slip=Math.max(0,q.wind/r.derived['Friction limit'][0]-1)
 let dz=Math.min(5,state.s+slip*p[2])
 let base=state.h*done+Math.sin(done*Math.PI)*2+.16+depth-M.loaded*Math.min(.1,q.indentation*.02)
 const sag=Math.min(.7,M.sag*.02*(1-level/n))
 obj(a,z+dz,()=>{
 for(let j=0;j<7;j++){
  const frac=j/6,tilt=Math.min(.6,Math.max(0,q.bearing-1)*.12)*frac*M.loaded
  if(rotated)block(a+dz,z+x.L*(j-3)/7,x.W*.94*Math.cos(state.a)+x.H*Math.sin(state.a),x.L/7+.012,x.H*Math.cos(state.a)+x.W*Math.sin(state.a),material,base-4*frac*(1-frac)*sag-tilt)
  else block(a+x.L*(j-3)/7,z+dz,x.L/7+.012,x.W*.94*Math.cos(state.a)+x.H*Math.sin(state.a),x.H*Math.cos(state.a)+x.W*Math.sin(state.a),material,base-4*frac*(1-frac)*sag-tilt)
 }
 if(q.beamRatio>1&&done)line(proj(a-.2,z+dz,base+x.H),proj(a+.2,z+dz,base-sag),'#e64225',2)
 })
}
for(let i=0;i<M.placed*(1-p[7]);i++){
 let z=-7+i%5*x.W
 obj(5,z,()=>block(5,z,x.L,x.W*.94,x.H,material,Math.floor(i/5)*x.H+.4))
}
if(!p[6])for(let i=0;i<4;i++)for(let j=0;j<3;j++)block(3+i*2,-7+j*2,1.1,1.1,.5,'#86888b')
if(!p[6]&&(!q.template||['Pile driving','Ground screws','Portal wall'].includes(jobs[3].name)))obj(0,0,()=>{
for(let z of [-1,1]){
 block(0,z,3.5,.48,.54,'#243241')
 for(let i=-1.4;i<1.6;i+=.36)block(i,z,.24,.52,.5,'#546270',.06)
}
for(let j=0;j<10;j+=.5)block(.8,0,.6,.7,.06,'#bcc8cb',j)
block(-.66,.1,1.68,1.96,1.03,'#224459',1.22)
block(-.66,.1,1.74,2,.12,'#fdc836',2.39)
block(0,0,3,2,.7,'#37465a');block(-.65,0,1.6,1.9,1.7,'#ffbc18',.7);block(.8,0,.52,.64,10,'#364152');block(.8,0,.82,.86,2,'#ffad05',M.pile?1+Math.sin(Math.PI*M.beat)**2*6:5)})
flush()
if(running(jobs[6],t)){
 const swing=(k:number)=>proj(x.digX+5*Math.cos(k*Math.PI/32),x.digZ+5*Math.sin(k*Math.PI/32),.2)
 for(let k=0;k<64;k++)line(swing(k),swing(k+1),'#f26737',2)
 line(proj(x.footA,x.footZ,.22),proj(x.footB,x.footZ,.22),'#1747dc',4)
 label(x.digX,x.digZ,2,(jp?'旋回域 ':'Slew ')+ '5 m',true)
}
const form=q.template?.form
if(['bridge','road','tunnel'].includes(form)){
 const span=x.front,w=x.depth,n=Math.ceil(span/2),dx=span/n,z0=-span/2
 const elevated=form==='bridge',under=form==='tunnel',deck=elevated?5:under?-x.dig:0
 if(elevated)rect(0,0,span*.56,Z*2,'#60aec3',.16)
 if(under)xray=true
 for(let i=0;i<n;i++){
 const a=z0+dx*(i+.5),frac=(i+.5)/n
 if(elevated&&i%6===0&&frac<=p[7])block(a,0,1.25,w*.72,4.7,'#a4abb0')
 if(!elevated&&frac<=p[6])block(a,0,dx,w+.5,.1,'#997960',deck)
 if(!elevated&&!under&&frac<=p[8])block(a,0,dx,w,.14,'#adaba1',.1)
 if(frac>p[9])continue
 const y=elevated?deck-.48:under?deck:.24
 block(a,0,dx,w,elevated?.6:.17,under?'#74889b':'#414c58',y)
 for(const k of [-1,1]){
 if(elevated)block(a,k*w*.32,dx,.36,.8,'#297593',y-.75)
 if(under){block(a,k*w/2,dx,.32,w*.66,'#b9c6cc',deck);if(frac<=p[10])block(a,0,dx,w,.3,'#aab4c2',deck+w*.66)}
 if(!under&&frac<=p[11])block(a,k*w*.49,dx,.14,elevated?.85:.24,'#dddcd2',elevated?5.12:.4)
 }
 if(!under&&frac<=p[14]&&i%2===0)block(a,0,dx,.16,.035,'#f3f0dc',elevated?5.13:.41)
 }
 if(running(jobs[9],t)){
 const a=z0+span*p[9]
 block(a,0,2.5,w*.65,1.4,'#efaa25',deck+.42)
 block(a,0,1.3,1.8,1.25,'#2f4a64',deck+1.82)
 label(a,0,deck+4,(span*p[9]).toFixed(1)+' m',true)
 }
 xray=false
}else if(form==='demolition'){
 const n=x.floors*8
 for(let i=0;i<n*(1-p[9]);i++){
 const y=Math.floor(i/8)*x.storey,a=((i%8)-3.5)*x.front/8
 block(a,0,x.front/8,x.depth,.24,'#afb5b3',y)
 for(const k of [-1,1])block(a,k*x.depth*.43,.28,.28,x.storey,'#849390',y)
 if(!p[3]&&i%2===0)block(a,0,x.front/8,x.depth*.85,x.storey*.8,'#93adbe',y+.25)
 }
 for(let i=0;i<60*p[9]*(1-p[5]);i++)block(Math.cos(i*3)*x.front*.27,Math.sin(i*1.8)*x.depth*.35,.78,.55,.28+i%6*.13,'#918679')
}else if(p[6]){
 const dx=x.front/8,dz=x.depth/8,sy=x.storey,tiles=sweep(x)
 const has=(u:number,v:number)=>u>=0&&v>=0&&v<8&&u<8&&(x['mask'+v]&(1<<u))
 const skin=['#407ca0','#e0c4a3','#82939b'][x.usage],frame=['#445769','#b5b8b7','#ac703a'][x.structure]
 const h=sy*x.floors
 if(p[14]){
 if(lot.length>2)poly(lot.map(([a,b])=>proj(a,b)),'#acc5a0')
 else rect(0,0,X*2*p[14],2*Z,'#acc5a0')
 rect(0,0,4*p[14],22,'#b8b9b2')
 }
 if(p[14])for(let i=0;i<p[14]*6;i++)for(let z of [-10]){block(i*4-10,z,.24,.24,1.7,'#6f5744');circle(...proj(i*4-10,z,2),scale*.86,'#518269')}

 for(let [i,[u,v]] of tiles.entries()){
 const a=(u-3.5)*dx,z=(v-3.5)*dz
 if(i<tiles.length*p[6])rect(a,z,dx+.04,dz+.04,'#77533a')
 if(i<tiles.length*p[7])block(a,z,dx*.87,dz*.87,.45,'#94979c')
 if(i<tiles.length*p[8])block(a,z,dx+.03,dz+.03,.18,'#cad0d1',.45)
 }
 for(let level=0;level<x.floors;level++){
 const y=.63+level*sy
 if(p[9]*x.floors<=level)break
 for(let [i,[u,v]] of tiles.entries()){
 const a=(u-3.5)*dx,z=(v-3.5)*dz,part=(level+i/tiles.length)/x.floors
 const rise=Math.min(1,Math.max(0,(p[9]-part)*x.floors*tiles.length))
 if(!rise)continue
 const east=!has(u+Math.sign(B),v),south=!has(u,v+Math.sign(A))
 if(east||south||u%3===0&&v%3===0)block(a,z,.24,.24,sy*rise,frame,y)
 if(rise>=.98)block(a,z,dx+.03,dz+.03,.18,'#d3d7d5',y+sy-.18)
 if(p[11]>part&&(east||south)){
 const face=(side:boolean)=>{
 const ax=a+(side?Math.sign(B)*dx*.5:0),bz=z+(side?0:Math.sign(A)*dz*.5)
 block(ax,bz,side?.13:dx,side?dz:.13,sy-.15,skin,y)
 if(x.usage!==2||u%2===0)block(ax+(side?Math.sign(B)*.08:0),bz+(side?0:Math.sign(A)*.08),side?.06:dx*.8,side?dz*.8:.06,sy*.55,p[13]>part&&x.night?'#fbd47d':'#26485d',y+sy*.29)
 if(x.usage===1)block(ax,bz,side?.8:dx,side?dz:.8,.15,'#f0efec',y+.22)
 }
 if(east)face(true);if(south)face(false)
 }
 if(p[12]>part&&v===3)block(a,z,dx,.2,.18,'#479ec0',y+sy-.46)
 if(p[13]>part&&u%2===0&&v%2===0)block(a,z,dx*.6,dz*.65,.85,'#cdab78',y)
 if(level===x.floors-1&&p[10]>i/tiles.length){
 block(a,z,dx+.025,dz+.025,.17,'#8fa1ac',h+.63)
 if(u%3===0&&v%3===0)block(a,z,dx*.8,dz*.74,.63,'#e3ebee',h+.8)
 if(east||south)block(a,z,dx*.92,dz*.92,.18,'#b4c5c7',h+.8)
 }
 }
 }
 if(p[14])for(let i=0;i<p[14]*6;i++)for(let z of [10]){block(i*4-10,z,.24,.24,1.7,'#6f5744');circle(...proj(i*4-10,z,2),scale*.86,'#518269')}
 if(p[12]>0&&p[12]<1)for(let j=0;j<=Math.floor(x.floors*p[12]);j++)block(0,x.depth/2+.45,.22,.22,sy,'#319fbb',j*sy)
 if(p[13]>0&&p[13]<1)for(let j=0;j<x.floors*p[13];j++)block(0,x.depth/2+.4,1.2,.2,1.8,'#dd9340',j*sy+.64)
 if(form==='truss')for(let n=0;n<9*p[9];n++){
 const a=x.front*(n/8-.5)
 for(let j=0;j<10;j++){
 const edge=(i:number)=>proj(a,x.depth*(i/10-.5),h+(i%2)*1.4)
 line(edge(j),edge(j+1),'#ce6420',2.5)
 }
}
 if(p[15])label(0,0,h+1,jp?'完了確認':'Commissioning',true)
}
let gold='#e59204',yellow='#ffbc13'
function rod(a:number,b:number,h:number,j:number,k:number,l:number,col=gold,s=.13){line(proj(a,b,h),proj(j,k,l),col,Math.max(.75,s*scale))}
let a=towerX(x,p[6]),b=4,h=Math.max(19,x.drop+4,p[9]*x.floors*x.storey+5)
const framing=(!q.template||['building','truss','bridge'].includes(form))&&(running(jobs[9],t)||running(jobs[10],t))
const turnFrame=(p[9]*x.floors+p[10])*q.team.groups.length
const primary=framing&&q.team.groups[Math.floor(turnFrame)%q.team.groups.length].includes(0)
const uFrame=turnFrame%1,boomYaw=primary?frameYaw(uFrame):M.theta
if(p[5]<.65){
block(a,b,3,3,1,'#657081')
for(let u of [-.65,.65])for(let v of [-.65,.65]){
rod(a+u,b+v,1,a+u,b+v,h,yellow,.22)
for(let i=1;i<h;i+=2){rod(a+u,b+v,i,a-u,b+v,i+2);rod(a+u,b+v,i,a+u,b-v,i);rod(a+u,b+v,i,a-u,b+v,i)}}
block(a,b,2,2,1.3,gold,h);block(a-1,b+1,1.5,1.4,1.8,'#ffcf41',h);block(a-1,b+1,1.52,1.45,1,'#364f64',h+.55)
let boom=(i:number,y:number)=>proj(a-i*Math.cos(boomYaw),b-i*Math.sin(boomYaw),h+y)
for(let i=-17;i<7;i++){line(boom(i,1),boom(i+1,2),gold,1.6);line(boom(i,2),boom(i+1,1),yellow,1.6)}
for(let i of [1,2])line(boom(-17,i),boom(7,i),yellow,scale*.23)
for(let i of [-15,-7,-1,1,6])line(boom(i,2),boom(0,5.5),Math.abs(i)===1?gold:'#445365',Math.abs(i)===1?2.7:1)
block(a-5.6*Math.cos(boomYaw),b-5.6*Math.sin(boomYaw),2.8,1.6,1.7,'#586578',h+.3)
const m=primary?a+M.arm*Math.cos(boomYaw):M.mx+a-5,n=primary?b+M.arm*Math.sin(boomYaw):M.mz,y=primary?2+p[9]*x.floors*x.storey+2*Math.sin(Math.PI*uFrame):M.carrying?M.height+1:Math.max(p[9]*x.floors*x.storey+2,Math.min(x.drop+2,h-1))
line(boom(-M.arm,1),proj(m,n,y),'#243347',1.5);block(m,n,.55,.5,.75,gold,y)
if(x.cranes>1&&!cam.focus)label(a,b,h,'C1'+(M.carrying||primary?' ▶':' Ⅱ'),M.carrying||primary)
if(primary&&uFrame<.7){
 if(layer===4)ring(m,n,q.craneStats[0].reach,"#d52d20",2)
 block(m,n,4,1,.72,'#6c8497',y-1)
 for(const sign of [-1,1])rod(m,n,y+.1,m+1.6*sign,n,y-.5,'#313f4a',.09)
}
if(!trial&&M.carrying){
 const units=Math.min(x.batch,x.qty),yaw=M.theta,tilt=M.tilt
 const vertex=(u:number,v:number,w:number):P=>{
 const along=u*Math.cos(tilt)-w*Math.sin(tilt)
 return proj(m+along*Math.cos(yaw)-v*Math.sin(yaw),n+along*Math.sin(yaw)+v*Math.cos(yaw),M.height+u*Math.sin(tilt)+w*Math.cos(tilt))
 }
 const corner=(i:number,w:number)=>vertex((i===0||i===3?-1:1)*x.L/2,(i<2?-1:1)*x.W/2,w)
 for(let j=0;j<units;j++){
 const y=j*x.H,h=y+x.H
 for(let i=0;i<4;i++){
 const k=(i+1)%4
 poly([corner(i,y),corner(k,y),corner(k,h),corner(i,h)],material,'#243347',.5)
 }
 poly([0,1,2,3].map(i=>corner(i,h)),material,'#bac8d5',.8)
 }
 const pick=x.L*x.pick/200,apex=vertex(0,0,units*x.H+pick*Math.tan(x.sling*Math.PI/180))
 line(proj(m,n,y),apex,'#243347',1.5)
 for(let sign of [-1,1])line(apex,vertex(sign*pick,0,units*x.H),'#243347',1.5)

}
if(!trial&&layer===4&&M.carrying){
 for(let i=1;i<=18;i++){
 const f=i/18,d=x.speed*Math.sqrt(2*M.height/g)*f
 circle(...proj(m-d*Math.sin(M.theta),n+d*Math.cos(M.theta),M.height*(1-f*f)),Math.max(1.3,scale*.075),'#bb3222')
 }
}
}
if(p[5]<.65){
 for(const tower of q.team.towers.slice(1)){
 const {a:u,b:v,id,radius:R}=tower,H=h+id*2.5
 const frame=framing
 const phase=(p[9]*x.floors+p[10])*q.team.groups.length
 const on=frame?q.team.groups[Math.floor(phase)%q.team.groups.length].includes(id):(running(jobs[4],t)||running(jobs[1],t)&&p[1]<.9)&&M.dispatch.ids.includes(id)
 const f=frame?phase%1:M.dispatch.u,s=on?Math.sin(f*Math.PI):0
 const aux=auxPose(tower,on?f:0,on?q.hooks[id][+(t>=jobs[4].start)].data:undefined),yaw=aux.yaw,dx=Math.cos(yaw),dz=Math.sin(yaw)
 const jib=(l:number,k:number)=>proj(u+l*dx,v+l*dz,H+k)
 const col=on?'#f67f00':'#a68b5a'
 block(u,v,3,3,1,'#586778')
 for(const sign of [-1,1]){
 rod(u+sign*.65,v,1,u+sign*.65,v,H,col,.24)
 rod(u,v+sign*.65,1,u,v+sign*.65,H,col,.24)
 for(let i=1;i<H;i+=2)rod(u+sign*.65,v,i,u-sign*.65,v,i+2,yellow)
 }
 block(u,v,2,2,1.5,col,H);block(u+1,v,1.3,1.5,1.3,'#42526b',H+.6)
 for(let k of [1,2])line(jib(-R*.36,k),jib(R,k),col,Math.max(1,scale*.25))
 for(let i=-Math.floor(R*.36);i<R;i++)line(jib(i,1),jib(i+1,2),yellow,1.6)
 for(let l of [-R*.36,R*.8])line(jib(0,5),jib(l,2),'#354357',1.2)
 block(u-R*.32*dx,v-R*.32*dz,2,2,1.5,'#536073',H+.2)
 const l=aux.l
 const j=aux.x,k=aux.z,y=on?1.8+x.storey*x.floors*p[9]+(frame?s*6:M.lift*x.drop)+aux.up:H-3
 line(jib(l,1),proj(j,k,y),'#26384e',1.6);block(j,k,.48,.48,.6,col,y)
 if(on&&f<.7){block(j,k,x.L,x.W,Math.min(1.3,x.H*x.batch),['#54697a','#b1ada0','#cb9057'][x.material]||'#867963',y-1.2)
 for(let sign of [-1,1])rod(j,k,y,j+sign*x.L*.39,k,y-.9,'#313f4a',.07)
 if(layer===4)ring(j,k,q.craneStats[id].reach,'#e55334',2)}
 if(layer===4||cam.focus===0)ring(u,v,R,on?'#fb8000aa':'#53677466',1.3)
 if(!cam.focus)label(u,v,H,'C'+(id+1)+(on?' ▶':' Ⅱ'),on)
 }
 if(live){
 for(let i=0;i<x.crews;i++){
 const u=-5+i%3*3,v=4+Math.floor(i/3)*1.4
 block(u,v,1.2,.58,.55,'#c73520');block(u,v,1.25,.61,.09,'#7d2d1c',.53)
 block(u,v,.4,.09,.12,'#303c4a',.62)
 for(let k of [0,1,2])block(u+.98,v,.38-.1*k,.38-.1*k,.21,k===1?'#fcf7ea':'#ff6b05',k*.21)
 }
 }
}
if(running(jobs[6],t)){
 const [cut,row]=front(r,M,6),u=cut-2.8+x.digX,v=row+x.digZ,f=Math.sin(t*3),j=u+1.6,k=3.4+f*.9
 for(let s of [-1,1]){block(u,v+s*.85,3.7,.62,.75,'#253644');for(let i=-1.6;i<1.7;i+=.37)block(u+i,v+s*.85,.19,.69,.79,'#435160')}
 block(u,v,3,2.2,1,yellow,.78);block(u-.5,v,1.55,1.65,1.45,'#304960',1.7);block(u-.5,v,1.69,1.75,.2,yellow,3.15)
 rod(u+.5,v,1.65,j,v,k,yellow,.48);rod(j,v,k,j+1.2+f,v,1+f,gold,.35)
 rod(u+.65,v,2.25,j-.3,v,k+.1,'#687782',.12)
 block(j+1.2+f,v,1,1.4,.65,'#485560',.53+f*.53)
}

// Job-linked teams. Staging and tools are illustrative, not worker clearance.
for(const task of jobs.filter(job=>running(job,t))){
 const i=task.i,[cx,cz,ch]=front(r,M,i)
 const place=i===1||i===4,guide=place||i===0||i===5||i===6
 const h=place?0:ch
 const a=place?(i===1?-7:2):i===3?3:guide?cx+2:cx
 const z=place?(i===1?5:-5):i===3?2:guide?cz+2:cz
 const beat=elapsed(task,t)*5,w=Math.sin(beat),step=Math.cos(beat)
 if(i===7||i===8){
  for(let d=-.55;d<=.56;d+=.22){
   rod(a+d,z-.62,h+.1,a+d,z+.62,h+.1,'#643c2b',.045)
   rod(a-.62,z+d,h+.13,a+.62,z+d,h+.13,'#87503b',.045)
  }
 }
 if(i===9||i===11||i===12||i===13){
  block(a,z,2.35,1.45,.12,'#e39725',h)
  for(const sign of [-1,1]){
   block(a+sign,z,.085,.08,1.1,'#f9b737',h)
   rod(a-1,z+sign*.62,h+1,a+1,z+sign*.62,h+1,'#ffc12d',.07)
  }
 }
 for(const side of [-1,1]){
  const u=a+side*(guide?.85:.55),v=z+.22,y=h+.14,move=guide?w*.23:0
  const arm=guide?1.44+.36*w:i===9||i===11?1.55+.2*w:.72+.13*w
  for(const sign of [-1,1]){
   rod(u+.12*sign,v,y+.77,u+.15*sign,v+move*sign,y,'#273344',.16)
   rod(u+.2*sign,v,y+1.23,u+.19*sign,v-.36,y+arm,'#375067',.14)
  }
  block(u,v,.47,.34,.59,side>0?'#ff7b17':'#dcca20',y+.72)
  block(u,v,.48,.35,.085,'#f6ffcb',y+.93)
  block(u,v,.32,.32,.33,'#bf875f',y+1.31)
  block(u,v,.43,.45,.16,side>0?'#fff4dc':'#ffb401',y+1.64)
  if(guide)rod(u+.19,v-.36,y+arm,u+.31,v-.42,y+arm+.45,'#f54018',.11)
  else if(i===3||i===15){
   block(u,v-.42,.55,.12,.36,'#226697',y+arm)
   block(u,v-.5,.41,.035,.24,'#bbebec',y+arm+.05)
  }else if(i===9||i===11||i===12||i===13){
   block(u,v-.38,.3,.3,.17,'#189791',y+arm)
   rod(u,v-.46,y+arm,u,v-.84,y+arm+step*.07,'#364354',.08)
  }else{
   rod(u,v-.36,y+arm,u+.26*step,v-.66,y,'#785642',.07)
   block(u+.26*step,v-.66,.56,.17,.09,'#647987',y)
  }
 }
 if(cam.focus===7&&i===cam.task)ring(a,z,1.55,'#eba821',2,0,h+.18)
}
if((layer===3||target===3)&&layer!==5){
 xray=true
 const stress=Number(instant(r,3,t)[6]),ratio=stress/r.limits[3][6]*(x.pipeType?.08:1)
 if(pipe.length>1){
 for(let j=0;j<60;j++){
 const pip=(i:number)=>{const [a,b]=pathPoint(pipe,i/60);return proj(a,b,-x.cover-Math.min(2,ratio)*Math.exp(-((a-x.yardX)**2+(b-x.yardZ)**2)/14))}
 line(pip(j),pip(j+1),ratio>1?'#df4928':'#2375a9',scale*.61)
 }
}else for(let i=-15;i<17;i++){
  const bend=(k:number)=>-x.cover-Math.min(2,ratio)*Math.exp(-((k-x.yardZ)**2)/14)
  rod(-4,i,bend(i),-4,i+1,bend(i+1),'#19344a',.67)
  rod(-4,i,bend(i),-4,i+1,bend(i+1),ratio>1&&Math.abs(i-x.yardZ)<4?'#ed4a21':'#258bbe',.53)
  rod(-4,i,bend(i)+.11,-4,i+1,bend(i+1)+.11,'#b4e5ee',.085)
  if(i%2===0)rod(-4,i,bend(i),-4,i+.16,bend(i+.16),'#526577',.79)
 }
 if(x.dig){
 const {from:[a,b],to:[s,z],gap}=q.pit,color=gap<x.gapMin?'#eb4926':'#107673'
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([u,v])=>proj(x.digX+u*x.front/2,x.digZ+v*x.depth/2,-x.dig))
 for(let k=1;k<5;k++)line(corners[k-1],corners[k],color,2)
 line(proj(a,b,-x.cover),proj(s,z,-Math.min(x.cover,x.dig)),color,4)
 circle(...proj(a,b,-x.cover),5,color)
 label(a,b,4,(jp?'掘削離隔 ':'Pit gap ')+gap.toFixed(2)+' m / '+x.gapMin+' m',true)
 }
 label(pts[3][0],pts[3][1],1,(jp?'埋設管 ':'Pipe ')+stress.toFixed(1)+' kPa',true)
}
xray=false
if((layer===2||layer===0)&&live){
 const dustRate=jobs.reduce((v,j)=>v+(running(j,t)?j.dust/j.dur:0),0)
 const particles=Math.min(360,Math.round((layer===2?120:22)*dustRate*Math.exp(-x.rain*.07)))
 for(let i=0;i<particles;i++){
 let life=(t*.088+i*.618)%1,drift=x.wind*life*7,spread=Math.sin(i*18)*(2+life*6)
 const px=Math.cos(angle)*drift-Math.sin(angle)*spread,pz=Math.sin(angle)*drift+Math.cos(angle)*spread,py=life*4+Math.sin(i)**2*2
 if((i*.732)%1>screening(x,q.edges,px,pz,py).dust)continue
 circle(...proj(px,pz,py),Math.max(1,scale*(.1+life*.25)),'#83623d77')
 }}
if(x.night){c.fillStyle='#0d193e70';c.fillRect(0,0,width,height)}
for(let i=0;i<x.rain*8;i++){
 let l=(i*91.2+t*18)%width,k=(i*65.4+t*76)%height
 line([l,k],[l-4,k+9],'#ecf8ffb3',1)
}
if(target===5)label(pts[5][0],pts[5][1],0,jp?'敷地境界':'Site boundary',true)
if(target===2)label(pts[2][0],pts[2][1],0,jp?'道路':'Roadway',true)
if(layer!==5){
 const channel=[0,1,2,3,5][layer]
 const f=frameProgress(r,t),comp=compression(r,t)
 for(const s of receivers){
 const v=s.main>=0?instant(r,s.main,t)[channel]:oppositeNow(r,s,t,M.loaded,comp,f,M.reach)[channel]
 const ratio=v===null?0:channel===1?10**((v-s.cap[channel])/20):channel===5?reachRatio(v,s.cap[channel]):v/s.cap[channel]
 const [u,k]=proj(s.a,s.b,s.h+(s.main===0?2.4:.55))
 if(u<4||k<4||u>width-4||k>height-4)continue
 const color=ratio>=1?'#d43e23':ratio>=.8?'#d9900e':'#16707c'
 const radius=Math.max(2,Math.min(6,scale*.44))
 circle(u,k,radius+1,'white');circle(u,k,radius,color)
 if(ratio>=1){c.fillStyle='white';c.font='bold 9px sans-serif';c.textAlign='center';c.fillText('!',u,k+3)}
 if(s.main>=0&&!cam.focus&&scale>6&&k>185&&k<height-155){
 const text=s.id+' · '+(v==null?'—':Number(v.toPrecision(3)))+' '+r.u[channel]
 const w=c.measureText(text).width+16
 c.fillStyle=color;c.fillRect(u-w/2,k+8,w,16);c.font='bold 10px sans-serif';c.fillStyle='white';c.textAlign='center';c.fillText(text,u,k+20)
 }
 }
}
if(width>450&&cam.zoom>.65&&!cam.focus){label(pts[0][0],pts[0][1],6,jp?'木造住宅':'Timber house',target===0);label(pts[1][0],pts[1][1],13,jp?'RC建物':'RC building',target===1);label(pts[4][0],pts[4][1],2,jp?'歩行者区域':'Pedestrians',target===4)}
}
