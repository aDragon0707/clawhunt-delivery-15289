import {strict as assert} from 'node:assert'
import {test} from 'node:test'
import {createRequire} from 'node:module'
const root = new URL('../../03_reference_solution/',import.meta.url)
const {buildSync}=createRequire(new URL('package.json',root))('esbuild')
const {fileURLToPath}=await import('node:url')
const source = buildSync({entryPoints:[fileURLToPath(new URL('src/engine.ts',root))],bundle:true,format:'esm',write:false})
const {Relay}=await import('data:text/javascript;base64,'+Buffer.from(source.outputFiles[0].contents).toString('base64'))
const run=(g,n=1800)=>{for(let i=0;i<n;i++)g.step();return g.view()}
test('01 / first prism turns east into south without changing speed, then loses off map',()=>{
 const g=new Relay(1024)
 g.fire()
 const s=run(g,90)
 assert.deepEqual([s.bounces,s.vx,s.vz],[1,0,4])
 assert.equal(run(g).phase,'lost')
})

test('02 / hit three relays, then dock. Flight locks instruments. Reset restores defaults',()=>{
 const g=new Relay(1024)
 g.turn(0);g.turn(2)
 g.fire();g.turn(1)
 const s=run(g)
 assert.deepEqual([s.phase,s.bounces,s.lit,s.score],['cleared',4,3,800])
 g.reset()
 assert.deepEqual(g.view(),new Relay(1024).view())
})

test('03 / linked controls, pause, recoverable losses and three charts',()=>{
 for(const seed of [1024,1025]){
  const g=new Relay(seed)
  g.fire();run(g,22);g.pause()
  const paused=g.view();assert.equal(paused.phase,'paused'); assert.deepEqual(run(g,600),paused)
  g.pause();assert.equal(run(g).phase,'lost')
  g.turn(0);g.turn(2);g.fire();assert.equal(run(g).phase,'cleared')
  g.next();for(const i of [0,2,3,5])g.turn(i)
  g.fire();assert.equal(run(g).phase,'cleared')
  g.next();for(const i of [0,3,4,6,1])g.turn(i)
  g.fire();const s=run(g)
  assert.deepEqual([s.phase,s.score,s.bounces,s.lit],['won',2700,8,5])
  g.restart();assert.deepEqual(g.view(),new Relay(seed).view())
 }
})

// A second model walks a half-unit grid, independent of swept continuous collisions.
const routes=[[0,2],[0,2,3,5],[0,3,4,6,1]]
function grid(chart,mask){
 const m=chart.mirrors.map(p=>p[2])
 for(let n=0;n<m.length;n++)if(mask&(1<<n)){
   m[n]*=-1
   if(chart.link)m[(n+chart.link)%m.length]*=-1
 }
 let x=-10,z=2*chart.start,dir=0,lit=0,bounces=0
 for(let cells=0;cells<96;cells++){
   const [sx,sz]=[[1,0],[0,1],[-1,0],[0,-1]][dir]
   x+=sx;z+=sz
   const at=([a,b])=>x===a*2&&z===b*2
   const mirror=chart.mirrors.findIndex(at)
   if(mirror>=0){dir=(m[mirror]===1?[1,0,3,2]:[3,2,1,0])[dir];bounces++}
   const n=chart.lights.findIndex(at)
   if(n>lit)break
   if(n===lit)lit++
   if(x===10&&z===chart.end*2)return [lit===chart.lights.length,lit,bounces]
   if(Math.abs(x)>10||Math.abs(z)>6)break
 }
 return [false,lit,bounces]
}
test('04 / all 416 switch subsets across both board orientations agree with the grid oracle',()=>{
 let cases=0
 for(const seed of [1024,1025]){
  const game=new Relay(seed)
  for(let stage=0;stage<3;stage++){
   let wins=0
   for(let mask=0;mask<2**game.chart.mirrors.length;mask++){
    game.reset()
    const expected=grid(game.chart,mask)
    for(let n=0;n<game.chart.mirrors.length;n++)if(mask&(1<<n))game.turn(n)
    game.fire()
    const s=run(game)
    const ok=['won','cleared'].includes(s.phase)
    assert.deepEqual([ok,s.lit,s.bounces],expected,'stage '+stage+' mask '+mask)
    if(ok)wins++
    cases++
   }
   assert(wins>0)
   game.reset();routes[stage].forEach(i=>game.turn(i));game.fire();run(game);game.next()
  }
 }
 assert.equal(cases,416)
})
test('05 / repeat the actual state trace for every physics tick',()=>{
 function trace(){
  const g=new Relay(1024),frames=[]
  for(const route of routes){
    route.forEach(i=>g.turn(i));g.fire()
    for(let i=0;i<1440&&g.phase==='running';i++){g.step();frames.push(g.view())}
    assert(['cleared','won'].includes(g.phase))
    g.next()
  }
  return frames
 }
 const moves=trace()
 assert(moves.length>1000)
 assert.deepEqual(moves,trace())
 console.log('replayed ticks',moves.length)
})
