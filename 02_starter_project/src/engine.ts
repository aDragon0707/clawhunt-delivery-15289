import {chartFor} from './charts'
import type {Point,Chart} from './charts'
export const HZ=120
type Phase='ready'|'running'|'lost'|'paused'|'cleared'|'won'
// This is the public interface the supplied board expects. Add your own simulation here.
export class Relay {
 phase:Phase='ready'
 x=-5;z=1;vx=0;vz=0;ticks=0;stage=0;misses=0;lit=0;bounces=0;score=0;reason=''
 route:Point[]=[]
 chart:Chart
 constructor(public seed=1024){
   this.chart=chartFor(0,seed);this.z=this.chart.start
 }
 turn(_index:number){/* TODO rotate and couple */}
 fire(){/* TODO launch */}
 pause(){/* TODO freeze and resume */}
 next(){/* TODO guard level changes */}
 step(){/* TODO advance 1 / HZ */}
 reset(){/* TODO clear one chart */}
 restart(){/* TODO reset all charts */}
 view(){
   const {seed,stage,phase,x,z,vx,vz,bounces,lit,ticks,score,misses,reason}=this
   return {seed,stage,phase,x,z,vx,vz,bounces,lit,ticks,score,misses,reason,
     angles:this.chart.mirrors.map(m=>m[2])}
 }
}
