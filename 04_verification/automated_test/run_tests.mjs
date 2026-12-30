import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join} from 'node:path'

const base=fileURLToPath(new URL('../../',import.meta.url))
const out=process.env.QA_OUT||join(base,'test-results')
mkdirSync(out,{recursive:true})
const ref=createRequire(join(base,'03_reference_solution','package.json'))
const {chromium}=ref('playwright')
const {preview}=await import(pathToFileURL(ref.resolve('vite/package.json').replace(/package\.json$/,'dist/node/index.js')).href)
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAY_BROWSER||undefined,
 args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
async function exercise(folder){
 const server=await preview({root:join(base,folder),configFile:false,logLevel:'error',
  preview:{host:'127.0.0.1',port:0,open:false}})
 const page=await browser.newPage({viewport:{width:1060,height:690}})
 const errors=[],events=[]
 const state=()=>page.evaluate(()=>window.relayState())
 const check=async name=>{const s=await state();events.push({name,...s});return s}
 const wait=async phase=>page.waitForFunction(p=>window.relayState().phase===p,phase,{timeout:42000})
 const key=k=>page.keyboard.press(k)
 const shot=path=>page.screenshot({path:join(out,folder+'-'+path+'.png')})
 const record={folder,events,errors,checks:[],passed:false}
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
 try{
  const url='http://127.0.0.1:'+server.httpServer.address().port+'/?seed=1024'
  await page.goto(url,{timeout:60000})
  await page.waitForFunction(()=>!!window.relayState,null,{timeout:15000})
  record.webgl=await page.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2')
    return !!gl&&!gl.isContextLost()&&gl.getError()===gl.NO_ERROR})
  assert(record.webgl);assert.deepEqual(errors,[])
  const initial=await check('initial')
  assert.deepEqual([initial.seed,initial.phase,initial.score,initial.angles],[1024,'ready',0,[1,-1,-1,1]])
  await shot('start');record.checks.push('boot')
  await page.locator('#fire').click()
  const first=await check('default-launch')
  assert.equal(first.phase,'running','launch must change phase')
  await wait('lost');await shot('lost')
  const fail=await check('off-course')
  assert.deepEqual([fail.bounces,fail.lit,fail.misses,fail.vx,fail.vz],[1,0,1,0,4])
  await key('r');assert.deepEqual(await state(),initial);record.checks.push('loss-reset')
  await page.locator('#markers button').first().click()
  await key('c')
  assert.deepEqual((await state()).angles,[-1,-1,1,1])
  await key('Space');await key('Space')
  const paused=await check('paused')
  assert.equal(paused.phase,'paused')
  await shot('paused');await key('b')
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  assert.deepEqual(await state(),paused);await key('Space')
  await wait('cleared')
  const one=await check('chart-1')
  assert.deepEqual([one.score,one.lit,one.bounces],[800,3,4])
  await shot('harbor');record.checks.push('turn-pause-chart1')
  await key('Space')
  for(const k of 'acdf')await key(k)
  await page.locator('#fire').click()
  await shot('interaction');await wait('cleared')
  const two=await check('chart-2')
  assert.deepEqual([two.score,two.lit,two.bounces],[1700,4,6])
  record.checks.push('chart2')
  await key('Space')
  await page.locator('#camera').click()
  await page.locator('#sound').click()
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false')
  await page.setViewportSize({width:390,height:844})
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  for(const k of 'adegb')await page.locator('#dials button').nth(k.charCodeAt(0)-97).click()
  await page.locator('#fire').click()
  await shot('mobile');await wait('won')
  const three=await check('chart-3')
  assert.deepEqual([three.score,three.lit,three.bounces],[2700,5,8])
  assert.equal(await page.locator('#score').innerText(),'2700')
  await shot('won')
  await key('Shift+r');assert.deepEqual(await state(),initial)
  assert.deepEqual(errors,[])
  record.checks.push('chart3-mobile','new-game')
  record.passed=true
 }catch(e){record.failure=e.message.split('\n')[0];await shot('failure').catch(()=>{});console.log(folder,record.failure)}
 finally{
   writeFileSync(join(out,folder+'.json'),JSON.stringify(record,null,2))
   await page.close()
   await server.close()
 }
 return record
}
try{
 const starter=await exercise('02_starter_project')
 const solution=await exercise('03_reference_solution')
 console.log('Starter:',starter.passed,starter.checks,'Reference:',solution.passed,solution.checks)
 assert.equal(starter.passed,false)
 assert.equal(starter.failure,'launch must change phase')
 assert.deepEqual(starter.checks,['boot'])
 assert.deepEqual(starter.errors,[])
 assert.equal(solution.passed,true)
 console.log('PASS | starter rejected for missing launch | reference completed inside browser')
}finally{await browser.close()}
