// SI, except modulus and representative stress in MPa. Every coefficient is an
// uncalibrated scenario assumption. Group is the 1-based audit category.
export type Mode='yield'|'split'|'shatter'|'retain'|'peel'|'crush'|'elastic'|'soil'|'creep'|'pipe'|'absorb'
function card(group:number,en:string,ja:string,rho:number,E:number,strength:number,mu:number,bounce:number,damping:number,mode:Mode,color:string,energy:number,alpha:number){
 return {group,en,ja,rho,E,strength,mu,bounce,damping,mode,color,energy,alpha}
}
export const materials=[
 card(1,'Steel','鋼材',7850,205000,156,.35,.38,.02,'yield','#456991',320,12),
 card(5,'Plain concrete','無筋コンクリート',2400,25000,3.2,.60,.18,.03,'shatter','#989891',8,10),
 card(7,'Timber','木材',550,10000,9,.48,.32,.04,'split','#c48445',48,5),
 card(3,'Aluminium','アルミ',2700,69000,150,.45,.30,.002,'yield','#93afc4',180,23),
 card(2,'Stainless steel','ステンレス鋼',7930,193000,205,.5,.33,.003,'yield','#7a8c9b',400,17),
 card(4,'Copper','銅',8960,110000,70,.53,.2,.003,'yield','#c77444',150,17),
 card(6,'Reinforced concrete','鉄筋コンクリート',2450,28000,7,.6,.14,.04,'retain','#788789',32,10),
 card(8,'Glulam','集成材',500,11500,21,.5,.28,.04,'split','#d9aa66',60,5),
 card(8,'CLT','直交集成板',480,9500,12,.51,.24,.045,'peel','#bc804b',32,8),
 card(9,'Float glass','フロートガラス',2500,71000,18,.25,.48,.003,'shatter','#59bfcf',3,9),
 card(9,'Laminated glass','合わせガラス',2480,63000,17,.3,.12,.085,'retain','#4d99a6',5,9),
 card(10,'PVC pipe','硬質塩ビ管',1400,3000,45,.4,.33,.05,'pipe','#5289bc',42,65),
 card(11,'Rubber bearing','防振ゴム',1150,3,1.5,.89,.74,.13,'elastic','#303947',500,170),
 card(12,'CFRP','炭素繊維複合材',1580,135000,45,.36,.27,.01,'peel','#3e505b',26,1),
 card(12,'GFRP','ガラス繊維複合材',1930,30000,35,.38,.22,.014,'peel','#83af89',32,9),
 card(13,'Masonry','組積造',2050,8000,.3,.63,.13,.04,'split','#b05b43',7,7),
 card(14,'Asphalt','アスファルト',2350,3200,1.5,.7,.08,.1,'creep','#525b64',35,25),
 card(15,'Clay','粘土',1700,9,.04,.3,.05,.12,'soil','#a37c60',4,0),
 card(16,'Sand','砂質土',1900,28,.15,.45,.11,.075,'soil','#d8ae72',3,0),
 card(17,'Rock','岩盤',2600,8000,2,.72,.15,.016,'crush','#747981',55,8),
 card(18,'FR-4','FR-4',1850,22000,30,.35,.27,.015,'peel','#13816e',16,14),
 card(19,'SAC305','鉛フリーはんだ',7380,48000,44,.35,.12,.04,'creep','#899eac',23,22),
 card(20,'Ductile iron','ダクタイル鋳鉄',7150,165000,260,.46,.22,.006,'pipe','#485763',190,11),
 card(21,'Mineral wool','ロックウール',80,.5,.01,.5,.025,.35,'absorb','#c7b863',9,7),
 card(22,'Crushed stone','砕石',2050,120,.45,.6,.12,.06,'soil','#8b8782',6,0),
 card(23,'Polyimide','ポリイミド',1420,3000,210,.4,.17,.03,'peel','#e59624',48,35)
]
export const stockIDs=[0,1,2,3,4,5,6,7,8,9,10,13,14,15]
export const modes:Record<Mode,[string,string]>={
 yield:['Ductile · yield index','延性・降伏指標'],split:['Longitudinal split','割裂'],shatter:['Brittle fragments','脆性分割'],retain:['Linked segments','連結片の保持'],peel:['Layer separation','層間剥離'],crush:['Local crushing','局部圧壊'],elastic:['Elastic rebound','弾性反発'],soil:['Compaction / spread','圧密・分散'],creep:['Time-dependent strain','時間依存ひずみ'],pipe:['Ring deflection','環の扁平化'],absorb:['Porous compression','多孔質圧縮']
}
export function response(id:number,pressure:number,temp:number,seconds:number,wet:number){
 const m=materials[id],water=Math.min(1,wet/30),hot=Math.max(0,temp-20)
 const factor=id===16?Math.max(.06,Math.exp(-hot/20)):id===20&&temp>150?4/22:id===11?Math.max(.2,1-hot/90):id===21?Math.max(.1,1-hot/210):1
 const E=m.E*factor,creep=m.mode==='creep'?1+Math.log1p(seconds)*(.1+hot/300):1
 const compliance=id===17?.35+.65*(1-Math.exp(-seconds/120)):id===18?1+water*.65:id===24?1+.2*water:1
 const strain=pressure/1000/E*creep*compliance
 const transverse=[2,7,8].includes(id)?pressure/1000/500:strain
 const ring=m.mode==='pipe'?pressure/1000/(.002*E+3):0
 const expansion=(id===20?(Math.min(130,hot)*60+Math.max(0,hot-130)*260):hot*m.alpha)*1e-6
 const absorption=id===23?.85*(1-.72*water):0
 const energy=m.energy*factor*(id===25?1-.45*water:1)
 return {E,strain,transverse,ring,expansion,absorption,energy,creep,compliance}
}
