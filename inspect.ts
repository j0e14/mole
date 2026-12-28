import {screening,gain} from './dynamics.ts'
import {positions,mats,phase,instant,stock,compression} from './engine.ts'
import type {Result} from './engine.ts'
export function explain(r:Result,i:number,j:number,ja:boolean){
 const {x,physical:q}=r
 let u=(n:number)=>Number(n.toPrecision(3))
 const estimated=ja?'出典区分：Strata v2 の説明用推定値。実測・規格値ではありません。':'Source: Strata v2 illustrative estimates. No measurement or standard.'
 if(r.b){
 const formula=['etch / trace','variation × fill / 100','drill + smear + εz H / bore','variation × 35 / foil','σ / E_mean × L² / H × balance / 800 × (1 + m) × t','(σ / allow + 25 εz Cu) / adhesion','joint / coverage','drill / hole']
 let data=[
 [q.etch,x.trace],[q.variation,x.fill],[q.drill,q.smear,q.zStrain,x.H,x.hole],[q.variation,x.foil],
 [q.stress,q.meanE,x.L,x.H,x.balance,r.derived['Unit mass'][0],r.jobs[10].nominal/4],
 [q.stress,q.allow,q.zStrain,q.cu,q.adhesion],[q.joint,q.coverage],[q.drill,x.hole]]
 return [formula[j],data[j].map(u).join(' · '),...([4,5].includes(j)&&!x.substrate?['σ ∝ Σ Eᵢ Bᵢ ΔTᵢ · Tg 150 °C · E 20 → 4 GPa · E_mean = Σ Eᵢ ΔTᵢ / ΔT']:[]),...(j===6?[ja?'217°C未満は未溶融として歩留まり0%。':'Below 217°C the unmelted solder gate sets yield to zero.']:[]),ja?'式順の入力。長さ mm、銅厚 µm、応力 MPa、質量 kg。工程時間は基準比。均質積層を仮定。':'In equation order. mm, copper µm, MPa, kg. Relative stage duration, homogeneous laminate.',estimated]
 }
 let [a,z]=positions(x.distance,x)[i],d=Math.max(1,Math.hypot(a,z)),s=Math.hypot(a-x.yardX,z-x.yardZ),k=screening(x,q.edges,a,z,[3,13,1.5,1.5,1.5,1.5][i],i),b=j===2?k.dust:k.sound,w=x.wind*Math.cos(Math.atan2(z,a)-x.direction*Math.PI/180)
 let formulas=['55 P T G × H(f) / r^1.12','101 + 10 log₁₀(P B exp(w/40)) − 20 log₁₀(r)','D B exp(w/12 − 0.07 R) / (1+r/6)²','max(S_pad, 0.6 S_pad + S_frame) · S = p√A(1+0.015 R)/[E(1+(d/R₀)²)]','S(d) − S(d+4 m)','½ diagonal + vt + Ft²/(2m) + 2ev′t + v′²/(2gμ) · t=u/g, v′=v+Ft/m','max(p / (1+(d/5)²), p_frame / (1+(r/R₀)²))']
 let soil='p='+u(q.pressure)+' kPa · A='+x.area+' m² · E='+q.soilE+' MPa · d='+u(s)+' m · R='+x.rain+' mm/h · frame '+q.frame+' kPa · r='+u(d)+' m · R₀='+u(q.radius)+' m'
 let inputs=['P='+u(r.peak)+' · T='+q.trans+' · G='+q.soilT+' · H='+u(i<2?gain(x.frequency,[6,3][i],[.05,.04][i]):1)+' · r='+u(d)+' m',
 'P='+u(r.peak)+' · B='+u(b)+' · w='+u(w)+' m/s · r='+u(d)+' m · N='+x.night,
 'D='+u(r.dose)+' idx·min · B='+u(b)+' · w='+u(w)+' m/s · R='+x.rain+' mm/h · r='+u(d)+' m',
 soil,soil+' · S(d)='+u(r.rows[i][3]??0)+' mm',
 'C'+(q.checks[i].id+1)+' · v='+u(q.craneStats[q.checks[i].id].release)+' m/s · F='+u(q.liftWind)+' N · h='+x.drop+' m · m='+u(q.payload)+' kg · u='+u(q.fall)+' m/s · e='+q.e+' · μ='+u(q.mu)+' · g=9.81 m/s²',
 soil]
 let assumptions=ja?['共通音源位置からの距離減衰。材料・地盤伝達係数を乗算。','等価点音源。夜間は比較閾値を下げる。','風下成分と降雨による相対曝露。','均質な地盤と正方形の支持面。','4 m離れた2地点の沈下差。','落下、反発、滑りの概算。閾値は吊り荷軌跡から対象までの最短水平距離。管は地表投影での到達判定のみ。','均質な地盤での追加圧力の近似。']:['Point attenuation with material and ground transmission.','Equivalent source. Night lowers the screening limit.','Relative dose with wind projection and rain.','Uniform ground and square support.','Difference across 4 m.','Flight, rebound and skid. Minimum horizontal clearance from the loaded path. Pipe impact screened at surface only.','Uniform ground pressure attenuation.']
 return [formulas[j],inputs[j],assumptions[j],estimated]
}
export function readout(r:Result,t:number,ja:boolean,l:number){
 let num=(v:number)=>Number(v.toPrecision(3))
 if(!r.b){
 let pipe=instant(r,3,t),edge=instant(r,5,t),person=instant(r,4,t),q=r.physical
 let value=[num(Number(pipe[0]))+' mm/s',edge[1]==null?'—':num(edge[1])+' dB',num(Number(person[2]))+' idx·min',num(q.settle*compression(r,t))+' mm',num(Number(pipe[5]))+' m',num(q.pressure*stock(r,t))+' kPa'][l]
 return [(ja?['管の振動','境界騒音','歩行者粉塵','荷重点沈下','落下到達','資材圧']:['Pipe vibration','Boundary noise','Pedestrian dust','Pad settlement','Fall envelope','Stock pressure'])[l]+' '+value,(ja?'管応力 ':'Pipe Δσ ')+num(Number(pipe[6]))+' kPa']
 }
 const p=(i:number)=>phase(r,i,t),q=r.physical
 return p(9)>0?[(ja?'温度差 ':'ΔT ')+num((r.x.temp-25)*p(10))+' K',(ja?'反り ':'Warp ')+num(q.warp*p(10))+' mm']:p(4)>0?[(ja?'残留指数 ':'Smear ')+num(q.smear*p(3)),(ja?'銅厚偏差 ':'Cu spread ')+num(q.variation*r.x.foil*p(5))+' µm']:p(2)>0?[(ja?'穴ずれ指数 ':'Drift ')+num(p(2)*q.drill),(ja?'ビア欠陥指数 ':'Via index ')+num(Number(instant(r,0,t)[2]))]:[(ja?'積層 ':'Lamination ')+Math.round(100*p(1))+'%',r.x.layers+(ja?' 層':' layers')]
}
