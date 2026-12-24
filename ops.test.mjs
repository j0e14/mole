import test from 'node:test'
import assert from 'node:assert/strict'
import {zipSync,strToU8} from 'fflate'
import {plan,solve,defaults} from './engine.ts'
import {settings,costs,analyze,critical,recover,traffic,drive,shadows,restore} from './operations.ts'
import {parseRows,sheet,workbook,encode,decode,dxf,ifc,survey} from './exchange.ts'
import {points} from './terrain.ts'
const p=plan(),x=defaults(),c=settings(),r=solve(x,p),scan=analyze(r,c)
const trial=(d={})=>recover(r,p,c,{days:3,minutes:0,job:8,absent:0,extra:0,...d})
const pack={x,p,c,t:86,cloud:[[0,1,2]],note:'搬入前に確認'}
test('slab delay reaches handover but not the predecessor, no mutation',()=>{
 const a=trial()
 assert.equal(a.after.total-r.total,4320)
 assert.equal(a.delta[7],0);assert.equal(a.delta[15],4320)
 assert.deepEqual(p,plan());assert.equal(critical(r,p)[8],true);assert.equal(critical(r,p)[3],false)
 assert.equal(costs(a.after,c).plant,4*costs(r,c).plant)
 assert.equal(costs(r,c).wait,26)
})
test('staffing shock and relief propagate to minutes, labor and saved estimate',()=>{
 const a=trial({absent:2}),b=trial({absent:2,extra:1})
 assert.ok(a.after.total>trial().after.total&&b.after.total<a.after.total)
 assert.equal(costs(b.after,b.c).staff,7);assert.equal(costs(a.after,a.c).staff,4)
 assert.equal(a.cost,costs(a.after,a.c).total)
 const same=recover(a.after,a.p,a.c,{job:8,days:0,minutes:0,absent:0,extra:0})
 assert.equal(same.cost,a.cost);assert.deepEqual(same.p,a.p)
 assert.throws(()=>trial({absent:6}))
})
test('gate spacing trades queue length for service time',()=>{
 assert.deepEqual(scan.traffic,{n:5,wait:30,queue:2,length:20,end:30})
 assert.deepEqual(traffic(r,settings({arrival:7})),{n:5,wait:0,queue:0,length:0,end:34})
 assert.ok(Math.abs(scan.peak-14.4)<1e-6)
})
test('under-sized yard, grade, vehicle, walk, base, overhead line and scaffold timing',()=>{
 const has=(q,k)=>q.flags.some(f=>f.kind===k)
 const alt=analyze(r,settings({wireOn:0,up:13,yardW:2,ramp:17,gate:2,arrival:7}))
 for(const k of ['wire','walk','swing','foot','crew','queue'])assert.ok(has(scan,k),k)
 for(const k of ['wire','queue'])assert.ok(!has(alt,k),k)
 for(const k of ['slope','road','gate','space','scaffold'])assert.ok(has(alt,k),k)
})
test('no later events or occupancy are scored after a hard stop',()=>{
 const z=solve({...x,wind:35}),a=analyze(z,c)
 assert.ok(a.flags.some(f=>f.kind==='wind'))
 assert.ok(a.flags.every(f=>f.until<=z.stopAt));assert.ok(a.stats.every(v=>v.at<z.stopAt))
})
test('right-angle turn fit and sun projection in local coordinates',()=>{
 const q=[[0,0],[10,0],[10,10]]
 assert.equal(drive(q,6).short,0);assert.ok(Math.abs(drive(q,15).short-5)<1e-6)
 const a=shadows(q,12,settings({sun:45,az:0}));assert.ok(Math.abs(a[0][2][1]-12)<1e-6)
})
test('XLSX round trip includes dependency order and multi-day starts',()=>{
 const a=trial()
 assert.deepEqual(parseRows(sheet(workbook(a.p)),p),a.p)
 assert.equal(parseRows([['工程名','開始分','所要分'],['基礎','101','60']],p).start[7],101)
 assert.throws(()=>parseRows([['id','開始分','所要分'],['17','1','1']],p))
 const f=zipSync({'xl/worksheets/sheet1.xml':strToU8('<row><c r="A1"><f>2+2</f><v>4</v></c></row>')})
 assert.throws(()=>sheet(f),/数式/)
})
test('shared snapshot retains schedule, survey, briefing and costs, rejects bad data',()=>{
 const a=trial({absent:2}),data={...pack,p:a.p,c:a.c}
 assert.deepEqual(decode(encode(data)),data)
 assert.throws(()=>decode('invalid%'))
 assert.throws(()=>restore({...pack,c:{turn:-1}}));assert.throws(()=>restore({...pack,cloud:[[NaN,0,0]]}))
})
test('DXF, IFC local placement and sampled point elevations',()=>{
 const s='0\nLINE\n8\nROAD\n10\n0\n20\n-8\n11\n12\n21\n-8\n0\nEOF'
 assert.deepEqual(points(dxf(s,c,x).x,'street'),[[0,8],[12,8]])
 const model=ifc("#1=IFCCARTESIANPOINT((12.,-8.,0.));#2=IFCAXIS2PLACEMENT3D(#1,$,$);#3=IFCLOCALPLACEMENT($,#2);#4=IFCRECTANGLEPROFILEDEF(.AREA.,$,$,4.,6.);#5=IFCDIRECTION((0.,0.,1.));#6=IFCEXTRUDEDAREASOLID(#4,$,#5,12.);#7=IFCSHAPEREPRESENTATION($,'Body','SweptSolid',(#6));#8=IFCPRODUCTDEFINITIONSHAPE($,$,(#7));#9=IFCBUILDINGELEMENTPROXY('guid',$,'Box',$,$,#3,#8,$,$);",c,x).x
 assert.deepEqual([model.mesh0H,model.mesh0p0X,model.mesh0p0Z],[12,10,11])
 assert.deepEqual(decode(encode({...pack,x:model})).x,model)
 const a=survey(strToU8('1 2 5\n1 2 7\n2 -5 10'),'xyz',c)
 assert.deepEqual(a.cloud,[[2,5,5],[1,-2,2]])
})
import {fitDelivery,progressLog} from './operations.ts'
test('delivery window adjustment closes gate overrun and moves the dependent unloading',()=>{
 const a=settings({arrival:7}),next=fitDelivery(r,p,a),z=solve(x,next)
 assert.equal(z.jobs[0].dur,34);assert.equal(z.jobs[1].start,34)
 assert.equal(analyze(z,a).flags.some(f=>['queue','gate'].includes(f.kind)),false)
 assert.deepEqual(fitDelivery(z,next,a),next)
 assert.equal(p.duration[0],16)
})
test('progress is compared at the recorded time and unreported tasks remain absent',()=>{
 const actual={0:[r.jobs[0].end,75]}
 const back=decode(encode({...pack,actual}))
 assert.deepEqual(progressLog(r,back.actual),[{i:0,t:r.jobs[0].end,pct:75,planned:100,delta:-25}])
 assert.throws(()=>restore({...pack,actual:{1:[0,101]}}))
})
