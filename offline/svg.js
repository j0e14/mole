// Vector fallback for the offline build's impact lab. Project the same box meshes
// through the Three camera and sort faces from far to near.
import {Vector3,Matrix4} from 'three'
export class SVGRenderer {
 constructor(){this.domElement=document.createElementNS('http://www.w3.org/2000/svg','svg')}
 setSize(w,h){this.w=w;this.h=h;this.domElement.setAttribute('width',w);this.domElement.setAttribute('height',h)}
 render(scene,cam){
  const node=this.domElement
  cam.updateMatrixWorld();scene.updateMatrixWorld()
  const pv=new Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  node.style.background=scene.background.getStyle()
  const faces=[]
  scene.traverseVisible(mesh=>{
   if(!mesh.isMesh&&!mesh.isLineSegments)return
   const g=mesh.geometry,attr=g.attributes.position,idx=g.index,step=mesh.isMesh?3:2
   const mat=pv.clone().multiply(mesh.matrixWorld)
   for(let i=0;i<(idx?idx.count:attr.count);i+=step){
    const vertices=Array.from({length:step},(_,k)=>new Vector3().fromBufferAttribute(attr,idx?idx.getX(i+k):i+k).applyMatrix4(mat))
    if(vertices.some(v=>Math.abs(v.z)>1))continue
    const el=document.createElementNS(node.namespaceURI,step===3?'polygon':'polyline')
    el.setAttribute('points',vertices.map(v=>[(1+v.x)*this.w/2,(1-v.y)*this.h/2]).join(' '))
    el.setAttribute(step===3?'fill':'stroke',mesh.material.color.getStyle())
    faces.push([vertices.reduce((a,b)=>a+b.z,0)/step,el])
   }
  })
  node.replaceChildren(...faces.sort((a,b)=>b[0]-a[0]).map(pair=>pair[1]))
 }
}
