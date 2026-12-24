import test from 'node:test'
import assert from 'node:assert/strict'
import {defaults,solve,plan,activity} from './engine.ts'
import {projectPlan,projectData,comparisonEnd,blockedDemo} from './project.ts'
import {drawOrder,triangulate,CityGPU} from './threeCity.ts'
import {geo,put} from './terrain.ts'
import {paint,home} from './scene.ts'
import {auxPose} from './envelope.ts'
const run=x=>solve({...defaults(),...x})
const large={siteW:96,siteD:80,front:60,depth:46,cranes:5,crews:5,jib:19}
test('Relocated mast outside a traced lot, and conflicts only after move',()=>{
 const x=put({...defaults(),front:24},'lot',[[-13,-12],[13,-12],[13,12],[-13,12]])
 assert(solve(x).physical.mastOutside)
 const z=run(large),q=z.physical.team
 assert.equal(q.initialConflicts,0)
 assert.equal(q.postConflicts,1)
 assert(q.initialGroups[0].includes(4)&&q.initialGroups[0].includes(0))
 assert(!q.groups.some(g=>g.includes(0)&&g.includes(4)))
 assert.equal(q.moved[0].a,32)
 const j=z.jobs[9]
 assert.equal(j.slices.length,8)
 assert.equal(activity([j],j.start+1),j.power)
 assert(Math.abs(j.slices[1].power*4-j.power)<1e-8)
})
const imported=(coords,slew=0)=>solve(geo({...defaults(),lat:0,lon:0,slew},{features:[{properties:{role:'building'},geometry:{type:'Polygon',coordinates:[[...coords,coords[0]].map(([x,z])=>[x/111320,-z/111320])]}}]}))
test('Polygon tangency at moved mast and restriction includes counter-jib',()=>{
 const east=[[26,4],[28,4],[28,8],[26,8]]
 assert(imported(east).physical.overreach.some(k=>k.endsWith('Geo 1')))
 assert(!imported(east,1).physical.overreach.some(k=>k.endsWith('Geo 1')))
 assert(imported([[12,6],[14,6],[14,8],[12,8]],1).physical.overreach.some(k=>k.endsWith('Geo 1')))
})
test('Loaded path meets imported polygon even without road crossing',()=>{
 const z=imported([[-6,1],[-3,1],[-3,6],[-6,6]])
 assert.equal(z.physical.buildings[0].gap,0)
 assert(z.failures.includes('Geo 1 / Fall reach'))
})
test('C2 jib changes integrated sway, world pose and release envelope independently of C1',()=>{
 const get=jib=>run({...large,cranes:2,jib}).physical
 const a=get(8),b=get(19)
 assert.deepEqual(a.craneStats[0],b.craneStats[0])
 assert.notEqual(a.craneStats[1].peak,b.craneStats[1].peak)
 assert.notEqual(a.reach,b.reach)
 assert.notEqual(auxPose(a.team.towers[1],.4,a.hooks[1][1].data).swing,auxPose(b.team.towers[1],.4,b.hooks[1][1].data).swing)
})
test('Concave roof excludes notch, transparent fence follows nearer opaque geometry in draw list',()=>{
 const points=[[0,0],[4,0],[4,1],[1,1],[1,4],[0,4]].map(([x,z])=>Object.assign([x,z],{xyz:[x,5,z]}))
 const faces=triangulate(points)
 const area=faces.reduce((s,ids)=>{const [[x,y],[u,v],[a,b]]=ids.map(i=>points[i]);return s+Math.abs((u-x)*(b-y)-(a-x)*(v-y))/2},0)
 assert.equal(area,7)
 const pos=new Float32Array(27),color=new Float32Array(36),index=new Uint32Array(9)
 for(let i=0;i<9;i++){pos[i*3+2]=[7,2,0][Math.floor(i/3)];color[i*4+3]=i<3?.8:i<6?1:.4}
 assert.deepEqual(drawOrder(pos,color,9,index,0,0,1),{opaque:3,total:9})
 assert.deepEqual([...index],[3,4,5,6,7,8,0,1,2])
})
test('PCB pads submitted in world space below mounted components',()=>{
 const z=solve(defaults(true)),seen=new Map()
 const gpu={begin(){},add(pts,color){if(color)seen.set(color,pts.map(p=>p.xyz?.[1]));return true}}
 globalThis.devicePixelRatio=1
 const context=new Proxy({measureText:()=>({width:60})},{get:(o,k)=>o[k]||(()=>{})})
 paint({clientWidth:800,clientHeight:600,getContext:()=>context},z,z.jobs[9].end,1,home(),0,false,gpu)
 assert.equal(seen.get('#163d40').length,12)
 assert(Math.max(...seen.get('#163d40'))<Math.max(...seen.get('#24333d')))
})
test('Stopped comparison cannot seek past stop; walkthrough locks before first draft',()=>{
 const z=run({wind:35,rain:30}),base=run({})
 assert.equal(comparisonEnd(base,z),17)
 assert.equal(blockedDemo(z),'Strong wind stop')
 assert.equal(blockedDemo(solve({...defaults(true),temp:216})),'Unmelted solder')
 assert.equal(blockedDemo(base),null)
})
test('Project merge retains edited plan, round-trip restores all schedule arrays, rejects invalid dependencies',()=>{
 const p=plan();p.duration[3]=77;p.start[0]=25;[p.order[1],p.order[3],p.order[2]]=[3,2,1]
 const file=JSON.parse(JSON.stringify(projectData(defaults(),p)))
 assert.deepEqual(projectPlan({design:{front:30}},p),p)
 assert.deepEqual(projectPlan(file,plan()),p)
 file.plan.order.reverse()
 assert.throws(()=>projectPlan(file,plan()))
})
