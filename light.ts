import * as T from 'three'
export function skyAt(night:number,start:number,t:number){
 const hour=(start+t/60)%24, dark=!!night||hour<5.5||hour>=19.5
 const elevation=Math.max(.06,Math.sin(Math.PI*(hour-5.5)/14))
 return {hour,night:dark,alt:dark?.65:.32+1.35*elevation**2,warm:dark?0:1-elevation,sky:dark?0x243346:0xbcc7ca}
}
export const vertex=`
 attribute vec4 tint;
 varying vec4 tone;
 varying vec3 world;
 varying float eyeDepth;
 void main(){
   world=position;
   tone=tint;
   vec4 view=modelViewMatrix*vec4(position,1.);
   eyeDepth=-view.z;
   gl_Position=projectionMatrix*view;
 }`
export const fragment=`
 varying vec4 tone;
 varying vec3 world;
 varying float eyeDepth;
 uniform sampler2D shadowData;
 uniform mat4 sunView;
 uniform vec3 sun;
 uniform float warm,night,lit,span;
 float hash(vec2 p){
  vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
 }
 float noise(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
 }
 float vis(float nl){
  vec3 p=(sunView*vec4(world,1.)).xyz*.5+.5;
  if(max(abs(p.x-.5),abs(p.y-.5))>.498)return 1.;
  float v=0.;
  float bias=.00023+(.00063*(1.-nl))*span/50.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
   float z=texture2D(shadowData,p.xy+vec2(float(i),float(j))*.00074).x;
   v+=step(p.z-bias,z);
  }
  return v/9.;
 }
 void main(){
  if(lit<.5){gl_FragColor=tone;return;}
  vec3 base=tone.rgb;
  vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
  float nl=max(0.,dot(normal,sun));
  float sky=abs(normal.y);
  vec2 p=world.xz;
  float visibility=vis(nl);
  float grain=hash(floor(gl_FragCoord.xy))-.5;
  float stains=noise(p*.62)+.43*noise(p*2.4)-.718;
  bool surface=world.y<.35&&sky>.85;
  bool amber=base.r>.82&&base.g>.38&&base.b<.42;
  bool lamp=base.r>.965&&base.g>.747&&base.b>.42&&base.b<.74;
  if(surface){
    base*=1.+.115*grain+stains*(base.r>base.b+.08?.24:.12);
    if(base.r>base.b+.09)base+=vec3(.047,.034,.022)*sin(p.x*4.+noise(p*.38)*4.);
  }else{
    base*=1.+grain*.038;
    if(amber)base*=.98+.12*noise(3.*(world.xz+world.y));
  }
  vec3 fill=vec3(.58,.64,.72)+sky*.03;
  vec3 key=mix(vec3(.54,.52,.45),vec3(.68,.51,.31),warm);
  vec3 day=base*(fill+key*visibility*(.16+.84*nl));
  vec3 dusk=base*vec3(.32,.43,.61)*(.79+.29*visibility);
  float pool=1.-smoothstep(1.,10.,length(vec2(mod(p.x+6.,12.)-6.,abs(p.y)-4.)));
  dusk+=base*vec3(.85,.68,.41)*pool*(.42+.58*visibility);
  vec3 rgb=mix(day,dusk,night);
  if(amber)rgb=mix(rgb,base,.43);
  if(lamp)rgb=mix(base,vec3(1.,.83,.53),night);
  if(tone.a<.99)rgb=mix(rgb,base,.8);
  float fog=smoothstep(6.,57.,eyeDepth-1100.);
  gl_FragColor=vec4(mix(rgb,mix(vec3(.76,.81,.84),vec3(.15,.20,.28),night),fog*.65),tone.a);
 }`
export class SunPass{
 shadow=new T.WebGLRenderTarget(1280,1280,{depthTexture:new T.DepthTexture(1280,1280),minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 eye=new T.OrthographicCamera(-50,50,50,-50,1,480)
 depth=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
 uniforms={lit:{value:0},shadowData:{value:this.shadow.depthTexture},sunView:{value:new T.Matrix4()},sun:{value:new T.Vector3()},night:{value:0},warm:{value:0},span:{value:50}}
 set(r:T.WebGLRenderer,sky:ReturnType<typeof skyAt>|null,span:number){
  const u=this.uniforms
  u.lit.value=+!!sky;r.setClearColor(sky?.sky??0xe6ecf2)
  if(!sky)return
  u.night.value=+sky.night;u.warm.value=sky.warm;u.span.value=span
  const c=this.eye
  c.position.set(-.78,sky.alt,.62).normalize().multiplyScalar(210)
  u.sun.value.copy(c.position).normalize()
  c.lookAt(0,0,0);c.left=c.bottom=-span;c.right=c.top=span
  c.updateProjectionMatrix();c.updateMatrixWorld()
  u.sunView.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
 }
 draw(r:T.WebGLRenderer,s:T.Scene,g:T.BufferGeometry,n:number){
  if(!this.uniforms.lit.value||!n)return
  s.overrideMaterial=this.depth;g.setDrawRange(0,n)
  r.setRenderTarget(this.shadow);r.render(s,this.eye);r.setRenderTarget(null);s.overrideMaterial=null
 }
 dispose(){this.shadow.dispose();this.depth.dispose()}
}
