import R from '@dimforge/rapier3d-compat'
import {materials,response} from './materials.ts'
import type {Design} from './engine.ts'
let ready:Promise<void>|undefined
export function initPhysics(){return ready??=R.init()}
export type Pose={id:number,p:number[],q:number[],v:number[],omega:number[],size:number[],part:boolean}
export type Clip=ReturnType<typeof simulate>
const vec=(v:R.Vector)=>[v.x,v.y,v.z]
export function simulate(x:Design,id:number,temperature=20){
 const m=materials[id],world=new R.World({x:0,y:-9.81,z:0}),events=new R.EventQueue(true)
 world.timestep=1/120
 const length=x.L,width=x.W,height=x.H,vol=length*width*height,mass=x.mass||vol*m.rho
 const model=response(id,mass*9.81/x.area/1000,temperature,120,x.rain)
 const matFriction=m.mu*(1-.012*x.rain),baseFriction=[.32,.53,.7,.67][x.soil]
 const all=new Map<R.RigidBody,{size:number[],part:boolean,id:number}>()
 let index=0
 function spawn(p:number[],size:number[],kg:number,part=false,rotation={x:0,y:0,z:0,w:1}){
 const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p[0],p[1],p[2]).setRotation(rotation).setLinearDamping(m.damping).setAngularDamping(3*m.damping).setCcdEnabled(true))
 world.createCollider(R.ColliderDesc.cuboid(size[0]/2,size[1]/2,size[2]/2).setMass(kg).setFriction(matFriction).setRestitution(m.bounce).setRestitutionCombineRule(R.CoefficientCombineRule.Max).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),body)
 all.set(body,{size,part,id:++index})
 return body
 }
 world.createCollider(R.ColliderDesc.cuboid(150,.15,150).setTranslation(0,-.15,0).setFriction(baseFriction))
 const n=Math.min(x.qty-1,x.tiers),size=[length,height,width]
 for(let j=0;j<n;j++)spawn([x.speed*Math.sqrt(2*x.drop/9.81)+x.offset*j, height*(j+.5),0],size,mass)
 const radians=x.direction*Math.PI/180,area=x.face||height*(Math.abs(Math.sin(radians))*length+Math.abs(Math.cos(radians))*width)
 const force=.613*1.3*area*x.wind**2
 let projectile=spawn([0,x.drop+n*height+height/2,0],size,mass)
 projectile.setLinvel({x:x.speed,y:0,z:0},true)
 projectile.setAngvel({x:x.offset*.7,y:x.speed/length*.24,z:x.offset*1.5},true)
 projectile.addForceAtPoint({x:force*Math.cos(radians),y:0,z:force*Math.sin(radians)},{x:x.offset,y:projectile.translation().y+height/2,z:width*.32},true)
 const frames:Pose[][]=[]
 let hit=-1,broken=-1,impactEnergy=0,maxDistance=0,contacts=0
 function capture(){
 const frame:Pose[]=[]
 for(const [b,info] of all){
 const q=b.rotation(),p=vec(b.translation())
 if(b===projectile||info.part)maxDistance=Math.max(maxDistance,Math.hypot(p[0],p[2]))
 frame.push({...info,p,q:[q.x,q.y,q.z,q.w],v:vec(b.linvel()),omega:vec(b.angvel())})
 }
 frames.push(frame)
 }
 try{
 capture()
 for(let i=1;i<=600;i++){
 const active=broken<0&&hit<0,handle=active?projectile.collider(0).handle:-1,vy=active?projectile.linvel().y:0
 world.step(events)
 events.drainCollisionEvents((a,b,start)=>{
 if(start){contacts++;if(active&&(a===handle||b===handle))hit=i}
 })
 if(hit===i){
 impactEnergy=.5*mass*vy**2
 if(impactEnergy>mass*model.energy&&!['elastic','yield','creep','pipe','absorb'].includes(m.mode)){
 broken=i
 const rot=projectile.rotation(),p=projectile.translation(),v=projectile.linvel(),w=projectile.angvel()
 const [nx,ny,nz]=m.mode==='peel'?[1,3,1]:m.mode==='retain'?[4,1,1]:m.mode==='split'?[3,1,1]:[5,1,2]
 const pieces=nx*ny*nz,part=[length/nx,height/ny,width/nz]
 const axis=(a:number,b:number,c:number)=>{
 const {x,y,z,w}=rot,tx=2*(y*c-z*b),ty=2*(z*a-x*c),tz=2*(x*b-y*a)
 return [a+w*tx+y*tz-z*ty,b+w*ty+z*tx-x*tz,c+w*tz+x*ty-y*tx]}
 all.delete(projectile);world.removeRigidBody(projectile)
 let last:R.RigidBody|undefined
 for(let j=0;j<pieces;j++){
 const d=axis((j%nx-(nx-1)/2)*part[0],(Math.floor(j/nx)%ny-(ny-1)/2)*part[1],(Math.floor(j/nx/ny)-(nz-1)/2)*part[2])
 const piece=spawn([p.x+d[0],p.y+d[1],p.z+d[2]],part.map(s=>s*.99),mass/pieces,true,rot)
 const kick=Math.min(2,Math.sqrt(2*(impactEnergy/mass-model.energy))*.075)/Math.max(.1,Math.hypot(...d))
 piece.setLinvel({x:v.x+w.y*d[2]-w.z*d[1]+kick*d[0],y:v.y+w.z*d[0]-w.x*d[2]+kick*d[1],z:v.z+w.x*d[1]-w.y*d[0]+kick*d[2]},true)
 piece.setAngvel(w,true)
 if(last&&m.mode==='retain')world.createImpulseJoint(R.JointData.spherical({x:part[0]/2,y:0,z:0},{x:-part[0]/2,y:0,z:0}),last,piece,true)
 last=piece
 }
 }
 }
 if(i%2===0)capture()
 }
 return {frames,hit:hit<0?-1:hit/120,broken:broken<0?-1:broken/120,mass,impactEnergy,maxDistance,contacts,model,id,n,limit:model.energy*mass}
 }finally{events.free();world.free()}
}
