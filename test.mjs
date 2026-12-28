import test from 'node:test'
import assert from 'node:assert/strict'
import {solve,defaults,sound,thermal,beam,property,plan} from './engine.ts'
import {sample,rerun,validate} from './protocol.ts'
const run=(o={})=>solve({...defaults(),...o}),r=run(),v=(x,k)=>x.derived[k][0],near=(a,b)=>assert.ok(Math.abs(a-b)<.02,[a,b].join(' vs '))
test('footprint',()=>{near(run({area:12}).physical.pressure,r.physical.pressure/2);assert.ok(run({area:12}).rows[3][6]<r.rows[3][6])})
test('quantity',()=>{for(let k of ['Total mass','Weight'])near(v(run({qty:48}),k),2*v(r,k))})
test('mass',()=>{for(let k of ['Momentum','Kinetic energy'])near(v(run({mass:200}),k),2*v(run({mass:100}),k))})
test('drop',()=>{for(let [k,n] of [['Drop energy',4],['Impact speed',2]])near(v(run({drop:8}),k),n*v(run({drop:2}),k))})
test('distance',()=>near(sound(80,10)-sound(80,20),6.02))
test('sources',()=>near(sound(80,10,2)-sound(80,10),3.01))
test('beam',()=>{for(let k of ['stress','deflection'])near(beam(2000,2,.3,.1,10000)[k],2*beam(1000,2,.3,.1,10000)[k])})
test('barrier',()=>{for(let i of [1,2])assert.ok(run({wall:1}).rows[0][i]<r.rows[0][i])})
test('parallel',()=>{for(let i of [1,2])assert.ok(run({crews:1}).rows[0][i]<r.rows[0][i])})
test('capacity warning',()=>assert.ok(run({area:1}).failures.includes('Load utilization > 100%')))
test('thermal',()=>{for(let k of ['strain','expansion'])near(thermal(200,100)[k],2*thermal(100,100)[k])})
test('repeatability',()=>assert.deepEqual(run(),r))
test('finite',()=>{for(let b of [true,false])for(let n of [0,Infinity,1e250,-1e250,NaN])JSON.stringify(solve(Object.fromEntries(Object.keys(defaults(b)).map(k=>[k,n]))),(_,v)=>{if(typeof v==='number')assert.ok(Number.isFinite(v));return v})})
test('AI boundary',()=>{assert.throws(()=>validate('{',r,plan()));for(let c of [{key:'code'},{unit:'kg'},{value:10000},{key:'qty'}]){let a=sample(r);Object.assign(a.changes[0],c);assert.throws(()=>rerun(JSON.stringify(a),r,plan()))}assert.throws(()=>rerun(JSON.stringify({...sample(r),plan:{...plan(),order:[1,0,2,3,4,5]}}),r,plan()));assert.ok(rerun(JSON.stringify(sample(r)),r,plan()).result.physical.pressure<r.physical.pressure)})
test('estimated provenance',()=>assert.equal(property(0,1).type,'Estimated'))
test('PCB chain',()=>{let p=plan(true);p.duration[2]=2;assert.ok(solve(defaults(true),p).rows[0][3]>solve(defaults(true)).rows[0][3])})
import {instant,activity,elapsed,check} from './engine.ts'
import {body,paint,home} from './scene.ts'
test('overnight shutdown',()=>{let z=run({hours:1});assert.equal(activity(z.jobs,90),0);assert.equal(z.jobs[3].end,1466);assert.equal(elapsed(z.jobs[3],1400),24);near(instant(z,0,90)[2],instant(z,0,1439)[2])})
test('deterministic fixed substeps',()=>{assert.deepEqual(body(r,2),body(run(),2));assert.ok(body(r,1).h<r.x.drop);assert.notEqual(body(run({material:2}),2).s,body(r,2).s)})
test('valid order changes overlap',()=>{let a=plan();a.duration[3]=30;let before=solve(defaults(),a)
a.order=[0,3,1,2,4,...a.order.slice(5)];let z=solve(defaults(),a)
assert.notEqual(z.peak,before.peak);assert.notEqual(z.wait,before.wait);assert.notEqual(z.exposure,before.exposure)
let late=plan();late.order=[0,1,2,4,3,...late.order.slice(5)];assert.notEqual(solve(defaults(),late).total,r.total)})
test('invalid PCB dependency',()=>{let a=plan(true);a.order.reverse();assert.throws(()=>check(a,true))})
test('critique rejects extra fields',()=>assert.throws(()=>validate(JSON.stringify({origin:'external',failure:'x',worse:'y',test:'z',code:'x'}),r,plan(),true)))
test('PCB proposal and response factors',()=>{let b=solve(defaults(true)),s=rerun(JSON.stringify(sample(b)),b,plan(true));assert.ok(s.result.rows[0][4]<b.rows[0][4]);assert.ok(solve(b.x,plan(true),1.2).physical.warp>b.physical.warp)})
test('scene geometry finite at 390 and 900 px • all layers',()=>{
globalThis.devicePixelRatio=1
let mock=new Proxy({createRadialGradient:()=>({addColorStop(){}}),measureText:()=>({width:66})},{get:(o,k)=>o[k]||((...args)=>args.forEach(v=>{if(typeof v==='number')assert.ok(Number.isFinite(v))}))})
for(let clientWidth of [390,900])for(let b of [false,true])for(let l=0;l<6;l++)for(let t of [0,65,480]){
let z=solve(defaults(b));paint({clientWidth,clientHeight:500,getContext:()=>mock},z,t,l,home(),0)
}})
import {stackMotion} from './scene.ts'
test('stack responds to eccentric loading',()=>{assert.equal(stackMotion(r,3,2).a,0);assert.ok(stackMotion(run({offset:.55}),3,2).a>1)})
test('order-preserving scope guard',()=>{let p=plan();p.duration[3]=1;assert.throws(()=>rerun(JSON.stringify({...sample(r),plan:p}),r,plan()))})
import {motion,worst,resources,capMultipliers,floorArea} from './engine.ts'
import {rejectedSample,packet} from './protocol.ts'
import {trace,coords,brief,geo,put,points} from './terrain.ts'
test('priority pipe, full run',()=>{assert.equal(worst(r).i,3);near(r.rows[3][0],15.916);near(r.rows[3][6],85.3)})
test('arrival lag and impact pulses',()=>{assert.equal(instant(r,0,.001)[0],0);assert.ok(instant(r,3,.001)[0]>0);assert.notEqual(instant(r,3,54)[0],instant(r,3,54.5)[0])})
test('wind hold',()=>{let z=run({wind:12});assert.ok(z.jobs[4].hold>0);assert.equal(z.jobs[4].start,z.jobs[3].end);assert.ok(r.peak>z.peak)})
test('weather',()=>{assert.ok(run({rain:12}).rows[0][2]<r.rows[0][2]);assert.ok(run({direction:180}).rows[0][2]>r.rows[0][2]);near(run({night:1}).rows[0][1]-r.rows[0][1],0);assert.ok(run({night:1}).limits[0][1]<r.limits[0][1])})
test('material effect',()=>{for(let key of ['swing','sink','sag','trips'])assert.equal(new Set([0,1,2].map(material=>{let z=run({material});return motion(z,z.jobs[4].start+.28)[key]})).size,3)})
test('geometry and stock',()=>{near(motion(run({area:12}),50).pressure,motion(r,50).pressure/2);assert.notEqual(motion(run({qty:48}),50).sink,motion(r,50).sink);assert.notEqual(motion(run({mass:100}),50).sag,motion(r,50).sag)})
test('denial recovery',()=>{for(let b of [true,false]){let z=solve(defaults(b));assert.throws(()=>rerun(JSON.stringify(rejectedSample(z)),z,plan(b)));let alt=rerun(JSON.stringify(sample(z)),z,plan(b)).result;for(let [i,k] of resources.entries())assert.ok(alt.derived[k][0]<=z.derived[k][0]*capMultipliers[i]);assert.ok(alt.total>z.total);assert.ok(alt.rows[0][0]<z.rows[0][0])}})
test('board yield',()=>{let z=solve(defaults(true)),j=z.jobs[10];near(instant(z,0,j.start+j.dur/2)[4],z.physical.warp/2);assert.ok(z.derived['Expected yield'][0]>90&&z.derived['Expected yield'][0]<100)})
test('completion',()=>{const z=run({floors:8});assert.ok(z.total>r.total);assert.equal(z.jobs[15].end,z.total);assert.equal(motion(z,z.total).p[15],1);assert.equal(z.jobs.length,16)})
test('brief and shape',()=>{const x=brief('木造住宅 間口12m 奥行8m 地上5階');assert.equal(x.floors,5);assert.equal(x.structure,2);near(floorArea({...defaults(),...x,mask0:15,mask1:15,mask2:15,mask3:15})*5,360)})
test('plan trace',()=>{let data=new Uint8ClampedArray(100*100*4).fill(255);for(let i=10;i<90;i++)for(let j=10;j<90;j++)if(i<50||j>50)data.fill(0,4*(i*100+j),4*(i*100+j)+3);let m=trace(data,100,100);assert.equal(m.mask0,255);assert.equal(m.mask7,240)})
test('maps pin',()=>{assert.deepEqual(coords('https://maps.google.com/maps/@34.5,135.6,17z'),[34.5,135.6]);assert.throws(()=>coords('https://maps.app.goo.gl/demo'))})
test('mapped site replay',()=>{let x=put(defaults(),'pipe',[[10,0],[11,8]]);let z=solve(x);assert.ok(z.rows[3][6]<r.rows[3][6]);assert.deepEqual(z,solve(JSON.parse(JSON.stringify(x))));assert.equal(points(z.x,'pipe').length,2)})
test('GeoJSON',()=>{let x=geo({...defaults(),lat:35,lon:135},{features:[{geometry:{type:'Polygon',coordinates:[[[135,35],[135.0001,35],[135,35.0001],[135,35]]]},properties:{role:'building',height:19}}]});assert.equal(solve(x).x.mesh0H,19);assert.ok(x.mesh0p1X>9);assert.ok(!JSON.stringify(packet(solve(x),plan())).includes('mesh0p1X'))})
test('per stack moment independent of lot size',()=>{let a=[8,24,48].map(qty=>run({qty,tiers:8,material:2,wind:35,offset:0,face:10}).physical.ratio);assert.ok(a[0]>1);assert.equal(new Set(a).size,1)})
test('calm direction and pendulum period',()=>{let z=run({wind:0}),y=run({wind:0,direction:90});let t=z.jobs[4].start+.5;assert.equal(motion(z,t).mx,motion(y,t).mx);assert.notEqual(motion(z,t).mx,motion(run({wind:5}),t).mx);near(v(run({rope:16}),'Period'),2*v(run({rope:4}),'Period'))})
test('permanent load at completion',()=>{const z=run({floors:18});for(let i of [3,6])assert.ok(instant(z,3,z.total)[i]>instant(r,3,r.total)[i])})
test('fabrication symmetry and copper',()=>{let pcb=o=>solve({...defaults(true),...o}).physical;assert.equal(pcb({balance:0}).warp,0);assert.ok(pcb({foil:70}).stress>pcb({foil:35}).stress);assert.ok(pcb({fill:80}).warp>pcb({fill:20}).warp)})
test('reject false forecast',()=>{let a=sample(r);a.prediction.value=.001;assert.throws(()=>rerun(JSON.stringify(a),r,plan()),/Forecast/)})
import {barriers,screening} from './dynamics.ts'
import {preview} from './engine.ts'
test('wall respects line of sight, gate and source side',()=>{
 const x=run({wall:2,height:3}).x,edges=barriers(x)
 assert.equal(screening(x,edges,2,0).sound,1)
 assert.equal(screening(x,edges,-17,12).sound,1)
 assert.ok(screening(x,edges,20,0).sound<1)
 assert.equal(screening(x,edges,20,0,13).sound,1)
})
test('registered parcel survives the AI review',()=>{
 let x=put({...defaults(),lat:34.68,lon:135.18,floors:6},'lot',[[-12,-12],[12,-11],[12,11],[-13,12]])
 let p=plan();p.duration[9]+=1
 let z=solve(x,p),a=rerun(JSON.stringify(sample(z)),z,p)
 assert.deepEqual(points(a.x,'lot'),points(x,'lot'));assert.equal(a.x.floors,6);assert.equal(a.x.lat,x.lat);assert.deepEqual(a.p,p)
})
test('inserted mesh blocks sound without exposing coordinates in packet',()=>{
 const z=run({meshCount:1,mesh0H:8,mesh0N:3,mesh0p0X:-9,mesh0p0Z:-5,mesh0p1X:-9,mesh0p1Z:5,mesh0p2X:-10,mesh0p2Z:0})
 assert.ok(z.rows[0][1]<r.rows[0][1]);assert.equal(JSON.parse(JSON.stringify(packet(z,plan()))).baseline.physical.edges,undefined)
})
test('support span, bending and static / dynamic friction',()=>{
 assert.ok(run({area:12}).derived.Deflection[0]<r.derived.Deflection[0])
 assert.ok(run({material:1,span:4}).physical.beamRatio>1)
 assert.ok(run({soil:0}).physical.stat<run({soil:2}).physical.stat)
 assert.ok(r.physical.stat>r.physical.mu)
 assert.ok(run({wind:0,speed:.1,L:10}).physical.reach>=5)
})
test('initial lift overlaps piling, moves along both horizontal axes',()=>{
 const m=motion(r,preview(r));assert.ok(m.carrying&&m.pile&&m.swing>0&&m.tilt!==0)
 assert.notEqual(m.mx,m.ax);assert.notEqual(m.mz,m.az)
})
test('traceable process state and upper response review',()=>{
 for(let z of [r,solve(defaults(true))])assert.equal(z.history.length,z.jobs.length)
 assert.equal(r.history.at(-1).state.frame,1)
 const z=run({material:2});assert.ok(rerun(JSON.stringify(sample(z)),z,plan()).sensitive.length>0)
})
import {materials,stockIDs,response} from './materials.ts'
import {simulate,initPhysics} from './impact.ts'
import {checkField,header} from './validation.ts'
import {crossing,roads} from './opposite.ts'
test('23 families have 26 distinct sets of finite properties',()=>{
 assert.equal(new Set(materials.map(m=>m.group)).size,23)
 for(let [id] of materials.entries())for(const n of Object.values(response(id,80,180,60,10)))assert.ok(Number.isFinite(n))
 assert.equal(stockIDs.length,14)
 for(let i=0;i<stockIDs.length;i++)assert.equal(run({material:i}).derived['Unit mass'][0],4*.6*.12*materials[stockIDs[i]].rho)
})
test('Rapier all families produce a contact, finite pose and unit quaternion',async()=>{
 await initPhysics()
 for(let id=0;id<materials.length;id++){
 const z=simulate({...defaults(),soil:id%4},id)
 assert.equal(z.frames.length,301);assert.ok(z.contacts>0&&z.hit>0&&z.hit<2,materials[id].en)
 for(const row of z.frames)for(const b of row){
 assert.ok([...b.p,...b.v,...b.q,...b.omega].every(Number.isFinite))
 near(Math.hypot(...b.q),1)
 }
 }
})
test('rigid trajectories repeat and shatter depends on material',async()=>{
 await initPhysics()
 const steel=simulate(defaults(),0),plain=simulate(defaults(),1)
 assert.deepEqual(steel.frames,simulate(defaults(),0).frames)
 assert.equal(steel.broken,-1);assert.ok(plain.broken>0)
 assert.ok(plain.frames.at(-1).filter(b=>b.part).length>1)
 assert.equal(simulate({...defaults(),drop:.1,offset:0},1).broken,-1)
 assert.ok(steel.frames[40].at(-1).omega.every(Number.isFinite))
})
test('cross-road membership follows changed road, including a mapped building',()=>{
 const x=put({...defaults(),houseX:21,houseZ:0,rcX:-19,rcZ:0},'street',[[12,-40],[12,40]])
 assert.deepEqual(crossing(21,0,roads(x)),[12,0]);assert.equal(crossing(10,0,roads(x)),null)
 const z=solve(put(x,'context',[[31,12]]))
 assert.equal(z.across.length,2);assert.ok(z.across.some(k=>k.main===0))
 assert.equal(solve(put(x,'street',[[40,-40],[40,40]])).across.length,0)
 assert.ok(r.across.length>=100&&r.across.every(s=>s.values.length===7&&s.values.every(Number.isFinite)))
})
test('field checks reject incompatible units, station leakage and missing readings',()=>{
 const row='T1,Timber house,60,Vibration,mm/s,2,0.1,holdout'
 const data=checkField(r,[header,row].join('\n'))
 assert.equal(data.safetyValidated,false)
 near(data.stats[0].MAE,Math.abs(instant(r,0,60)[0]-2))
 for(let sample of [row.replace('mm/s','m/s'),row.replace(',2,',',,'),row+'\n'+row.replace('60','61').replace('holdout','fit')])assert.throws(()=>checkField(r,header+'\n'+sample))
})
test('pipe, pavement, clay, bedrock, sand and laminate respond to environment',()=>{
 assert.ok(v(r,'Pipe ovality')>v(run({pipeType:1}),'Pipe ovality'))
 assert.ok(v(r,'Road strain')<v(run({roadTemp:60}),'Road strain'))
 assert.ok(run({soil:0,days:180}).physical.frameSink>run({soil:0}).physical.frameSink)
 assert.ok(run({soil:3}).physical.frameSink<r.physical.frameSink)
 assert.ok(run({saturation:95}).physical.settle>r.physical.settle)
 const z=solve({...defaults(true),substrate:1,moisture:2})
 assert.ok(z.rows[0][5]>solve({...defaults(true),substrate:1}).rows[0][5]);assert.notEqual(z.physical.warp,solve(defaults(true)).physical.warp)
})
import {bounds,routes,fleet} from './site.ts'
import {district,blocks} from './opposite.ts'
const multi={cranes:4,crews:4,jib:19,siteW:96,siteD:80}
test('land and footprint are independent, roads and receivers follow land',()=>{
 const z=run(multi)
 near(bounds(z.x).area,7680)
 near(floorArea(z.x),floorArea(r.x))
 assert.ok(routes(z.x).xs[3]>routes(r.x).xs[3])
 assert.ok(z.across.find(s=>s.main===0).d>r.across.find(s=>s.main===0).d)
 assert.ok(z.across.length>r.across.length)
})
test('survey polygon overrides rectangular fallback',()=>{
 const x=put({...defaults(),...multi},'lot',[[-30,-20],[30,-20],[30,20],[-30,20]])
 near(bounds(x).area,2400);near(bounds({...x,siteW:200}).w,60)
})
test('a larger parcel allows independent lifts with same crew and equipment',()=>{
 const narrow=run({...multi,siteW:26,siteD:24}),large=run(multi)
 assert.equal(large.physical.team.width,4)
 assert.ok(narrow.physical.team.conflicts>0&&large.physical.team.conflicts===0)
 assert.ok(narrow.jobs[4].dur>large.jobs[4].dur)
 assert.ok(narrow.jobs[4].coordination>0)
 assert.equal(motion(large,preview(large)).dispatch.ids.length,4)
 assert.equal(motion(large,large.total).placed,large.x.qty)
})
test('fleet partitions all lifts, no conflict within wave, crew cap enforced',()=>{
 for(let cranes=1;cranes<=6;cranes++)for(const crews of [1,2,6]){
 const team=fleet({...defaults(),...multi,cranes,crews,qty:37,batch:3})
 assert.equal(team.waves.flat().length,13)
 for(const wave of team.waves){
 assert.ok(wave.length<=crews)
 for(const i of wave)for(const j of wave)if(i!==j){
 const a=team.towers[i],b=team.towers[j]
 assert.ok(Math.hypot(a.a-b.a,a.b-b.b)>=a.radius+b.radius+1)
 }}
 }
})
test('district controls change geometry and count',()=>{
 const x={...defaults(),...multi}
 assert.equal(district({...x,density:0}).length,0)
 assert.equal(blocks({...x,density:0}).length,0)
 near(district({...x,sky:200})[0][4],2*district(x)[0][4])
 assert.notEqual(district({...x,spacing:85})[0][0],district(x)[0][0])
})
test('brief separates land from building',()=>{
 const x=brief('敷地幅96m 敷地奥行80m 道路幅8m 間口60m 奥行46m クレーン4台')
 assert.deepEqual([x.siteW,x.siteD,x.roadWidth,x.front,x.depth,x.cranes],[96,80,8,60,46,4])
})
test('six cranes and 40 storeys, finite at transfer, excavation and handover',()=>{
 const z=run({siteW:240,siteD:240,cranes:6,crews:6,front:90,depth:90,floors:40})
 assert.equal(z.jobs[15].end,z.total)
 const mock=new Proxy({measureText:()=>({width:66})},{get:(o,k)=>o[k]||((...args)=>args.forEach(v=>{if(typeof v==='number')assert.ok(Number.isFinite(v))}))})
 for(let t of [preview(z),z.jobs[6].start+1,z.total])paint({clientWidth:900,clientHeight:500,getContext:()=>mock},z,t,4,home(),0)
})
test('large district sample preserves site and rejects a one-crew overrun',()=>{
 const z=run({...multi,front:60,depth:46,floors:24,spacing:52,sky:150})
 const revision=sample(z)
 const check=()=>rerun(JSON.stringify(revision),z,plan()).result
 const result=check()
 near(result.physical.land.area,7680)
 assert.equal(result.x.cranes,4)
 assert.equal(result.x.crews,2)
 assert.equal(result.across.length,z.across.length)
 assert.ok(result.failures.length<z.failures.length&&result.total>z.total)
 revision.changes[2].value=1
 assert.throws(check,/Duration/)
})
