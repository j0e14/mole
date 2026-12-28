import {SunPass,vertex,fragment} from './light.ts'
import * as T from 'three'
// Shared vertices, opaque then back-to-front transparent indices. The orthographic camera is
// shared with the Canvas annotations so target points stay registered.
type P=[number,number]&{xyz?:number[]}
const colors=new Map<string,number[]>()
function rgba(css:string){
 let known=colors.get(css)
 if(known)return known
 const col=new T.Color(css.startsWith('rgba')?'#182c42':css.slice(0,7)).convertLinearToSRGB()
 known=[col.r,col.g,col.b,css.startsWith('rgba')?Number(css.split(',')[3].slice(0,-1)):css.length===9?parseInt(css.slice(7),16)/255:1]
 colors.set(css,known)
 return known
}
// Horizontal parcel polygons and roofs use world X/Z even when seen edge-on.
export function triangulate(pts:P[]){
 const contour=pts.map(p=>new T.Vector2(p.xyz![0],p.xyz![2]))
 return T.ShapeUtils.triangulateShape(contour,[])
}
export function drawOrder(pos:Float32Array,tint:Float32Array,count:number,index:Uint32Array,dx:number,dy:number,dz:number){
 const alpha:number[]=[]
 let n=0
 const append=(i:number)=>{index[n++]=i;index[n++]=i+1;index[n++]=i+2}
 for(let i=0;i<count;i+=3){
  if(tint[4*i+3]>=1)append(i)
  else if(tint[4*i+3]>0)alpha.push(i)
 }
 const opaque=n
 const depth=(i:number)=>{
  const j=3*i
  return dx*(pos[j]+pos[j+3]+pos[j+6])+dy*(pos[j+1]+pos[j+4]+pos[j+7])+dz*(pos[j+2]+pos[j+5]+pos[j+8])
 }
 alpha.sort((a,b)=>depth(a)-depth(b)).forEach(append)
 return {opaque,total:n}
}
export class CityGPU{
 renderer:T.WebGLRenderer
 camera=new T.OrthographicCamera(-1,1,1,-1,.1,2400)
 scene=new T.Scene()
 geometry=new T.BufferGeometry()
 sun=new SunPass()
 material=new T.ShaderMaterial({uniforms:this.sun.uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,transparent:false,depthWrite:true,forceSinglePass:true,depthFunc:T.LessEqualDepth})
 glass=Object.assign(this.material.clone(),{uniforms:this.sun.uniforms,transparent:true,depthWrite:false,forceSinglePass:true})
 mesh=new T.Mesh(this.geometry,[this.material,this.glass])
 count=0
 pos=new Float32Array(180000*3)
 tint=new Float32Array(180000*4)
 A=1;B=0;C=1;D=0;scale=1
 constructor(canvas:HTMLCanvasElement){
 this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false})
 this.renderer.setClearColor(0xe6ecf2)
 this.mesh.frustumCulled=false;this.scene.add(this.mesh);this.bind()
 }
 bind(){
 this.geometry.setIndex(new T.BufferAttribute(new Uint32Array(this.pos.length/3),1).setUsage(T.DynamicDrawUsage))
 this.geometry.setAttribute('position',new T.BufferAttribute(this.pos,3).setUsage(T.DynamicDrawUsage))
 this.geometry.setAttribute('tint',new T.BufferAttribute(this.tint,4).setUsage(T.DynamicDrawUsage))
 }
 begin(width:number,height:number,dpr:number,scale:number,A:number,B:number,C:number,D:number,panX:number,panY:number){
 this.count=0;Object.assign(this,{A,B,C,D,scale})
 const c=this.camera
 c.left=(-width/2-panX)/scale;c.right=(width/2-panX)/scale
 c.top=(height*.55+panY)/scale;c.bottom=c.top-height/scale
 c.position.set(B*D*1100,C*1100,A*D*1100);c.lookAt(0,0,0);c.updateProjectionMatrix()
 const cn=this.renderer.domElement
 const w=Math.round(width*dpr),h=Math.round(height*dpr)
 if(cn.width!==w||cn.height!==h)this.renderer.setSize(w,h,false)
 }
 vertex(p:P,c:number[],u=0,v=0,depth=0){
 const [a,h,b]=p.xyz!,k=this.count++,i=k*3
 this.pos[i]=a+(u*this.A+v*this.B*this.C)/this.scale+depth*this.B*this.D
 this.pos[i+1]=h-v*this.D/this.scale+depth*this.C
 this.pos[i+2]=b+(-u*this.B+v*this.A*this.C)/this.scale+depth*this.A*this.D
 this.tint.set(c,k*4)
 }
 add(pts:P[],color:string,stroke:string,size:number){
 if(!pts.length||!pts.every(p=>p.xyz))return false
 if((this.count+pts.length*10)*3>=this.pos.length){
 const p=this.pos,t=this.tint;this.pos=new Float32Array(2*p.length);this.tint=new Float32Array(2*t.length)
 this.pos.set(p);this.tint.set(t);this.geometry.dispose();this.bind()
 }
 if(color){
 const layer=pts.every(p=>p.xyz![1]===0)?(color==='#d5c8ad'||color==='#dacba9'?.012:color.startsWith('#e34429')||color.startsWith('#ffad35')||color.startsWith('#ffe375')?.09:color==='#edf3f8'||color==='#e4eaf0'?.018:color==='#89775642'?.022:0):color.startsWith('rgba')?.006:0
 const c=rgba(color)
 if(pts.length>4&&pts.every(p=>p.xyz![1]===pts[0].xyz![1])){
 for(const face of triangulate(pts))for(const j of face)this.vertex(pts[j],c,0,0,layer)
 }else for(let j=1;j<pts.length-1;j++){
 this.vertex(pts[0],c,0,0,layer);this.vertex(pts[j],c,0,0,layer);this.vertex(pts[j+1],c,0,0,layer)
 }
 }
 if(stroke){
 const c=rgba(stroke)
 for(let i=1;i<pts.length+(color?1:0);i++){
 const a=pts[i-1],b=pts[i%pts.length],dx=b[0]-a[0],dy=b[1]-a[1],fac=size*.5/Math.max(.001,Math.hypot(dx,dy)),u=-dy*fac,v=dx*fac
 this.vertex(a,c,u,v,.035);this.vertex(a,c,-u,-v,.035);this.vertex(b,c,u,v,.035)
 this.vertex(a,c,-u,-v,.035);this.vertex(b,c,-u,-v,.035);this.vertex(b,c,u,v,.035)
 }
 }
 return true
 }
 render(camera:T.Camera=this.camera){
 for(const name of ['position','tint']){
 const a=this.geometry.getAttribute(name) as T.BufferAttribute
 a.clearUpdateRanges();a.addUpdateRange(0,this.count*a.itemSize);a.needsUpdate=true
 }
 const index=this.geometry.index!
 const {opaque,total}=drawOrder(this.pos,this.tint,this.count,index.array as Uint32Array,this.B*this.D,this.C,this.A*this.D)
 index.clearUpdateRanges();index.addUpdateRange(0,total);index.needsUpdate=true
 this.geometry.clearGroups()
 if(opaque)this.geometry.addGroup(0,opaque,0)
 if(total>opaque)this.geometry.addGroup(opaque,total-opaque,1)
 this.sun.draw(this.renderer,this.scene,this.geometry,opaque)
 this.geometry.setDrawRange(0,total);this.renderer.render(this.scene,camera)
 }
 dispose(){this.sun.dispose();this.geometry.dispose();this.material.dispose();this.glass.dispose();this.renderer.dispose()}
}
