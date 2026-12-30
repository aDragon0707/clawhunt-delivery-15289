import {chartFor,charts} from './charts'
import type {Chart,Mirror,Point} from './charts'
export const HZ=120
type Phase='ready'|'running'|'lost'|'paused'|'cleared'|'won'
const EPS=1e-8
const near=(x:number,z:number,[a,b]:Point)=>Math.hypot(x-a,z-b)<.28
// Intersect the swept pulse (point model) with each finite mirror.
// A unit slope lets us reflect v by swapping components and applying the slope sign.
function hit(x:number,z:number,dx:number,dz:number,mirror:Mirror){
 const [a,b,m]=mirror, denominator=dz-m*dx
 if(Math.abs(denominator)<EPS)return null
 const fraction=(m*(x-a)-(z-b))/denominator
 if(fraction<=EPS||fraction>1+EPS||Math.abs(x+fraction*dx-a)>.48)return null
 return Math.min(1,fraction)
}
export class Relay {
 chart:Chart
 stage=0; seed:number
 phase:Phase='ready'
 x=-5; z=0; vx=0; vz=0; bounces=0; ticks=0; lit=0; misses=0; bank=0
 reason=''; route:Point[]=[]
 constructor(seed=1024){
   this.seed=seed>>>0
   this.chart=chartFor(0,this.seed)
   this.reset()
 }
 get score(){return this.bank+this.lit*100+(['cleared','won'].includes(this.phase)?500:0)}
 private align(){
   this.x=-5;this.z=this.chart.start;this.vx=this.vz=0
   this.phase='ready';this.lit=0;this.ticks=0;this.bounces=0;this.reason=''
   this.route=[[this.x,this.z]]
 }
 reset(){
   this.chart=chartFor(this.stage,this.seed); this.misses=0; this.align()
 }
 turn(index:number){
   if(!['ready','lost'].includes(this.phase)||!Number.isInteger(index)||!this.chart.mirrors[index])return
   if(this.phase==='lost')this.align()
   const {mirrors,link}=this.chart
   mirrors[index][2]*=-1
   if(link)mirrors[(index+link)%mirrors.length][2]*=-1
 }
 pause(){
   if(this.phase==='running')this.phase='paused'
   else if(this.phase==='paused')this.phase='running'
 }
 next(){
   if(this.phase!=='cleared')return
   this.bank=this.score;this.stage++;this.reset()
 }
 restart(){
   this.bank=0;this.stage=0;this.reset()
 }
 fire(){
   if(this.phase!=='ready'&&this.phase!=='lost')return
   this.align();this.vx=4;this.phase='running'
 }
 private lose(reason:string){
   this.phase='lost';this.misses++;this.reason=reason
 }
 step(){
   if(this.phase!=='running')return
   this.ticks++
   const dx=this.vx/HZ,dz=this.vz/HZ
   let moved=false
   for(const mirror of this.chart.mirrors){
     const fraction=hit(this.x,this.z,dx,dz,mirror)
     if(fraction===null)continue
     this.x+=dx*fraction; this.z+=dz*fraction
     this.route.push([this.x,this.z]); this.bounces++
     const m=mirror[2]
     ;[this.vx,this.vz]=[m*this.vz||0,m*this.vx||0]
     this.x+=this.vx/HZ*(1-fraction); this.z+=this.vz/HZ*(1-fraction)
     moved=true;break
   }
   if(!moved){this.x+=dx;this.z+=dz}
   const lights=this.chart.lights
   const index=lights.findIndex(p=>near(this.x,this.z,p))
   if(index>this.lit)return this.lose('信标顺序错误')
   if(index===this.lit)this.lit++
   if(near(this.x,this.z,[5,this.chart.end])){
     if(this.lit!==lights.length)return this.lose('还有信标没有点亮')
     this.phase=this.stage===charts.length-1?'won':'cleared'
   }else if(Math.abs(this.x)>5.4||Math.abs(this.z)>3.05)this.lose('光束驶出航道')
   else if(this.ticks>=HZ*12)this.lose('光束耗尽')
 }
 view(){
   const {seed,stage,phase,x,z,vx,vz,bounces,lit,ticks,score,misses,reason}=this
   return {seed,stage,phase,x,z,vx,vz,bounces,lit,ticks,score,misses,reason,
     angles:this.chart.mirrors.map(m=>m[2])}
 }
}
