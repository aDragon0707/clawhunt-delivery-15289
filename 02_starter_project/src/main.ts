import './style.css'
import {Relay,HZ} from './engine'
import {Sea} from './sea'

const byId=(id:string)=>document.getElementById(id)!
const btn=(id:string)=>byId(id) as HTMLButtonElement
const letter=(i:number)=>String.fromCharCode(65+i)
const seed=new URLSearchParams(location.search).get('seed')??'1024'
const game=new Relay(/^\d{1,9}$/.test(seed)?Number(seed):1024)
const sea=new Sea(document.querySelector('canvas')!,game.seed)
const mirrors:HTMLButtonElement[]=[],dials:HTMLButtonElement[]=[],pins:HTMLElement[]=[]
let audio:AudioContext|undefined, sound=true
function clickSound(hz=620){
 if(!sound||!window.AudioContext)return
 audio??=new AudioContext()
 if(audio.state==='suspended')void audio.resume()
 const t=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain()
 osc.frequency.value=hz;osc.frequency.exponentialRampToValueAtTime(hz*.6,t+.07)
 gain.gain.setValueAtTime(.07,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.13)
 osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(t+.15)
}
function label(){
 mirrors.forEach((el,i)=>{const [x,z]=game.chart.mirrors[i];sea.label(el,x,.25,z,.63)})
 pins.forEach((el,i)=>{const [x,z]=game.chart.lights[i];sea.label(el,x,.36,z)})
}
function build(){
 const chart=game.chart
 sea.load(chart)
 byId('number').textContent='CHART  0'+(game.stage+1)+' / 03'
 byId('name').textContent=chart.name
 byId('rule').textContent=chart.caption
 document.querySelectorAll('.chapters span').forEach((e,i)=>e.className=i===game.stage?'active':i<game.stage?'done':'')
 for(const id of ['markers','dials','pips'])byId(id).replaceChildren()
 mirrors.length=dials.length=pins.length=0
 chart.mirrors.forEach((_,i)=>{
   const a=document.createElement('button'),b=document.createElement('button')
   a.className='mirror';a.innerHTML='<span>'+letter(i)+'</span>'
   b.innerHTML=letter(i)+'<i></i>'
   const peer=chart.link?letter((i+chart.link)%chart.mirrors.length):''
   for(const el of [a,b]){
     el.setAttribute('aria-label','转动 '+letter(i)+(peer?' 联动 '+peer:''))
     el.onclick=()=>turn(i)
     el.onpointerenter=()=>mirrors.forEach((o,n)=>o.classList.toggle('lit',!el.disabled&&(n===i||letter(n)===peer)))
     el.onpointerleave=()=>mirrors.forEach(o=>o.classList.remove('lit'))
   }
   byId('markers').append(a);byId('dials').append(b);mirrors.push(a);dials.push(b)
 })
 chart.lights.forEach((_,i)=>{
   const item=document.createElement('span');item.textContent=String(i+1)
   byId('pips').append(item)
   const pin=item.cloneNode(true) as HTMLElement
   pin.className='pin';byId('markers').append(pin);pins.push(pin)
 })
 label()
}
const caption={ready:'等待发射',running:'传输中',paused:'已暂停',lost:'信号丢失',cleared:'已抵达',won:'全线贯通'}
const action={ready:'▶　发射光束',running:'Ⅱ　暂停',paused:'▶　继续',lost:'↻　再次发射',cleared:'下一海域　→',won:'↻　重新挑战'}
function draw(){
 sea.render(game)
 const p=game.phase
 mirrors.forEach((el,i)=>{
   el.disabled=dials[i].disabled=p!=='ready'&&p!=='lost'
   const angle=game.chart.mirrors[i][2]
   dials[i].querySelector('i')!.style.transform='rotate('+(-45*angle)+'deg)'
   dials[i].setAttribute('aria-pressed',String(angle===1))
 })
 byId('phase').textContent=caption[p]
 byId('score').textContent=String(game.score).padStart(4,'0')
 byId('count').textContent=game.lit+' / '+pins.length
 byId('stats').textContent='反射 '+game.bounces+' 次　·　失误 '+game.misses+' 次　·　SEED '+game.seed
 byId('note').textContent=p==='lost'?game.reason+'，转镜后重试':p==='cleared'?'已抵达灯塔  +500':p==='won'?'三条航线全部点亮  ·  '+game.score+' 分':p==='paused'?'已暂停':''
 btn('fire').textContent=action[p]
 Array.from(byId('pips').children).forEach((e,i)=>e.className=i<game.lit?'on':'')
 pins.forEach((el,i)=>el.textContent=i<game.lit?'✓':String(i+1))
}
function turn(i:number){
 if(!mirrors[i]||mirrors[i].disabled)return
 game.turn(i);clickSound(500);draw()
}
let previous=performance.now(),debt=0
function reset(all=false){
 if(all)game.restart()
 else game.reset()
 build();clickSound(330);draw()
}
btn('fire').onclick=()=>{
 switch(game.phase){
   case 'running':case 'paused':game.pause();break
   case 'won':reset(true);return
   case 'cleared':game.next();build();break
   default:game.fire()
 }
 previous=performance.now();debt=0;clickSound(730);draw()
}
btn('reset').onclick=()=>reset()
btn('camera').onclick=()=>{btn('camera').textContent=sea.angle()?'斜视':'俯视';label();draw()}
btn('sound').onclick=()=>{
 sound=!sound;btn('sound').textContent=sound?'音效开':'音效关'
 btn('sound').setAttribute('aria-pressed',String(sound));clickSound()
}
window.addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
 const key=e.key.toLowerCase()
 if(key===' '){e.preventDefault();btn('fire').click()}
 else if(key==='r')reset(e.shiftKey)
 else if(e.code==='KeyV')btn('camera').click()
 else if(/^[a-g]$/.test(key))turn(key.charCodeAt(0)-97)
})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&game.phase==='running'){game.pause();draw()}
})
new ResizeObserver(()=>{sea.resize();label();draw()}).observe(byId('viewport'))
function frame(time:number){
 if(game.phase==='running'){
   const {lit,bounces}=game
   debt+=Math.max(0,Math.min(.25,(time-previous)/1000))
   while(debt>=1/HZ){game.step();debt-=1/HZ}
   if(game.phase!=='running'||lit!==game.lit||bounces!==game.bounces)
    clickSound(game.reason!==''?170:lit!==game.lit?1060:770)
   draw()
 }
 previous=time;requestAnimationFrame(frame)
}
build();draw()
Object.assign(window,{relayState:()=>game.view()})
requestAnimationFrame(frame)
