export type Point = [number,number]
export type Mirror = [number,number,number]
export type Chart = {
 name:string; caption:string; start:number; end:number
 mirrors:Mirror[]; lights:Point[]; link:number
}
export const charts:Chart[]=[
 {name:'白礁港',caption:'每次只转动一面反射镜。',start:1,end:1,link:0,
  mirrors:[[-2.5,1,1],[-2.5,-2,-1],[2,-2,-1],[2,1,1]],
  lights:[[-2.5,-.5],[0,-2],[2,-.5]]},
 {name:'双潮湾',caption:'每面镜子联动下一个字母，末尾接回 A。',start:-1,end:1,link:1,
  mirrors:[[-3,-1,1],[-3,2,-1],[0,2,1],[0,-2,-1],[3,-2,-1],[3,1,-1]],
  lights:[[-3,.5],[-1.5,2],[0,0],[3,-.5]]},
 {name:'回声海峡',caption:'联动后第 2 面镜子（A 带动 C），末尾循环。可重复折返。',start:2,end:0,link:2,
  mirrors:[[-3,2,1],[-3,-2,-1],[3,-2,-1],[3,0,-1],[-1,0,1],[-1,2,-1],[3,2,-1]],
  lights:[[-3,0],[0,-2],[1,0],[1,2],[3,1]]},
]
export function chartFor(stage:number,seed:number):Chart{
 const chart=charts[stage], flip=seed%2 ? -1 : 1
 return {...chart,start:chart.start*flip,end:chart.end*flip,
  mirrors:chart.mirrors.map(([x,z,m])=>[x,z*flip,m*flip]),
  lights:chart.lights.map(([x,z])=>[x,z*flip])}
}
