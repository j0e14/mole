type V=[number,number,number]
export type Draw={
 box:(x:number,z:number,y:number,l:number,d:number,h:number,col:string)=>void,
 pad:(x:number,z:number,y:number,l:number,d:number,col:string)=>void,
 rod:(a:V,b:V,col:string,d?:number)=>void,face:(v:V[],col:string,edge?:string,width?:number)=>void
}
const ivory='#f0ede3',iron='#3e494e',rail='#889294',amber='#f3ae25',black='#222931',aqua='#147572'
function random(i:number){const v=Math.sin(i*136.243+45)*17352;return v-Math.floor(v)}
export function facade({box,rod,pad}:Draw,u:number,v:number,l:number,d:number,h:number,id:number,night:boolean,detail=true){
 const style=Math.abs(Math.floor(id))%5
 const wall=['#c4b7a4','#dedbd0','#aba8a3','#bba08b','#cfcdc4'][style]
 const n=Math.max(1,Math.round(h/[3,3.6,2.9,3.25,3.1][style])),s=h/n
 box(u,v,0,l,d,h,wall)
 for(const side of [-1,1])for(const axis of [0,1]){
  const len=axis?d:l,out=axis?l:d,cols=Math.max(2,Math.floor(len/(style===2?1.55:2.25))),dx=len/cols
  const run=(offset:number,y:number,width:number,thick:number,height:number,col:string,extra=0)=>{
   const a=side*(out/2+extra)
   box(u+(axis?a:offset),v+(axis?offset:a),y,axis?thick:width,axis?width:thick,height,col)
  }
  for(let f=0;f<n;f++){
   const Y=f*s
   const windows=Math.min(s*.56,1.9),ledge=Y+s*.24
   const balcony=style===0&&f%2===1&&!axis
   if(!detail&&f%2){
    run(0,ledge,len*.91,.06,windows,night&&random(id+f+side)>.83?'#ffdd9d':'#5d7079')
    for(let k=1;k<cols;k++)run(k*dx-len/2,ledge,.19,.1,windows,wall,.01)
    continue
   }
   run(0,ledge,len*.94,.05,windows,'#303e42')
   for(let k=0;k<cols;k++){
    const pos=(k+.5)*dx-len/2,r=random(id+17*f+23*k+axis+side)
    const c=night&&r>.55?r>.76?'#ffda93':'#fcca79':r>.7?'#75878d':r>.4?'#4b626c':'#344853'
    run(pos,ledge+.06,dx*(style===2?.94:.73),.05,windows-.1,c,.042)
    if(detail&&r>.55)run(pos,ledge+windows*.72,dx*.73,.06,windows*.24,'#9baba9',.068)
    if(style!==2)run(pos-dx*.46,ledge,dx*.2,.11,windows+.06,wall,.06)
   }
   if(balcony){
    run(0,Y+.05,len*.86,1,.16,ivory,.4)
    run(0,Y+1,len*.86,.09,.09,iron,.9)
    for(let j=-len*.42;j<len*.43;j+=.75)run(j,Y+.2,.052,.07,.82,rail,.9)
   }else if(detail)run(0,Y+.03,len+.08,.16,.12,style===3?iron:ivory)
  }
  run(0,h,len+.15,.16,.35,ivory)
  if(!axis&&style===3)run(0,2.25,len+.06,.72,.55,aqua,.36)
 }
 pad(u,v,h+.01,l-.2,d-.2,'#717b80')
 for(let i=0;i<1+style%3;i++){
  const a=u+l*(i*.17-.22),b=v-d*.17
  box(a,b,h,.98,1.4,.82,'#cdd1c9')
  box(a,b,h+.81,.73,.9,.05,iron)
  for(let j=-2;j<=2;j++)rod([a-.36,b+.17*j,h+.88],[a+.36,b+.17*j,h+.88],rail,.055)
 }
 if(style===1||style===4){
  box(u+.16*l,v+.16*d,h,l*.31,d*.29,1.75,'#c4bfb4')
  box(u+.16*l,v+.16*d,h+1.75,l*.33,d*.31,.15,iron)
 }else if(style===3){
  for(const a of [-.6,.6])box(u+a,v+1,h,.12,.14,1.1,iron)
  box(u,v+1,h+1,1.74,1.7,1.38,'#e1d7c3')
  for(let k=0;k<4;k++)box(u,v+1,h+1+k*.44,1.8,1.78,.06,rail)
 }
}
function disk({face}:Draw,u:number,v:number,y:number,r:number,col:string){
 face(Array.from({length:12},(_,k)=>[u+r*Math.cos(k*.524),v+r*Math.sin(k*.524),y] as V),col)
}
export function tree(g:Draw,x:number,z:number,h:number){
 const {rod,face}=g
 rod([x,z,0],[x,z,h],'#5c5342',.21)
 for(let cl=0;cl<3;cl++){
  const a=x+(cl===0?0:cl===1?-.2:.22)*h,b=z+(cl===0?0:cl===1?.12:-.05)*h
  const y=cl===0?h:h*.86,rad=h*(cl===0?.32:.235)
  for(let k=0;k<8;k++){
   const v=(q:number):V=>[a+Math.cos(q*.7854)*rad,b+Math.sin(q*.7854)*rad,y+Math.sin(q*14)*.15]
   face([v(k),v(k+1),[a-.14,b,y+rad*1.42]],['#648253','#7a8d51','#526d47'][k%3])
   face([v(k+1),v(k),[a,b,y-rad]],'#405943')
  }
 }
}
export function streets(g:Draw,L:number,R:number,night:boolean,t:number,isBridge:boolean,rcZ:number,houseX:number,inView:(u:number,v:number,h:number)=>boolean){
 const {box,rod,pad}=g
 pad(0,0,-.08,L+200,R+200,'#acb1aa')
 const X=L/2,Z=R/2
 for(const side of [-1,1]){
  // Fit the illustration to the clearance, never displace the model receptors.
  const narrow=side<0&&-rcZ-Z<12,local=side<0&&-houseX-X<12
  const rz=narrow?1.34:3.5,rx=local?1.4:3.5
  const z=side*(Z+(narrow?1.35:2)+rz),cx=side*(X+(local?1.3:2)+rx)
  pad(0,z,-.02,L+140,2*rz,'#464e54')
  pad(cx,0,-.02,rx*2,R+130,'#464e54')
  for(const e of [1,-1]){
   const r=z+side*rz*e,sz=narrow?.64:1,sl=local?.62:1
   box(0,r+side*e*sz,0,L+2,sz*2,.095,'#babbb3')
   box(0,r,.015,L+2,.15,.16,'#e6e3d6')
   box(cx+side*(rx+sl)*e,0,0,sl*2,R+2,.095,'#bebfb8')
   box(cx+side*rx*e,0,.015,.15,R+2,.16,'#d8d6c9')
   pad(0,z+(rz-.25)*e,.01,L-1,.1,ivory)
   pad(cx+(rx-.25)*e,0,.01,.12,R-1,ivory)
   for(let k=-3;k<=3;k++){
    if(!narrow||Math.abs(k)<2)pad(e*(X+.5),z+k*.75,.02,1.55,.37,ivory)
    if(!local||Math.abs(k)<2)pad(cx+k*.75,e*(Z+.5),.02,.37,1.55,ivory)
   }
  }
  if(!narrow)for(let x=-X+2;x<X;x+=3.8)pad(x,z,.012,1.85,.12,ivory)
  if(!local)for(let y=-Z+2;y<Z;y+=3.8)pad(cx,y,.012,.12,1.85,ivory)
  for(let x=-X+2;x<X;x+=2.3)pad(x,side*(Z+1),.099,.035,1.85,'#818782')
  for(let x=-X+3;x<X;x+=10){
   const v=z+side*(rz+.88)
   if(side<0&&Math.abs(x-4)<6&&Math.abs(v-rcZ)<5)continue
   box(x,v,.09,3.6,1.6,.23,'#738259');tree(g,x,v,2.6+random(x)*1.5)
   const u=x+2.3
   rod([u,v,0],[u,v,5],iron,.12);rod([u,v,5],[u,v-side*1.75,5.4],iron,.13)
   box(u,v-side*1.7,5.22,.4,1,.2,night?'#ffda88':iron)
   disk(g,x,z+.8,.025,.43,black);disk(g,x,z+.8,.027,.34,'#697174')
  }
  for(let k=0;k<3;k++){
   const u=side*((t*.35+14*k+1)%(L+14)-X-7),v=z-(narrow?0:1.5)*side
   box(u,v,.21,3.9,1.75,.86,[ivory,'#86745f','#3d5263'][k])
   box(u,v,1,2.42,1.63,.49,iron);box(u,v,1.49,2.03,1.67,.1,ivory)
   for(const h of [-1,1]){
    box(u+1.2*h,v,.08,.58,1.8,.55,black)
    box(u+side*1.96,v+h*.58,.57,.05,.3,.14,night?'#ffdda2':ivory)
   }
   const U=u*.64,V=side*(Z+(narrow?.78:1.2)),step=.26*Math.sin(t*.3+k)
   for(const f of [-1,1]){
    rod([U,V,1],[U+f*step,V+f*.12,.1],black,.16)
    rod([U,V,1.42],[U-f*step,V+f*.3,.94],iron,.12)
   }
   box(U,V,.92,.39,.49,.66,['#3c6278','#914d3d','#73685c'][k])
   box(U,V,1.56,.32,.3,.36,'#ac8062');box(U,V,1.84,.34,.32,.13,black)
  }
  for(let k=-5;k<=5;k++){
   const u=11*k+side*2
   if(isBridge&&Math.abs(u)<X-5){
    pad(u,side*(Z+22),-.044,11,22,'#768961')
    for(let i=0;i<3;i++)tree(g,u+3*i,side*(Z+13+random(k+i)*6),2.8+random(k*3+i)*2.3)
    continue
   }
   const v=side*(Z+(side>0?31:17)),height=side>0?5:7+Math.floor(random(k+8)*4)*3
   if((Math.abs(u-4)>8.5||Math.abs(v-rcZ)>7.2)&&Math.abs(u)<X+2&&inView(u,v,height))facade(g,u,v,9,8,height,k+9,night,false)
   if(side<0&&inView(u+1,v-12,11+random(k+17)*16))facade(g,u+1,v-12,10,9,11+random(k+17)*16,k+5,night,false)
  }
  for(let k=-3;k<=3;k++){
   if(Math.abs(k*11)>Z+6)continue
   const y=side>0?6:9+random(9*k)*8
   if((Math.abs(side*(X+17)-houseX)>8||Math.abs(k*11-4)>7.5)&&inView(side*(X+17),k*11,y))facade(g,side*(X+17),k*11,9,9,y,k+6,night,false)
  }
 }
}
export function yardArt(g:Draw,L:number,R:number,lot:[number,number][],night:boolean,bridge:boolean){
 const {box,rod,face,pad}=g,X=L/2,Z=R/2
 const polygon:V[]=lot.length?lot.map(([x,z])=>[x,z,0]):[[-X,-Z,0],[X,-Z,0],[X,Z,0],[-X,Z,0]]
 face(polygon,'#b09878')
 if(!bridge){
  for(let j=0;j<60;j++)for(const v of [-1,1]){
   const z=-Z+1.2+j*.34
   if(z>Z)break
   const x=-X+3.6+v*.89+.46*Math.sin(z*.4)
   pad(x,z,.029,.34,.19,'#836e54')
  }
  for(let k=0;k<85;k++)pad((random(k)-.5)*L*.9,(random(k+132)-.5)*R*.85,.013,.08+random(k)*.46,.14,'#9a8366')
 }
 for(let i=0;i<polygon.length;i++){
  const [x,z]=polygon[i],[u,v]=polygon[(i+1)%polygon.length]
  const n=Math.ceil(Math.hypot(u-x,v-z)/2.4)
  for(let j=0;j<n;j++){
   const at=(f:number,h:number):V=>[x+(u-x)*(j+f)/n,z+(v-z)*(j+f)/n,h]
   if(Math.abs(at(.5,0)[0])<3&&z>Z-.1&&v>Z-.1)continue
   if(bridge&&Math.abs(at(.5,0)[0])<X-8)continue
   rod(at(0,0),at(0,1.78),iron,.105);rod(at(0,1.7),at(1,1.7),rail,.085)
   face([at(0,.1),at(1,.1),at(1,1.66),at(0,1.66)],'#45626945')
   rod(at(0,.11),at(1,.11),aqua,.19)
   for(let k=1;k<=4;k++)rod(at(k/5,.16),at(k/5,1.67),rail,.025)
   rod(at(0,.9),at(1,.9),rail,.03)
  }
 }
 if(bridge)return
 for(const s of [-1,1]){
  box(3.5*s,Z,.1,.38,.4,2.65,ivory)
  for(let j=0;j<5;j++)box(3.5*s,Z,.16+j*.5,.4,.42,.18,iron)
  box(3.5*s,Z,2.75,.31,.31,.24,amber)
 }
 const U=-X+4,V=-Z+2.3
 box(U,V,0,6,2.9,2.65,'#d8d6c9')
 box(U,V,2.65,6.27,3.05,.18,iron);box(U,V+1.46,1.85,6,.07,.21,aqua)
 box(U+1.98,V+1.48,.06,.88,.13,2,'#586a71')
 for(let i=0;i<3;i++)box(U-2.3+i*1.24,V+1.5,.9,1.04,.13,.86,night?'#ffdfaa':'#435e66')
 for(let i=0;i<2;i++){
  box(U+4+i*1.45,V,0,1.25,1.35,2.3,aqua)
  box(U+4+i*1.45,V,2.3,1.31,1.4,.25,ivory)
  box(U+4+i*1.45,V+.68,.16,.87,.05,1.97,'#5c9690')
 }
 box(U-1,V+3,.1,2.1,1.25,1.22,amber)
 for(let k=0;k<7;k++)box(U-1.83+.13*k,V+3.63,.3,.08,.08,.83,iron)
 const k=X-4
 for(let j=0;j<6;j++){
  box(k,Z-3,.13+j*.18,5,1.5,.15,j%2?'#966641':'#ca945d')
  rod([k-2.8,Z-5+j*.28,.19],[k+2.7,Z-5+j*.28,.19],iron,.24)
  rod([-X+1.5,Z-4+j*.35,.23],[-X+7.4,Z-4+j*.35,.23],'#863d2c',.32)
 }
 for(let j=0;j<4;j++)for(const side of [-1,1]){
  const b=side*(X-1.5),z=Z-1.6-j*2.5
  box(b,z,0,.49,.49,.09,black);box(b,z,.09,.23,.23,.53,'#ea6025');box(b,z,.39,.25,.25,.1,ivory)
 }
}
