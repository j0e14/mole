// Orthographic fall-back for devices without WebGL2. Linear interpolation of
// screen depth and height, even-odd coverage for parcel outlines. Metres.
import type {skyAt} from './light.ts'
type Pt=[number,number]&{xyz:[number,number,number]}
type Face={p:Pt[],color:string,edge:string,width:number,z:number}
type Sample=[number,number,number,number,number]
export function raster(c:CanvasRenderingContext2D,queue:Face[],A:number,B:number,C:number,D:number,scale:number,dpr:number,light:ReturnType<typeof skyAt>,span:number){
 const w=c.canvas.width,h=c.canvas.height,im=c.createImageData(w,h),buf=im.data
 const zbuf=new Float32Array(w*h).fill(-1e5)
 const N=768,shadow=new Float32Array(N*N).fill(-1e5),s=N/(2*span)
 const sx=.78/light.alt,sz=-.62/light.alt,night=light.night,warm=light.warm
 new Uint32Array(buf.buffer).fill(night?0xff463324:0xffcac7bc)
 const alpha:Face[]=[]
 function paint(f:Face,casting:boolean,transparent=false){
  let color=f.color||f.edge
  const opacity=color.length===9?parseInt(color.slice(-2),16)/255:1
  if(opacity<1&&!transparent){if(!casting)alpha.push(f);return}
  const rgb=parseInt(color.slice(1,7),16),red=rgb>>16,green=(rgb>>8)&255,blue=rgb&255
  const pts:Sample[]=[]
  for(const p of f.p){
   const [x,y,z]=p.xyz,X=N/2+s*(x+sx*y),Z=N/2+s*(z+sz*y)
   pts.push(casting?[X,Z,y,0,0]:[p[0]*dpr,p[1]*dpr,(x*B+z*A)*D+y*C,X,Z])
  }
  if(pts.length<2)return
  if(pts.length===2){
   const a=pts[0],b=pts[1],x=b[0]-a[0],y=b[1]-a[1],k=Math.max(.49,f.width*(casting?s/scale:dpr)*.5)/Math.max(.001,Math.hypot(x,y))
   pts.push([...b],[...a])
   for(let j=0;j<4;j++){pts[j][0]+=y*k*(j<2?1:-1);pts[j][1]-=x*k*(j<2?1:-1)}
  }
  const W=casting?N:w,H=casting?N:h
  let y0=H,y1=0,x0=W,x1=0
  for(const p of pts){y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0])}
  if(y1<0||x1<0||y0>=H||x0>=W)return
  const flat=f.p.every(p=>p.xyz[1]===f.p[0].xyz[1]),baseY=f.p[0].xyz[1]
  const near=flat&&baseY<.35,glow=red>193&&green>155&&blue>83&&blue<179&&red-blue>62
  const amber=red>199&&green>80&&blue<90
  const fog=Math.min(.62,Math.max(0,(-f.z-6)/65))
  const [ax,ay,az]=f.p[0].xyz,refY=ay-((ax*B+az*A)*D+ay*C)*C
  const sides:Sample[]=[]
  for(let y=Math.max(0,Math.ceil(y0-.5)),stop=Math.min(H,Math.ceil(y1-.5));y<stop;y++){
   let m=0
   for(let j=0;j<pts.length;j++){
    const a=pts[j],b=pts[(j+1)%pts.length]
    if((a[1]>y+.5)===(b[1]>y+.5))continue
    const k=(y+.5-a[1])/(b[1]-a[1]),side=sides[m]??(sides[m]=[0,0,0,0,0])
    for(let l=0;l<5;l++)side[l]=a[l]+k*(b[l]-a[l])
    let p=m++
    while(p>0&&sides[p-1][0]>side[0]){sides[p]=sides[p-1];p--}
    sides[p]=side
   }
   for(let j=0;j+1<m;j+=2){
    const a=sides[j],b=sides[j+1],i0=Math.max(0,Math.ceil(a[0]-.5)),i1=Math.min(W,Math.ceil(b[0]-.5))
    if(i0>=i1)continue
    const k=1/(b[0]-a[0]),step=(b[2]-a[2])*k,ds=(b[3]-a[3])*k,dt=(b[4]-a[4])*k
    let d=a[2]+(i0+.5-a[0])*step,u=a[3]+(i0+.5-a[0])*ds,v=a[4]+(i0+.5-a[0])*dt
    if(casting){
     for(let i=y*W+i0,e=y*W+i1;i<e;i++,d+=step)if(d>shadow[i])shadow[i]=d
     continue
    }
    for(let x=i0,i=y*W+i0;x<i1;x++,i++,d+=step,u+=ds,v+=dt){
     if(d<zbuf[i]-.0001)continue
     if(!transparent)zbuf[i]=d
     const elev=flat?baseY:d*C-((y+.5)/dpr-f.p[0][1])*D/scale+refY
     const q=(v|0)*N+(u|0)
     const shaded=u>0&&v>0&&u<N&&v<N&&shadow[q]>elev+(flat?.055:.24)
     const grain=near?((Math.imul(i^i>>>9,0x9e3779b9)>>>24)/255-.5)*.084+.013*Math.sin(.14*u+.24*v+Math.sin(.3*v))+.009*Math.sin(.33*u-.24*v):0
     const pool=night?Math.max(0,1-Math.hypot((u+N)%135-67,(v+N)%145-72)/68):0
     const intensity=glow?1:night?(shaded?.36:.51)+pool*.31:shaded?.63:flat?1.1:.98
     const g=(intensity+grain)*(1-fog)
     const t=i*4,remain=1-opacity
     buf[t]=buf[t]*remain+opacity*(red*(g+(amber?.23:glow?0:night?-.07:shaded?-.055:warm*.09))+(night?36:190)*fog)
     buf[t+1]=buf[t+1]*remain+opacity*(green*g+(night?51:203)*fog)
     buf[t+2]=buf[t+2]*remain+opacity*(blue*(g+(glow?0:night?.14:shaded?.075:-warm*.15))+(night?70:210)*fog)
    }
   }
  }
 }
 for(const f of queue)paint(f,true)
 for(const f of queue)paint(f,false)
 for(const f of alpha.sort((a,b)=>a.z-b.z))paint(f,false,true)
 c.putImageData(im,0,0)
}
