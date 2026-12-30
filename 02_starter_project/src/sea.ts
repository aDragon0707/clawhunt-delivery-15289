import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type {Chart,Point} from './charts'
import type {Relay} from './engine'

const navy=0x123447, ivory=0xfff0c9, coral=0xfc5028, mint=0x68ffcd
const tau=2*Math.PI
function paintSea(seed:number){
 const canvas=document.createElement('canvas')
 canvas.width=1600;canvas.height=900
 const c=canvas.getContext('2d')!
 const grad=c.createLinearGradient(0,0,350,900)
 grad.addColorStop(0,'#1e8fa0');grad.addColorStop(.5,'#0d748d');grad.addColorStop(1,'#095575')
 c.fillStyle=grad;c.fillRect(0,0,1600,900)
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 for(let n=0;n<2700;n++){
   c.fillStyle=rand()<.5?'#6cf2db23':'#09384919'
   c.fillRect(rand()*1600,rand()*900,rand()*29+2,rand()*3+1)
 }
 c.strokeStyle='#a7f7ef28';c.lineWidth=1.7;c.setLineDash([5,7])
 for(let i=-5;i<=5;i++){
  const x=800+i*1600/11.5
  c.beginPath();c.moveTo(x,14);c.lineTo(x,886);c.stroke()
 }
 for(let j=-3;j<=3;j++){
  const y=450+j*900/6.6
  c.beginPath();c.moveTo(12,y);c.lineTo(1588,y);c.stroke()
 }
 c.setLineDash([])
 for(let i=0;i<45;i++){
   const x=rand()*1550,y=rand()*900
   c.strokeStyle='#97f3e678';c.lineWidth=2.8;c.beginPath();c.moveTo(x,y)
   c.quadraticCurveTo(x+9,y+9,x+18,y);c.quadraticCurveTo(x+27,y+9,x+36,y);c.stroke()
 }
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 return tex
}
export class Sea{
 private scene=new T.Scene()
 private camera=new T.OrthographicCamera(-6,6,4,-4,.1,80)
 private renderer:T.WebGLRenderer
 private field=new T.Group()
 private glass:T.Group[]=[]
 private lights:T.MeshStandardMaterial[]=[]
 private star!:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
 private beam=new T.Group()
 private overhead=false
 private width=1
 private height=1
 private pathKey=''
 private readonly materials=new Map<number,T.MeshStandardMaterial>()
 constructor(private canvas:HTMLCanvasElement,seed:number){
   const gl=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
   this.renderer=gl
   gl.setPixelRatio(Math.min(1.6,devicePixelRatio))
   const sun=new T.DirectionalLight(0xffebcd,2.05)
   sun.position.set(-6,10,-3)
   this.scene.add(new T.HemisphereLight(0xfffcf9,0x90bcc5,1.88),sun,this.field,this.beam)
   this.box(this.scene,0,-.52,0,12,.46,7.08,navy,.19)
   this.box(this.scene,0,-.28,0,11.98,.28,7.06,0xf39d51,.13)
   this.box(this.scene,0,-.16,0,11.95,.24,7.02,ivory,.11)
   this.box(this.scene,0,-.05,0,11.64,.1,6.73,navy,.05)
   const sea=new T.Mesh(new T.PlaneGeometry(11.5,6.6),new T.MeshBasicMaterial({map:paintSea(seed)}))
   sea.rotation.x=-Math.PI/2;sea.position.y=.01;this.scene.add(sea)
   for(const a of [-1,1])for(const b of [-1,1]){
     this.disc(this.scene,a*5.84,.001,b*3.39,.055,.09,navy)
     this.islet(a*4.82,b*2.43,.69+(a+b)*.065)
   }
   this.boat(-4.25,.05,.21)
   this.boat(4.12,-1.07,-.45)
   this.resize()
 }
 private material(color:number){
   if(!this.materials.has(color))this.materials.set(color,new T.MeshStandardMaterial({color,roughness:.67}))
   return this.materials.get(color)!
 }
 private add(parent:T.Object3D,geo:T.BufferGeometry,x:number,y:number,z:number,color:number){
   const o=new T.Mesh(geo,this.material(color))
   o.position.set(x,y,z);parent.add(o);return o
 }
 private box(p:T.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,c:number,r=.03){
   return this.add(p,new RoundedBoxGeometry(w,h,d,2,r),x,y,z,c)
 }
 private disc(p:T.Object3D,x:number,y:number,z:number,r:number,h:number,c:number,bottom=r,n=36){
   return this.add(p,new T.CylinderGeometry(r,bottom,h,n),x,y,z,c)
 }
 private circle(p:T.Object3D,x:number,y:number,z:number,r:number,c:number,t=.022){
   const ring=this.add(p,new T.TorusGeometry(r,t,6,44),x,y,z,c)
   ring.rotation.x=Math.PI/2;return ring
 }
 private islet(x:number,z:number,r:number){
   const g=new T.Group();g.position.set(x,0,z);this.scene.add(g);g.scale.setScalar(r)
   this.disc(g,0,.02,0,1,.021,0x4bced1,1,12).scale.z=.73
   this.disc(g,0,.085,0,.79,.11,0xe5bc79,.9,11).scale.z=.7
   this.disc(g,0,.155,0,.66,.06,0x67ad79,.73,10).scale.z=.6
   for(const [a,b,h] of [[-.31,.09,.35],[.03,-.1,.56],[.28,.12,.27]]){
     this.disc(g,a,.29,b,.04,.24,0x744835)
     this.disc(g,a,.36+h*.25,b,0,h,0x125954,.23,7)
     this.disc(g,a,.51+h*.25,b,0,h*.88,0x21846a,.18,7)
   }
   for(const a of [-1,1])this.add(g,new T.DodecahedronGeometry(.18),a*.65,.2,.03,0x909389)
 }
 private boat(x:number,z:number,angle:number){
   const g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;this.scene.add(g)
   this.box(g,0,.09,0,.28,.12,.6,coral,.06)
   this.box(g,0,.155,0,.26,.07,.56,ivory)
   this.box(g,0,.23,.02,.22,.15,.22,navy)
   this.box(g,0,.32,.02,.23,.05,.24,ivory)
   for(const side of [-1,1])this.box(g,side*.23,.04,.32,.02,.02,.4,0x71e6db).rotation.y=side*.38
 }
 private lighthouse(z:number){
   const g=new T.Group();this.field.add(g);g.position.set(5,0,z)
   this.disc(g,0,.09,0,.46,.15,navy,.51,10)
   this.disc(g,0,.19,0,.44,.055,ivory)
   this.disc(g,0,.36,0,.235,.31,ivory,.29)
   this.disc(g,0,.6,0,.2,.18,coral,.235)
   this.disc(g,0,.79,0,.16,.21,ivory,.2)
   this.disc(g,0,.93,0,.27,.08,navy)
   this.disc(g,0,1.065,0,.16,.19,0xffbf3d)
   this.disc(g,0,1.25,0,.025,.19,coral,.27,12)
   this.circle(g,0,.056,0,.56,0xffd478)
 }
 private clear(group:T.Group){
   group.traverse(obj=>{if(obj instanceof T.Mesh)obj.geometry.dispose()});group.clear()
 }
 load(chart:Chart){
   this.clear(this.field);this.pathKey=''
   for(const mat of this.lights)mat.dispose()
   this.lights=[];this.glass=[]
   this.lighthouse(chart.end)
   const z=chart.start
   this.disc(this.field,-5,.1,z,.43,.16,navy)
   this.circle(this.field,-5,.19,z,.34,mint,.05)
   this.disc(this.field,-5,.18,z,.28,.06,0x167a80)
   for(let i=0;i<6;i++)this.box(this.field,-4.38+i*.23,.09,z,.12,.025,.04,mint)
   for(const [x,z] of chart.mirrors){
     this.disc(this.field,x,.1,z,.585,.15,navy,.615)
     this.disc(this.field,x,.2,z,.53,.11,0x18606b)
     this.circle(this.field,x,.23,z,.535,0x97ded9,.037)
     const group=new T.Group();group.position.set(x,0,z)
     this.box(group,0,.33,0,1.26,.2,.17,ivory,.06)
     this.box(group,0,.442,0,1.12,.03,.078,0x80ffe5)
     for(const s of [-1,1])this.disc(group,s*.56,.37,0,.092,.215,coral)
     this.field.add(group);this.glass.push(group)
   }
   for(const [x,z] of chart.lights){
     this.circle(this.field,x,.05,z,.39,0x7ddbcc,.015)
     this.disc(this.field,x,.13,z,.31,.14,navy)
     this.disc(this.field,x,.2,z,.31,.09,coral)
     const lamp=this.disc(this.field,x,.29,z,.27,.12,0xffc246)
     lamp.material=lamp.material.clone();this.lights.push(lamp.material)
     this.circle(this.field,x,.34,z,.255,ivory)
   }
   this.star=this.add(this.field,new T.SphereGeometry(.14,18,12),-5,.48,chart.start,0xfff9c0)
   this.star.material.emissive.setHex(0xffb957)
 }
 resize(){
   const {clientWidth:w,clientHeight:h}=this.canvas
   this.width=w||1;this.height=h||1
   const c=this.camera,range=Math.max(12.45,this.width/this.height*(this.overhead?7.7:6.85))
   c.left=-range/2;c.right=range/2;c.top=range*this.height/this.width/2;c.bottom=-c.top
   c.position.set(0,19,this.overhead?.01:12);c.lookAt(0,0,0)
   c.updateProjectionMatrix();c.updateMatrixWorld()
   this.renderer.setSize(this.width,this.height,false)
 }
 angle(){this.overhead=!this.overhead;this.resize();return this.overhead}
 label(el:HTMLElement,x:number,y:number,z:number,r=0){
   const pos=new T.Vector3(x,y,z).project(this.camera)
   el.style.left=(1+pos.x)*50+'%';el.style.top=(1-pos.y)*50+'%'
   if(r){
     const d=this.width*r/this.camera.right
     el.style.width=d+'px';el.style.height=d*(this.overhead?1:.86)+'px'
   }
 }
 private ray(a:Point,b:Point,index:number){
   const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz)

   const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2
   const bar=this.beam.children[index]??this.add(this.beam,new T.BoxGeometry(1,.038,.064),0,.47,0,0xffe170)
   bar.visible=length>.001;bar.position.set(x,.47,z)
   bar.scale.x=length;bar.rotation.y=-Math.atan2(dz,dx)
 }
 render(g:Relay){
   this.star.position.set(g.x,.48,g.z)
   this.glass.forEach((mesh,i)=>mesh.rotation.y=-g.chart.mirrors[i][2]*Math.PI/4)
   this.lights.forEach((m,i)=>m.color.setHex(i<g.lit?mint:0xffc246))
   const key=g.stage+'-'+g.bounces+'-'+g.ticks
   if(this.pathKey!==key){
     this.pathKey=key;this.beam.children.forEach(mesh=>mesh.visible=false)
     g.route.forEach((p,i)=>this.ray(p,g.route[i+1]??[g.x,g.z],i))
   }
   this.renderer.render(this.scene,this.camera)
 }
}
