import {raster} from './software.ts'
import {skyAt} from './light.ts'
import {streets,yardArt,facade,tree} from './districtArt.ts'
import type {CityGPU} from './threeCity.ts'
import {methods,stateAt} from './method.ts'
import type {Result} from './engine.ts'
import {points} from './terrain.ts'
type V=[number,number,number] // x, z, elevation in metres
type Pt=[number,number]&{xyz:V}
const navy='#252f37',blue='#396075',steel='#657277',lit='#ebf2f8',wood='#bc7b43',rust='#bf6035',gold='#f5ac25',orange='#f46b21',teal='#108981',concrete='#c3beb1'
function tint(c:string,k:number){return '#'+[1,3,5].map(i=>Math.round(parseInt(c.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('')}
export function works(canvas:HTMLCanvasElement,gpu:CityGPU|undefined,r:Result,w:number,angle:number,pitch:number,zoom:number,plan:boolean,follow:boolean,jp:boolean){
 const {x}=r,m=methods[x.recipe-1],s=stateAt(r,w),j=s.current,P=s.phase
 const {front:l,depth:d,floors:n,storey:h}=x,a=l/2,b=d/2,N=j.count,step=l/N
 const high=m.unit==='floor'||m.id==='demo',linear=!high
 const part=(k:string,i=0)=>P[k+i]||0
 const road=m.id==='road',shield=m.id==='shield',bridge=m.id==='bridge',demo=m.id==='demo',hall=m.id==='hall',timber=m.id==='wood'
 const rise=hall?6:bridge?4:high?h*n:0
 const visibleRise=high&&j.zone?j.zone*h:high&&j.group==='before'&&!demo?0:rise
 function location(job:any):V{
  const i=job.zone,v=part(job.key,i)
  const X=linear&&i?-a+step*(i-1+v):l*(v-.5)*.8
  const top=high?(i?i-1:job.group==='after'?n:demo?n:0)*h:rise
  let y=top
  if(demo)y=job.group==='after'?0:job.key==='crush'?i*h:job.key==='cut'?(i-v)*h:top
  else if(high&&i)y+=['deck','floor','beam','girder','pour','strength','strip','plumb','torque','inspect'].includes(job.key)?h:Math.min(1,2*v)*h*.55
  if(hall&&job.group==='before'||bridge&&['set','divert','isolate'].includes(job.key))y=0
  if(hall&&['finish','slab'].includes(job.key))y=0
  return [X,job.lane?-.65*b:b*.67,y]
 }
 let [fx,fz,fy]=location(j)
 if(shield&&j.zone){fx=-a+(j.zone-.5)*step-1;fy=d/4}
 if(bridge&&j.zone)fx=-a+(j.zone-.5)*step
 if(bridge&&j.key==='launch')fz=-b-2
 if(hall&&j.zone)fx=-a+(j.zone-.5)*step
 const W=canvas.clientWidth,H=canvas.clientHeight,dpr=Math.min(2,window.devicePixelRatio||1)
 if(!W||!H)return
 if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr)}
 const c=canvas.getContext('2d')!
 c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H)
 if(!gpu){c.fillStyle='#e6ecf2';c.fillRect(0,0,W,H)}
 const A=Math.cos(plan?0:angle),B=Math.sin(plan?0:angle),C=Math.sin(plan?Math.PI/2:pitch),D=Math.cos(plan?Math.PI/2:pitch)
 const L=Math.max(l+9,x.siteW),R=Math.max(d+8,x.siteD)
 const scale=zoom*(plan||follow?1:linear?1.11:1.22)*(follow?Math.min(W/19,H/15):Math.min(W/(L*Math.abs(A)+R*Math.abs(B)+3),H/(C*(L*Math.abs(B)+R*Math.abs(A))+D*(visibleRise+9)+6)))
 const dx=follow?-(fx*A-fz*B)*scale:0,dy=scale*(follow?fy*D-(fx*B+fz*A)*C:(visibleRise+3)*D*.45)-.035*H
 const sun=skyAt(x.night,x.clock,s.t)
 gpu?.sun?.set(gpu.renderer,sun,Math.min(165,Math.max(30,L*.61,R*.65,visibleRise*1.2)))
 gpu?.begin(W,H,dpr,scale,A,B,C,D,dx,dy)
 function pt([u,v,y]:V){return Object.assign([W/2+dx+(u*A-v*B)*scale,H*.55+dy+((u*B+v*A)*C-y*D)*scale] as [number,number],{xyz:[u,y,v] as V})}
 const queue:{p:Pt[],color:string,edge:string,width:number,z:number}[]=[]
 function face(v:V[],color:string,edge='',width=1){
  const p=v.map(pt)
  if(gpu){gpu.add(p,color,edge,width);return}
  const z=v.reduce((sum,[u,v,y])=>sum+(u*B+v*A)*D+y*C,0)/p.length
  queue.push({p,color,edge,width,z})
 }
 function rod(a:V,b:V,col:string,d=.12){face([a,b],'',col,Math.max(.8,d*scale))}
 function pad(u:number,v:number,y:number,l:number,d:number,col:string){
  face([[u-l/2,v-d/2,y],[u+l/2,v-d/2,y],[u+l/2,v+d/2,y],[u-l/2,v+d/2,y]],col)
 }
 function box(u:number,v:number,y:number,l:number,d:number,h:number,col:string){
  if(l<=.001||d<=.001||h<=.001)return
  const verts:V[]=[[-l,-d],[l,-d],[l,d],[-l,d]].map(([a,b])=>[u+a/2,v+b/2,y])
  const top:V[]=verts.map(([a,b])=>[a,b,y+h])
  for(let i=0;i<4;i++){
   const t=(i+1)%4
   face([verts[i],verts[t],top[t],top[i]],tint(col,[.7,.78,.87,.64][i]))
  }
  face(top,col)
 }
 function ring(u:number,v:number,y:number,r:number,col:string,axis=false,frac=1,thick=.12){
  let last:V|undefined
  for(let k=0;k<=32;k++){
   const a=frac*k/16*Math.PI,e=r*Math.cos(a)
   const p:V=[axis?u:u+e,v+Math.sin(a)*r,axis?y+e:y]
   if(last)rod(last,p,col,thick)
   last=p
  }
 }
 const lot=points(x,'lot')
 const g={box,pad,rod,face}
 streets(g,L,R,sun.night,s.cursor,bridge,x.rcZ,x.houseX,(u,v,h)=>{
  const shift=h/sun.alt
  const coords=[pt([u,v,0]),pt([u,v,h+3]),pt([u+.78*shift,v-.62*shift,0])]
  const margin=10*scale
  return !coords.every(p=>p[0]<-margin)&&!coords.every(p=>p[0]>W+margin)&&
         !coords.every(p=>p[1]<-margin)&&!coords.every(p=>p[1]>H+margin)
 })
 const done=s.cursor>=Math.max(...r.jobs.map(z=>z.until))
 if(!done)yardArt(g,L,R,lot,sun.night,bridge)
 else if(high&&!demo){
  pad(0,0,0,L,R,'#8a945f')
  pad(0,0,.008,l+5,d+5,'#bcbcb4')
  pad(0,b+(R-d)/4,.025,3.6,R/2-b,'#d5d1c4')
  for(const k of [-1,1]){
   for(let i=0;i<4;i++){
    const z=(i-1.5)*R*.21
    tree(g,k*(L/2-1.7),z,3.2+i*.33)
    box(k*(L/2-1.7),z,.02,1.5,R*.195,.48,'#46613f')
   }
   pad(k*(L/2-1),0,.019,1.85,R,'#c5c1b7')
  }
 }else pad(0,0,0,L,R,'#a9977b')
 facade(g,x.houseX,x.houseZ,6,5,5,0,sun.night)
 facade(g,x.rcX,x.rcZ,7,6,10,4,sun.night)
 if(part('divert')>part('reopen')&&!bridge)for(let k=-a;k<=a;k+=2){
  box(k,-b-.4,0,.38,.38,.5,orange);box(k,-b-.4,.5,.24,.24,.16,lit)
 }
 if(road){
  pad(0,0,.06,l,d,'#69798a')
  for(let i=1;i<=N;i++){
   const u=-a+(i-1)*step
   ;['mill','sweep','tack','pave','roll','cool'].forEach((key,k)=>{
    const len=step*part(key,i)
    pad(u+len/2,0,.09+k*.025,len,d,['#ac9f94','#b6ada0','#514845','#464b52','#303c50','#39495c'][k])
   })
  }
  for(let u=-a;u<a-1;u+=3)if(u<-a+l*part('stripe'))pad(u,0,.25,1.6,.16,lit)
 }else if(shield){
  const rad=d*.42
  pad(0,0,.08,l,d+2,'#8d7767')
  for(const z of [-1,1])box(0,z*(b+1),.1,l,.4,1.3,'#af9279')
  for(let i=1;i<=N;i++){
   const X=-a+step*(i-1)
   if(part('thrust',i))pad(X+step*part('thrust',i)/2,0,.1,step*part('thrust',i),d,navy)
   if(part('ring',i)){
    const k=part('ring',i)
    for(let j=0;j<12*k;j++){
     const t=Math.PI*j/8+.25
     const path=(s:number,o:number):V=>[X+o,rad*Math.cos(s),rad+Math.sin(s)*rad+.15]
     face([path(t,0),path(t+.385,0),path(t+.385,step),path(t,step)],j%2?concrete:'#819bad',navy,.55)
    }
    ring(X,0,rad+.15,rad,part('grout',i)===1?teal:orange,true,k,.1)
   }
  }
  if(part('mount')&&part('receive')<1){
   const advance=Array.from({length:N},(_,i)=>part('thrust',i+1)).reduce((a,b)=>a+b)*step
   const X=-a+advance,theta=advance*8
   for(let a=0;a<1.9;a+=.25)ring(X+a,0,rad+.15,rad,gold,true,1,.28)
   for(let i=0;i<10;i++){
    const t=i*Math.PI/5+theta
    rod([X+1.9,0,rad+.15],[X+1.9,Math.cos(t)*rad,rad+.15+Math.sin(t)*rad],orange,.38)
   }
  }
  pad(-a+part('invert')*a,0,.5,l*part('invert'),d*.52,concrete)
 }else if(bridge||hall){
  if(bridge){
   pad(0,0,.06,l-4,R,'#427882')
   for(let k=0;k<145;k++){
    const u=(((k*197)%331)/331-.5)*(l-5),v=(((k*139)%353)/353-.5)*(R-3)
    pad(u,v,.073,.028+k%3*.015,.35+k%11*.12,k%3?'#568d90':'#729c9a')
   }
   for(const k of [-1,1]){
    box(k*(a-2),0,.07,.6,R,.51,'#868885')
    for(let z=1-R/2;z<R/2;z+=1.8)box(k*(a-2),z,.55,.64,.1,.05,navy)
   }
   if(part('divert')>part('reopen')){
    for(const z of [-b-2.4,b+1.2]){
     box(0,z,.12,l,z<0?5:2,.32,steel)
     for(let u=-a;u<a;u+=2){
      box(u,z+.8,.44,.33,.33,.36,orange)
      rod([u,z+.8,.8],[u+1,z+.8,.8],lit,.11)
     }
    }
   }
   
  }else pad(0,0,.08,l,d,part('slab')?concrete:'#baa98a')
  for(let i=0;i<=N;i++){
   const u=-a+i*step
   if(bridge&&part('pier')*(N+1)>i){
    box(u,0,.1,1.4,d*.72,3,concrete);box(u,0,3.1,2,d,.5,lit)
    if(part('bearing')*(N+1)>i)for(const z of [-1,1])box(u,z*b*.74,3.6,.7,.7,.32,navy)
   }
   if(!i)continue
   const k=part(bridge?'launch':'truss',i)
   for(const z of [-b,b]){
    if(hall&&part('portal',i)){
     for(const X of [u-step,u])box(X,z,.1,.3,.3,rise*part('portal',i),blue)
     if(k>.9)for(let q=0;q<10;q++){
      const v=-b+d*q/10
      rod([u,v,rise],[u,v+d/10,rise+1.15],blue,.15);rod([u,v+d/10,rise+1.15],[u,v+d/10,rise],steel,.13)
     }
    }
    if(bridge&&k>.89)box(u-step/2,z*.74,3.92,step,.45,.66,blue)
    if(part(bridge?'cross':'tie',i))rod([u-step,z*.81,rise+.5],[u,-z*.81,rise+.5],teal,.18)
   }
   if(hall&&k>.9){rod([u,-b,rise],[u,b,rise],navy,.2);rod([u,-b,rise+1.15],[u,b,rise+1.15],blue,.19)}
   if(hall&&part('purlin',i))for(let z=-b;z<=b;z+=2)rod([u-step,z,rise+1.18],[u,z,rise+1.18],steel)
   if(bridge)box(u-step/2,0,4.6,step*part('panel',i),d,.25,concrete)
  }
  if(bridge){
   pad(-a+a*part('pave'),0,4.9,l*part('pave'),d,'#48586c')
   for(const z of [-b,b])rod([-a,z,5.6],[-a+l*part('rail'),z,5.6],lit,.26)
  }else{
   pad(-a+a*part('roof'),0,7.3,l*part('roof'),d,blue)
   box(0,-b,0,l*part('skin'),.15,6,concrete)
  }
 }else{
  const mat=timber?wood:m.id==='steel'?blue:concrete
  pad(0,0,.08,l,d,part('base')||demo&&!part('break')?concrete:part('pit')?'#967a61':'#cebfa6')
  if(part('pile'))for(let u=-a;u<a;u+=3)box(u,0,.1,.6,.6,.6,steel)
  for(let i=1;i<=n;i++){
   const Y=(i-1)*h+.12
   const col=demo?1-part('cut',i):part(timber?'post':m.id==='steel'?'column':'pour',i)
   const slab=demo?1-part('crush',i):part(timber?'floor':m.id==='steel'?'deck':'pour',i)
   const beam=demo?slab:timber?part('beam',i):part('girder',i)
   if(!col&&!part('bar',i))continue
   for(const z of [-b,0,b]){
    for(let k=0;k<=4;k++){
     const X=-a+k*l/4
     if(!col&&part('bar',i))rod([X,z,Y],[X,z,Y+h*part('bar',i)],rust,.11)
     if(part('shutter',i)>part('strip',i))box(X,z,Y,.72,.68,h*.9,wood)
     box(X,z,Y,.36,.36,col*h,mat)
     if(part('prop',i)>part('crush',i))rod([X+.5,z,Y],[X+.5,z,Y+h],gold,.12)
    }
    box(0,z,Y+h-.3,l*beam,.28,.3,mat)
    if(part('diagonal',i)||part('plumb',i)>part('torque',i))rod([-a,z,Y],[-a+l/4,z,Y+h],timber?wood:orange,.16)
   }
   box(a*(1-slab),0,Y+h-.15,l*slab,d,.18,timber?'#e4b379':concrete)
   if(part('skin')||part('seal')||demo&&!part('soft'))for(const z of [-b,b])box(0,z,Y+.2,l,.15,h*.68,demo?concrete:'#71a5c7')
  }
  if(timber&&part('rafter'))for(const z of [-b,b]){
   for(let u=-a;u<=a;u++)rod([u,z,rise+.25],[u,0,rise+2.2],wood,.15)
   if(part('roof'))face([[-a,z,rise+.25],[a,z,rise+.25],[a,0,rise+2.2],[-a,0,rise+2.2]],z<0?navy:steel)
  }
  if(demo&&part('net')&&!part('break'))for(const z of [-b-1,b+1])face([[-a,z,0],[a,z,0],[a,z,rise],[-a,z,rise]],'#008d8733',teal)
 }
 if(high&&!demo){
  const enclosed=part('skin')||part('seal')
  if(enclosed>=.98){
   facade(g,0,0,l+.5,d+.5,rise+.3,timber?1:m.id==='steel'?2:0,sun.night)
   if(!timber){
    box(.16*l,-d*.21,rise+.31,3,2.4,1.92,'#c3bbae')
    box(.16*l,-d*.21,rise+2.23,3.24,2.64,.17,navy)
    box(.16*l,-d*.21+1.2,rise+.31,.84,.06,1.8,steel)
    for(let i=0;i<3;i++){
     box(-l*.21+i*1.24,d*.21,rise+.32,1.07,1.43,.84,lit)
     box(-l*.21+i*1.24,d*.21,rise+1.16,.8,1.09,.05,steel)
    }
   }
   for(let k=-a+.3;k<=a;k+=2.7){
    box(k,b+.67,.12,1.8,.75,.63,'#596e49')
    box(k,b+.71,0,1.95,.87,.26,navy)
   }
   box(0,b+.64,.12,2.3,1,2.45,navy);box(0,b+1.22,2.55,4,2.28,.2,steel)
   for(let i=0;i<3;i++)box(0,b+2+i*.3,0,3,.3,.3-i*.09,lit)
  }else if(j.zone||j.group==='after'){
   const deck=(j.zone||n)*h+.21
   for(const v of [-b-.66,b+.66]){
    for(let i=0;i<=8;i++){
     const u=-a+i*l/8
     for(const q of [-.45,.45])rod([u,v+q,0],[u,v+q,deck+1.12],steel,.079)
     if(i===8)continue
     for(let y=0;y<deck-.5;y+=h){
      rod([u,v,y],[u+l/8,v,y+h],steel,.063)
      rod([u+l/8,v,y],[u,v,y+h],steel,.063)
      box(u+l/16,v,y+h,l/8,.98,.12,steel)
     }
    }
    face([[-a,v,0],[a,v,0],[a,v,deck],[-a,v,deck]],'#147d8145')
    for(const y of [deck+.4,deck+1])rod([-a,v,y],[a,v,y],gold,.12)
   }
   if(m.id==='rc'&&j.zone&&part('bar',j.zone)&&!part('strip',j.zone)){
    for(let x=-a;x<=a;x+=.44)rod([x,-b,deck],[x,b,deck],rust,.045)
    for(let z=-b;z<=b;z+=.44)rod([-a,z,deck],[a,z,deck],rust,.045)
    for(let x=-a;x<=a;x+=l/4)for(let z=-b;z<=b;z+=b)for(const dx of [-.17,.17])
     rod([x+dx,z,deck],[x+dx,z,deck+.88],rust,.075)
   }
  }
 }
 const tags:{text:string,at:Pt}[]=[]
 for(const job of s.active){
  const {v,key,machine:k,zone:i}=job,[X,Z,Y]=location(job),theta=v*42,beat=Math.sin(theta)
  const off=job.lane?-1:1
  let u=X,z=Z,y=Y
  const segment=-a+step*(i-.5)
  const haul=k==='truck',hoe=['dig','crusher','rig'].includes(k),surf=['mill','paver','sweep','roller','stripe'].includes(k)
  if(shield&&i){u=segment-1;z=0;y=.55}
  if(hall&&i){u=segment;z=b-.6}
  if(bridge){
   if(i)u=segment
   if(key==='launch'||job.group==='before'||key==='reopen'){y=.45;z=b+1.2}
   else if(key==='cross'||key==='panel'){y=4.62;z=b*.74}
   else y=4.95
  }
  if(high&&!demo&&i&&['bar','post','column','shutter','inspect','beam','girder','torque','plumb','pour','deck','floor'].includes(key)){
   box(u+.4,z,y-.24,5,1.65,.17,steel)
   for(const q of [-1,1]){box(u+.4+q*2,z,(i-1)*h,.12,.12,y-(i-1)*h,steel)
    rod([u+.4+q*2,z+.81,y],[u+.4+q*2,z+.81,y+1],gold,.07)}
   rod([u-1.6,z+.81,y+1],[u+2.4,z+.81,y+1],gold,.07)
  }
  if(shield&&i){u-=1.7;box(u,0,.35,6,2,.2,steel)}
  if(haul||hoe||surf||k==='spray'){
   const tracked=hoe||k==='mill',upper=demo&&i&&!haul
   const U=haul?(v-.5)*L:upper?X*.55:surf&&k==='roller'?segment+step*.42*Math.sin(3*Math.PI*v-1.57):X
   const V=haul?b+2:upper?0:hoe?-1:0
   const E=upper?(i-1)*h+.36:bridge&&!haul?5:bridge?.45:.28
   z=V+2.1;u=U-.8;y=E
   if(hoe||haul)u=U-3.6
   box(U,V,E+.45,3.6,1.95,.52,navy)
   for(const side of [-1,1]){
    if(tracked){
     box(U,V+side*.83,E,3.9,.48,.75,navy)
     for(let j=0;j<16;j++)box(U-1.85+.245*j,V+side*1.08,E,.09,.12,.72,'#43494c')
    }
    else for(const dir of [-1,1]){
     const axle=U+dir*1.3
     if(k==='roller')box(axle,V,E,1.2,2,.83,steel)
     ring(axle,V+side*1.04,E+.53,.43,k==='roller'?concrete:navy,false,1,.28)
     rod([axle,V+side*1.06,E+.53],[axle+.33*Math.cos(theta),V+side*1.06,E+.53+.33*beat],lit,.08)
    }
   }
   box(U-.7,V,E+.96,1.7,1.8,1.18,haul?lit:gold)
   box(U,V,E+2.32,.22,.22,.17,Math.cos(theta)>0?'#ffdb82':'#f58312')
   for(let n=0;n<5;n++)box(U-1.4+.15*n,V+.93,E+1.08,.075,.07,.28,navy)
   box(U-.68,V,E+1.5,1.74,1.83,.55,navy);box(U-.7,V,E+2.1,1.92,2,.14,gold)
   if(hoe){
    if(k==='rig'){
     box(U+1,V,E,.35,.38,10,steel);box(U+1.35,V,E+3+beat*2,.6,.6,1.6,gold)
     rod([U+1.35,V,E],[U+1.35,V,E+3+beat*2],navy,.23)
    }else{
     const elbow:V=[U+1.75,V,E+3.8+beat*.72],tip:V=[U+3+beat*.6,V,E+(upper?2.4:.65)+Math.cos(theta)*.48]
     rod([U,V,E+1.4],elbow,gold,.46);rod(elbow,tip,gold,.33)
     rod([U+.4,V+.2,E+1],elbow,navy,.11)
     if(k==='crusher')for(const side of [-1,1])rod(tip,[tip[0]+side*(.3+beat*.2),V,tip[2]-.74],rust,.22)
     else box(tip[0],V,tip[2]-.36,.95,1,.55,steel)
    }
   }else if(haul)box(U+1.86,V,E+.8,3.5,2.2,1.4,blue)
   else{
    box(U+1,V,E+.86,1.8,2,.68,gold)
    if(k==='paver'||k==='mill')box(U-1.92,V,E+.1,.72,3.8,.34,steel)
    if(k==='spray'||k==='sweep')for(let j=-6;j<=6;j++)rod([U+1,V,E+1],[U+2,V+j*.44,E+.06],k==='spray'?'#53aeec':steel,.08)
   }
  }
  if(job.lift||k==='pump'){
   const Cx=bridge||hall&&i?segment-2:shield?(key==='mount'?-a:a):a+1.4,Cz=-b-1.7
   const target:V=[bridge||hall&&i?segment:shield?Cx:X,0,Y]
   if(key==='portal'||key==='post'||key==='column')target[2]+=1
   const T=Math.max(9,Y+7),mix=(1-Math.cos(v*Math.PI))/2
   const start=Math.atan2(1,-4),end=Math.atan2(target[1]-Cz,target[0]-Cx),rot=start+(end-start)*mix
   const R=4*(1-mix)+Math.hypot(target[0]-Cx,target[1]-Cz)*mix
   const X1=Cx+R*Math.cos(rot),Z1=Cz+R*Math.sin(rot)
   const yellow=k==='pump'?orange:gold
   box(Cx,Cz,0,4.6,2.4,1,navy);box(Cx,Cz,1,2,1.8,1.25,yellow)
   if(k!=='tower'){
    box(Cx+1.55,Cz,1,1.2,2,1.2,lit);box(Cx+1.55,Cz,1.5,1.24,2.06,.5,navy)
    for(const dir of [-1,1])for(const e of [-1,1]){
     rod([Cx+dir,Cz,.7],[Cx+dir*2,Cz+e*2,.44],yellow,.2)
     box(Cx+dir*2,Cz+e*2,.1,.48,.48,.45,steel)
    }
   }
   box(Cx,Cz,2.32,.22,.22,.17,Math.cos(theta)>0?'#ffdb82':'#f58312')
   if(k==='tower'){
    for(const dx of [-.45,.45])rod([Cx+dx,Cz,0],[Cx+dx,Cz,T],gold,.2)
    for(let k=1;k<T;k++)rod([Cx+.45*(k%2?1:-1),Cz,k-1],[Cx-.45*(k%2?1:-1),Cz,k],gold,.15)
    rod([Cx-3*Math.cos(rot),Cz-3*Math.sin(rot),T],[X1+2*Math.cos(rot),Z1+2*Math.sin(rot),T],gold,.55)
   }else{
    rod([Cx,Cz,2],[(Cx+X1)/2,Cz,T+1],navy,.64)
    rod([Cx,Cz+.11,2],[(Cx+X1)/2,Cz+.11,T+1],yellow,.51)
    rod([Cx+.67,Cz+.2,1.6],[(Cx+X1)/2,Cz+.2,T-1.3],lit,.14)
    for(let ix=-1;ix<=1;ix++)for(const f of [-1,1])ring(Cx+ix*1.56,Cz+1.2*f,.5,.41,navy,false,1,.26)
    rod([(Cx+X1)/2,Cz,T+1],[X1,Z1,T],yellow,.38)
   }
   if(k==='pump'){
    rod([X1,Z1,T],[X,Z,Y+1],navy,.18)
   }else{
    const H=1+(target[2]-1)*mix+4.5*Math.sin(Math.PI*v),span=key==='truss'?d:key==='launch'?step:Math.min(l*.7,5)
    const dir=key==='truss'?Math.PI/2:0,tilt=Math.atan2(x.offset,x.L)*Math.sin(Math.PI*v)
    const at=(t:number,h=0):V=>[X1+span*t*Math.cos(dir),Z1+span*t*Math.sin(dir),H+span*t*tilt+h]
    rod([X1,Z1,T],[X1,Z1,H+2],navy,.08)
    for(const n of [-.34,.34])rod([X1,Z1,H+2],at(n),navy,.08)
    if(key==='launch'){
     const corner=(t:number,z:number,h:number):V=>{const [u,v,y]=at(t,h);return [u,v+z,y]}
     face([at(-.5,-.38),at(.5,-.38),at(.5,.38),at(-.5,.38)],'#215279')
     for(const e of [-.38,.38])face([corner(-.5,-.33,e),corner(.5,-.33,e),corner(.5,.33,e),corner(-.5,.33,e)],e>0?'#a9bdca':'#376381',navy,.7)
     for(let n=-5;n<=5;n++)rod(corner(n*.1,.12,-.38),corner(n*.1,.12,.38),Math.abs(n)===5?gold:'#7993a2',.09)
     for(const n of [-.34,.34])rod(corner(n,.3,-.42),corner(n,.3,.47),gold,.2)
    }else rod(at(-.5),at(.5),timber?wood:blue,.42)
    if(key==='truss')for(let n=0;n<10;n++)rod(at(n/10-.5,n%2),at(n/10-.4,1-n%2),navy,.17)
   }
  }
  if(k==='float'){
   ring(u+.7,z,y+.11,.62,steel)
   rod([u,z,y+1],[u+.7,z,y+.1],navy,.11)
   rod([u+.7,z,y+.1],[u+.7+.6*beat,z+.6*Math.cos(theta),y+.1],steel,.17)
  }
  if(k==='survey'){
   for(let n=0;n<3;n++)rod([u+1,z,y+1.3],[u+1+.5*Math.cos(n*2),z+.5*Math.sin(n*2),y],gold,.1)
   box(u+1,z,y+1.3,.32,.34,.35,teal)
  }
  if(k==='inject'||k==='erector'){
   rod([u-1,z,y],[u+1,z+Math.cos(theta),y+1.8+beat],gold,.22)
  }
  if(hall&&job.group==='cycle'){box(u,z,y-.25,5,2,.2,steel);box(u,z,0,.4,.5,y-.25,steel)}
  const signal=job.lift||hoe||haul||k==='roller',rake=['paver','sweep','float','stripe'].includes(k),low=['tie','test','hammer','wrench'].includes(k)||rake
  const walk=Math.max(0,1-v*5,v*5-4),stride=walk*.38*Math.sin(theta*2)
  u-=walk*1.6
  ring(u,z,y+.09,1.8,orange,false,1,.08)
  for(const side of [-1,1]){
   const U=u+(side===1?0:1.24),V=z+(side===1?0:off*.65),K=y+.88
   const lean=low?.32+.09*beat:0,sh:V=[U+lean,V,K+.5-lean]
   for(const leg of [-1,1])rod([U,V,K],[U+stride*leg,V+leg*.19,y+.08],navy,.17)
   box(sh[0],V,sh[2]-.53,.55,.5,.68,side===1?orange:gold)
   box(sh[0],V,sh[2]-.25,.56,.51,.1,lit)
   box(sh[0],V,sh[2]+.06,.31,.31,.23,'#b47b53')
   box(sh[0],V,sh[2]+.29,.46,.46,.21,side===1?gold:lit)
   box(sh[0]+.05,V,sh[2]+.28,.55,.49,.058,side===1?gold:lit)
   for(const f of [-1,1])box(sh[0]+f*.16,V+.257,sh[2]-.35,.062,.036,.42,lit)
   const hand:V=[sh[0]+.47+(rake?.2*beat:0),V+.17,sh[2]+(signal?.28+.34*beat:low?-.35+.23*beat:.12*beat)]
   rod(sh,hand,navy,.15);rod(sh,[sh[0]+.32,V-.24,sh[2]-.32],navy,.14)
   if(k==='pump')rod(hand,[X,Z,Y+1],navy,.13)
   else if(k==='tie'||k==='drill'||k==='test'){
    box(hand[0],hand[1],hand[2]-.12,.26,.15,.19,k==='test'?lit:gold)
    rod(hand,[hand[0]+.3,hand[1],hand[2]-(k==='drill'?.06:.53)],navy,.08)
   }else if(k==='saw')ring(hand[0],hand[1],hand[2]-.19,.2,steel,true)
   else if(signal)rod(hand,[hand[0]+.15,V+.17,hand[2]+.42],orange,.14)
   else{
    const tip:V=[hand[0]+(rake?.7:.24),hand[1],rake?y+.1:hand[2]-.26]
    rod(hand,tip,steel,.11);rod(tip,[tip[0],tip[1]+(rake?.84:.23),tip[2]],navy,.13)
   }
  }
  tags.push({text:(jp?job.e.ja:job.e.en),at:pt([u,z,y+2.5])})
 }
 if(!gpu)raster(c,queue,A,B,C,D,scale,dpr,sun,Math.max(36,L*.67,R*.67))
 gpu?.render()
 const label=()=>{
 c.font='600 12px system-ui'
 const point=(canvas as any).pointer

 tags.filter(({at:[u,v]})=>follow||point&&Math.hypot(point[0]-u,point[1]-v)<60).slice(0,1).forEach(({text,at:[u,v]},i)=>{
  const len=c.measureText(text).width+18,V=Math.max(32,Math.min(H-30,v-35-i*30)),U=Math.max(5,Math.min(W-len-5,u+18))
  c.strokeStyle=navy;c.lineWidth=1;c.beginPath();c.moveTo(u,v);c.lineTo(U+8,V+11);c.stroke()
  c.fillStyle=navy;c.beginPath();c.roundRect(U,V,len,23,5);c.fill()
  c.fillStyle='white';c.fillText(text,U+9,V+16)
 })
 }
 const still=gpu?null:c.getImageData(0,0,canvas.width,canvas.height)
 ;(canvas as any).refreshTag=()=>{if(still)c.putImageData(still,0,0);else c.clearRect(0,0,W,H);label()}
 label()
}
