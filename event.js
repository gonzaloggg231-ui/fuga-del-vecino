'use strict'
const $=id=>document.getElementById(id)
const app=$('app'),surface=$('surface'),frame=$('event'),news=$('news'),light=$('light'),player=$('player'),still=$('still')
// iPad WebKit letterboxes inline video. Match the media rectangle to the touch surface.
function fitPlayer(){
 const height=app.clientWidth*1200/1828
 player.style.height=height+'px'
 player.style.transform='scaleY('+app.clientHeight/height+')'
}
new ResizeObserver(fitPlayer).observe(app)
fitPlayer()
const key='neighbor-chase.event.v1'
window.addEventListener('pointerdown',()=>document.documentElement.removeAttribute('data-keys'),true)
window.addEventListener('keydown',e=>{if(e.key==='Tab')document.documentElement.setAttribute('data-keys','')},true)
let save={won:false,claimed:false,worn:false,art:false}
try{Object.assign(save,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
let state='ipad',epoch=0,selection=0,slide=0,rotateAt=0,press=null,noticeTimer,timer,loading=false,swipe,ready,opening
const persist=()=>{try{localStorage.setItem(key,JSON.stringify(save))}catch{}}
const cards=['HELLO NEIGHBOR','THEODORE PETERSON','NEIGHBOR CHASE','CATCH THE RUNNER']
function card(n){
 slide=(n+cards.length)%cards.length
 news.querySelector('strong').textContent=cards[slide]
 for(const sel of ['img','i'])news.querySelectorAll(sel).forEach((el,i)=>el.classList.toggle('active',i===slide))
 rotateAt=performance.now()+(slide===0?4000:2800)
}
setInterval(()=>{if(!document.hidden&&['lobby','dance'].includes(state)&&!press&&performance.now()>=rotateAt)card(slide+1)},180)
news.onpointerdown=e=>{if(e.isPrimary){news.setPointerCapture(e.pointerId);press=[e.clientX,e.clientY]}}
news.onpointercancel=()=>press=null
news.onpointerup=e=>{
 if(!e.isPrimary||!press)return
 let dx=e.clientX-press[0],dy=e.clientY-press[1];press=null
 if(Math.abs(dx)>news.clientWidth*.12)return card(slide+(dx<0?1:-1))
 if(Math.abs(dy)<news.clientHeight*.45)openEvent()
}
news.onclick=e=>{if(!e.detail)openEvent()}
function notice(text){
 $('notice').textContent=text;$('notice').hidden=false
 clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').hidden=true,1900)
}
function change(next){
 delete app.dataset.pending
 clearTimeout(timer);epoch++;state=app.dataset.state=next;surface.replaceChildren()
 app.dataset.claimed=String(save.claimed);app.dataset.worn=String(save.worn)
 app.dataset.art=String(save.art);$('ownedMenu').hidden=next!=='owned'
 $('collected').hidden=$('notice').hidden=$('marker').hidden=true
 player.pause();player.onended=player.onerror=player.onplaying=player.ontimeupdate=null
 return epoch
}
function area(name,x,y,w,h,fn){
 const b=document.createElement('button')
 b.className='zone';b.setAttribute('aria-label',name)
 Object.assign(b.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'})
 b.onclick=fn;surface.append(b);return b
}
// Keep the outgoing scene until the first decoded frame. Only the latest selection can finish.
function scene(next,file,done,repeatAt){
 const hold=$('hold')
 const returning=state==='collected'&&next==='lobby'
 if(player.readyState>=2&&player.style.opacity==='1'&&state!=='ipad'&&state!=='chase'){
  hold.getContext('2d').drawImage(player,0,0,hold.width,hold.height)
  hold.hidden=false
 }
 const id=change(next)
 if(returning)$('collected').hidden=false
 app.dataset.pending=''
 app.dataset.scene=file
 const poster=file+'.jpg',src=file+'.mp4'
 let shown=false
 const display=()=>{if(id!==epoch)return;delete app.dataset.pending;shown=true;player.style.opacity=1;still.style.visibility='hidden';hold.hidden=true;$('collected').hidden=true}
 const fallback=()=>{
  if(id!==epoch)return
  delete app.dataset.pending;player.pause();player.style.opacity=0;still.src=poster;still.style.visibility='visible';hold.hidden=true;$('collected').hidden=true
  if(done)timer=setTimeout(done,1100)
 }
 const play=()=>player.play().catch(()=>{if(epoch!==id)return;player.muted=true;player.play().catch(fallback)})
 if(player.getAttribute('src')!==src||player.error){
  player.src=src
 }else if(player.readyState>0)player.currentTime=0
 player.muted=false
 player.onplaying=()=>{if(id!==epoch)return;clearTimeout(timer);display()}
 player.onerror=fallback
 player.onended=()=>{
  if(id!==epoch)return
  if(done)return done()
  if(repeatAt!=null){player.currentTime=repeatAt;play()}
 }
 timer=setTimeout(()=>{if(!shown&&id===epoch)fallback()},5200)
 play()
}
function home(){
 change('ipad');frame.removeAttribute('src');loading=false
 $('hold').hidden=true;player.style.opacity=0;still.src='epic.jpg';still.style.visibility='visible'
}
function launch(){
 scene('launch','epic',()=>{scene('launch','island',discover);area('Skip loading',0,0,100,100,discover)})
 area('Skip opening',0,0,100,100,discover)
}
$('fortnite').onclick=launch
function discover(){
 scene('discover','discover',enter)
 area('Play Battle Royale',0,0,100,100,enter)
}
function enter(){
 if(save.worn)return lobby()
 scene('enter','enter',lobby)
 area('Continue to lobby',0,0,100,100,lobby)
}
function nav(){
 area('Play',12,0,6,10,lobby)
 area('Shop',22,0,5.4,10,shop)
 area('Locker',27.5,0,6,10,locker)
}
function lobby(){
 if(state==='ipad'||state==='chase'||state==='opening'){
  still.src=save.worn?'lobby.jpg':'start.jpg';still.style.visibility='visible';player.style.opacity=0
 }
 scene('lobby',save.worn?'lobby':'start',null,0)
 nav();card(0);news.classList.add('hint');setTimeout(()=>news.classList.remove('hint'),1650)
 area('Play Neighbor Chase',1,86,16.5,9,openEvent)
 area('Emote',82.8,90,8.5,8,wheel)
 area('Character',39,18,22,70,wheel)
 area('Back',92,90,7,8,discover)
}
function openEvent(){
 if(state!=='lobby'&&state!=='dance')return
 change('opening');news.blur();$('retry').hidden=true;loading=false;ready=false;$('hold').hidden=true
 opening=performance.now();frame.src='chase.html#event'
 timer=setTimeout(()=>{if(state==='opening')$('retry').hidden=false},12000)
}
function present(){
 if(!ready||state!=='opening')return
 change('chase');frame.focus()
}
function exitEvent(){
 frame.removeAttribute('src');loading=false;frame.blur();lobby()
}
$('retry').onclick=exitEvent
window.addEventListener('message',e=>{
 if(e.source!==frame.contentWindow||(location.protocol!=='file:'&&e.origin!==location.origin)||e.data?.event!=='neighbor-chase')return
 const action=e.data.action
 if(action==='ready'&&state==='opening'){
  ready=true;clearTimeout(timer);timer=setTimeout(present,Math.max(0,440-(performance.now()-opening)));return
 }
 if(state!=='chase')return
 if(action==='back')return exitEvent()
 if(action==='loading'){
  loading=true;player.preload='auto';player.src='reward.mp4';player.load()
  still.src='reveal.jpg';return
 }
 if(action!=='reward'||!loading)return
 loading=false;save.won=true;persist();light.style.opacity=1
 player.style.opacity=0;still.style.visibility='visible'
 frame.removeAttribute('src');frame.blur();reward(0)
 light.style.opacity=0;light.animate([{opacity:1,offset:0},{opacity:1,offset:.10},{opacity:0}],{duration:400,easing:'ease-out'})
})
function reward(n){
 if(!save.won)return
 selection=n;scene('reward',n?'watch':'reward',null,n?1.06:1.3)
 app.dataset.item=String(n)
 area('Theodore Peterson',43,73,7,13,()=>reward(0))
 area('Neighborhood Watch',50,73,7,13,()=>reward(1))
 area('Replay preview',31,18,38,54,()=>reward(n))
 area('Equip',2,86,9.7,10,()=>claim(true))
 area('Claim all',11.8,86,13.5,10,()=>claim(false))
}
function claim(equip){
 if(state!=='reward')return
 save.claimed=true
 if(equip){if(selection===0)save.worn=true;else save.art=true}
 persist()
 change('collected');$('collected').hidden=false
 $('collected').animate([{opacity:0},{opacity:1}],{duration:150})
 timer=setTimeout(lobby,970)
}
function owned(){
 if(!save.claimed)return locked()
 scene('owned','owned',null,1.35)
 area('Preview Theodore Peterson',1,58,6.5,15,()=>reward(0))
 area('Preview Neighborhood Watch',7.5,58,6.5,15,()=>reward(1))
 area('Equip',79,89,8,10,()=>{save.worn=true;persist();lobby()})
 area('Back',87,89,8,10,shop)
}
$('items').onclick=()=>reward(0)
$('toLocker').onclick=locker
function locked(){
 lobby();card(0);notice('Catch the runner to unlock Theodore Peterson.')
}
function shop(){
 if(!save.won)return locked()
 if(!save.claimed)return reward(0)
 scene('shop','shop');nav()
 area('Hello Neighbor',18,18,48,28,owned)
 area('Back',90,88,10,12,lobby)
}
function locker(){
 if(!save.claimed)return save.won?reward(0):locked()
 scene('locker',save.worn?'locker1':'locker0',null,save.worn?.18:.65);nav()
 area('Character outfits',18,18,10,13,()=>grid(save.worn))
 area('Character preview',64,12,31,69,()=>grid(save.worn))
 area('Character tab',1,10,16,5,()=>grid(save.worn))
 area('Emotes',1,15,16,5,emotes)
 area('Emote slots',19,46,25,37,emotes)
 area('Loading screen',1,29,16,6,()=>reward(1))
 area('Save loadout',55,88,14,9,lobby)
 area('View outfits',69,88,17,9,()=>grid(save.worn))
}
function grid(neighbor){
 selection=+neighbor
 scene('grid',neighbor?(save.worn?'equipped':'grid1'):'grid0',null,neighbor?(save.worn?.18:1.2):.65)
 $('marker').hidden=neighbor||!save.worn
 area('Theodore Peterson',72,21,6,11,()=>grid(true))
 area('Monika',66.7,32,5.6,10.5,()=>grid(false))
 area('Shuffle',66.6,21,5.4,11,()=>grid(!selection))
 area('Equip outfit',62,91,9,9,equipOutfit)
 area('Back',85,91,9,9,locker)
 area('Preview outfit',4,12,36,65,()=>grid(!!selection))
}
function equipOutfit(){
 if(state!=='grid')return
 save.worn=!!selection;persist()
 if(!save.worn)return locker()
 scene('equip','equipped',locker)
 area('Continue',0,0,100,100,locker)
}
function wheel(){
 scene('wheel',save.worn?'wheel':'wheel0')
 area('Dance Moves',36,22,28,46,dance)
 area('View collection',32,84,36,16,()=>save.worn?collection():dance())
 area('Close',87,88,13,12,lobby)
}
function dance(){
 scene('dance',save.worn?'dance':'dance0',lobby);nav();card(1)
 area('Stop dance',32,15,36,75,lobby)
 area('Stop emote',72,90,10,10,lobby)
 area('Emote',82,90,10,10,wheel)
 area('Back',92,90,8,10,lobby)
}
function emotes(){
 if(!save.worn){notice('Equip Theodore Peterson to preview his dance.');return}
 scene('emotes','emotes');nav()
 area('Character',1,9,16,6,locker)
 area('Choose emote',17,17,26,37,()=>slots(false))
 area('Save loadout',54,88,15,10,lobby)
}
function slots(preview){
 scene('slots',preview?'preview':'slots',null,preview?.75:undefined)
 area('Dance Moves',59,12,10,16,()=>slots(true))
 area('Clear preview',59,41,10,15,()=>slots(false))
 area('Equip dance',62,91,9,9,()=>preview?lobby():slots(true))
 area('Back',85,91,9,9,emotes)
}
function collection(){
 scene('collection','collection')
 area('Dance Moves',43,14,14,26,dance)
 area('Back',85,86,15,14,wheel)
}
function back(){
 if(state==='opening'||state==='chase')return exitEvent()
 if(state==='grid'||state==='emotes')return locker()
 if(state==='slots')return emotes()
 if(state==='collection')return wheel()
 if(state==='owned')return shop()
 if(state==='reward')return claim(false)
 if(state==='lobby'||state==='launch'||state==='discover')return home()
 if(state!=='ipad')lobby()
}
surface.onpointerdown=e=>{swipe=e.clientX}
surface.onpointerup=e=>{
 if(swipe==null)return
 const dx=e.clientX-swipe;swipe=null
 if(Math.abs(dx)<app.clientWidth*.07)return
 if(state==='reward')reward(1-selection)
 else if(state==='grid')grid(!selection)
}
window.addEventListener('keydown',e=>{
 if(e.repeat||state==='chase')return
 if(e.key==='Escape')return back()
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  if(state==='lobby')card(slide+(e.key==='ArrowLeft'?-1:1))
  if(state==='reward')reward(1-selection)
  if(state==='grid')grid(!selection)
 }
 if(e.target.tagName==='BUTTON'&&(e.key==='Enter'||e.key===' '))return
 if(e.key.toLowerCase()==='l'&&state==='lobby')locker()
 if(e.key.toLowerCase()==='e'&&state==='lobby')wheel()
 if(e.key==='Enter')({ipad:launch,launch:discover,discover:enter,enter:lobby,lobby:openEvent,reward:()=>claim(true),grid:equipOutfit,locker:()=>grid(save.worn),wheel:dance,dance:lobby})[state]?.()
})
if(location.hash==='#lobby')lobby()
else home()

