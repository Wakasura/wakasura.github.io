(()=>{
'use strict';
const $=id=>document.getElementById(id),canvas=document.querySelector('#patrol canvas'),c=canvas.getContext('2d');
const W=960,H=540,R=18,TAU=Math.PI*2,clamp=(x,l,h)=>Math.max(l,Math.min(x,h)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const levels=[
 ['Les salines',[100,270],[[240,90,54,132],[240,318,54,132],[450,202,60,136],[666,90,54,132],[666,318,54,132]],[[830,148,0],[830,392,0]]],
 ['Poste nord',[100,440],[[190,184,190,52],[310,360,52,124],[482,60,52,180],[482,300,52,178],[670,258,198,52]],[[840,80,1],[780,430,0],[88,80,0]]],
 ['Le canyon',[88,270],[[195,0,50,207],[195,325,50,215],[390,144,54,252],[550,0,54,198],[550,340,54,200],[742,148,54,244]],[[340,80,1],[675,425,0],[882,260,2]]],
 ['Mirage',[470,270],[[210,110,210,48],[545,110,205,48],[210,382,210,48],[545,382,205,48],[212,224,48,92],[700,224,48,92]],[[76,83,1],[875,80,0],[86,456,0],[875,460,1]]],
 ['Les silos',[80,80],[[165,85,90,90],[165,365,90,90],[434,70,92,92],[434,378,92,92],[704,85,90,90],[704,365,90,90],[330,243,300,54]],[[870,460,2],[325,435,1],[861,82,1],[630,188,0],[82,450,0]]],
 ['Dernier rempart',[86,270],[[175,145,54,250],[313,72,194,44],[313,424,194,44],[355,209,128,122],[615,98,54,150],[615,310,54,132],[764,241,110,54]],[[303,270,1],[566,65,0],[554,470,1],[834,83,2],[860,449,2]]]
];
let mode='menu',stage=0,score=0,checkpoint=0,best=0,player,bots,walls,shots,mines,dust,marks,explosions,tiles,age,shake,flow,navTime,ammo;
let keys=new Set(),drive=[0,0],aim=[0,0],pointer=null,shoot=false,audio,sound=true;
try{best=Number(localStorage.getItem('dune.best'))||0}catch{}
function tone(f,end,len,volume=.04){
 if(!audio||!sound)return;
 const t=audio.currentTime,o=audio.createOscillator(),v=audio.createGain();
 o.type='triangle';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
 v.gain.setValueAtTime(volume,t);v.gain.exponentialRampToValueAtTime(.0001,t+len);
 o.connect(v).connect(audio.destination);o.start();o.stop(t+len);
}
function blocked(x,y,r){
 return x<r||x>W-r||y<r||y>H-r||walls.some(([a,b,w,h])=>Math.hypot(x-clamp(x,a,a+w),y-clamp(y,b,b+h))<r);
}
function tank(x,y,type=-1){
 return {x,y,type,a:type<0?0:Math.PI,b:type<0?0:Math.PI,hp:type<0?3:type===2?2:1,cd:type<0?0:1.1+Math.random(),safe:0,track:0,recoil:0};
}
function load(n){
 stage=n;age=shake=navTime=0;ammo=2;
 const [name,spawn,blocks,foes]=levels[n];walls=blocks;
 player=tank(...spawn);bots=foes.map(v=>tank(...v));
 shots=[];mines=[];marks=[];dust=[];explosions=[];
 $('round').textContent='Secteur 0'+(n+1)+' / 06';$('zone').textContent=name;
 terrain();hud();
}
function hud(){
 $('armor').innerHTML=[1,2,3].map(i=>'<i class="'+(player.hp>=i?'live':'')+'"></i>').join('');
 $('points').textContent=String(score).padStart(5,'0');$('stock').textContent=ammo;
 $('foes').textContent=bots.filter(b=>b.hp>0).length;
}
function clear(){
 keys.clear();shoot=false;drive=[0,0];aim=[0,0];pointer=null;
 document.querySelectorAll('.pad i').forEach(i=>i.style.transform='');
}
function panel(next){
 mode=next;clear();$('overlay').hidden=next==='playing';$('pause').disabled=!['playing','pause'].includes(next);
 $('pause').textContent=next==='pause'?'Reprendre':'Pause';
 if(next==='playing')return;
 const [title,desc,action]={
 menu:['Dune Patrol','Pilote le char turquoise. Élimine les patrouilles rouges et évite tes propres ricochets.','Lancer la mission'],
 pause:['Pause','Tes obus rebondissent deux fois. Les mines explosent après deux secondes.','Reprendre'],
 lost:['Char détruit','Les mines et les rebonds peuvent aussi te toucher. Change de position après chaque tir.','Réessayer'],
 won:['Zone sécurisée','Prochaine arène · '+levels[stage+1]?.[0]+'. Blindage et mines rechargés.','Continuer'],
 end:['Victoire','Les six secteurs sont sécurisés. Score final · '+score,'Rejouer']
 }[next];
 $('title').textContent=title;$('desc').textContent=desc;$('play').textContent=action;
 $('reset').hidden=!['pause','lost','won'].includes(next);
 $('tag').textContent=next==='menu'?'Mission solo  /  06 secteurs':levels[stage][0];
 $('record').textContent='Record local · '+best+' pts';
}
function start(restart=false){
 try{audio??=new AudioContext();audio.resume()}catch{}
 if(restart||mode==='end'){score=checkpoint=0;load(0)}
 else if(mode==='lost'){score=checkpoint;load(stage)}
 else if(mode==='won'){checkpoint=score;load(stage+1)}
 panel('playing');tone(350,740,.18);
}
function pause(){if(mode==='playing')panel('pause');else if(mode==='pause')start()}
function burst(x,y,color,n=12){
 for(let i=0;i<n;i++){const a=Math.random()*TAU,s=45+Math.random()*160;dust.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,color,t:.12+Math.random()*.32})}
}
function hit(t){
 if(t.safe>0||t.hp<=0)return;
 t.hp--;t.safe=t===player?1.15:.13;shake=t===player?7:4;
 burst(t.x,t.y,'#ffb32e',24);tone(132,32,.32,.13);
 if(t.hp===0){
   if(t!==player)score+=t.type===2?250:125;
   explosions.push({x:t.x,y:t.y,t:.38,r:54});
 }
 hud();
}
function fire(t){
 if(t.cd>0||t.hp<=0||shots.filter(s=>s.owner===t).length>=(t===player?5:2))return;
 const speed=t===player?415:t.type===1?252:t.type===2?230:196;
 t.cd=t===player?.23:t.type===1?1.65:t.type===2?1.85:2.1;t.recoil=1;
 shots.push({x:t.x,y:t.y,vx:Math.cos(t.a)*speed,vy:Math.sin(t.a)*speed,owner:t,bounces:0,life:8});
 tone(t===player?315:170,55,.115,.065);
}
function drop(){
 if(mode!=='playing'||ammo<=0||mines.some(m=>dist(m,player)<42))return;
 mines.push({x:player.x,y:player.y,t:2});ammo--;hud();tone(690,460,.1);
}
// Recompute a shared distance map at 5 Hz. Each bot follows a clear neighbouring cell.
const cell=(x,y)=>Math.floor(y/20)*48+Math.floor(x/20);
function route(){
 flow=new Int16Array(48*27).fill(-1);
 const first=cell(player.x,player.y),q=[first];flow[first]=0;
 for(let i=0;i<q.length;i++){
  const k=q[i];
  for(const n of [k-1,k+1,k-48,k+48]){
   if(flow[n]!==-1||blocked(n%48*20+10,Math.floor(n/48)*20+10,R))continue;
   flow[n]=flow[k]+1;q.push(n);
  }
 }
}
function canSee(a,b,r=5){
 const n=Math.ceil(dist(a,b)/7);
 for(let i=1;i<n;i++)if(blocked(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,r))return false;
 return true;
}
function move(t,dx,dy,speed,dt){
 const len=Math.hypot(dx,dy);if(len<.1)return;
 t.b=Math.atan2(dy,dx);
 const free=(x,y)=>!blocked(x,y,R)&&![player,...bots].some(o=>o!==t&&o.hp>0&&Math.hypot(x-o.x,y-o.y)<R*2);
 const x=t.x+dx/Math.max(1,len)*speed*dt,y=t.y+dy/Math.max(1,len)*speed*dt;
 if(free(x,t.y))t.x=x;if(free(t.x,y))t.y=y;
 if((t.track-=dt)<=0){marks.push({x:t.x,y:t.y,a:t.b,t:3});t.track=.07}
}
function enemy(t,i,dt){
 const d=dist(t,player),target=Math.atan2(player.y-t.y,player.x-t.x);
 const angle=Math.atan2(Math.sin(target-t.a),Math.cos(target-t.a));
 t.a+=clamp(angle,-dt*2.35,dt*2.35);
 const clearShot=canSee(t,player);
 if(clearShot&&Math.abs(angle)<.065&&d<650)fire(t);
 const speed=[61,91,49][t.type];
 if(canSee(t,player,R)){
  const a=d>285?target:target+(i%2?1:-1)*1.58;
  move(t,Math.cos(a),Math.sin(a),speed,dt);
 }else{
  const k=cell(t.x,t.y);
  let cost=Infinity,gx=0,gy=0;
  for(const n of [k-1,k+1,k-48,k+48,k-49,k+49,k-47,k+47]){
   if(!(flow[n]>=0))continue;
   const x=n%48*20+10,y=Math.floor(n/48)*20+10;
   const v=flow[n]+Math.hypot(x-t.x,y-t.y)/25;
   if(v<cost&&canSee(t,{x,y},R)){cost=v;gx=x-t.x;gy=y-t.y}
  }
  move(t,gx,gy,speed,dt);
 }
}
function step(dt){
 age+=dt;shake=Math.max(0,shake-32*dt);
 if((navTime-=dt)<=0){route();navTime=.2}
 const held=(...codes)=>Number(codes.some(k=>keys.has(k)));
 move(player,drive[0]+held('ArrowRight','KeyD')-held('ArrowLeft','KeyA','KeyQ'),drive[1]+held('ArrowDown','KeyS')-held('ArrowUp','KeyW','KeyZ'),152,dt);
 if(pointer)player.a=Math.atan2(pointer.y-player.y,pointer.x-player.x);
 else if(aim[0]||aim[1])player.a=Math.atan2(aim[1],aim[0]);
 for(const t of [player,...bots]){t.safe-=dt;t.cd-=dt;t.recoil=Math.max(0,t.recoil-dt*7)}
 if(shoot||aim[0]||aim[1])fire(player);
 bots.forEach((t,i)=>enemy(t,i,dt));
 for(const s of shots){
  s.life-=dt;
  const x=s.x+s.vx*dt,y=s.y+s.vy*dt;
  let bounce=false;
  if(blocked(x,s.y,4)){s.vx*=-1;bounce=true}else s.x=x;
  if(blocked(s.x,y,4)){s.vy*=-1;bounce=true}else s.y=y;
  if(bounce){
    burst(s.x,s.y,'#fff0ab',5);tone(890,510,.06);
    if(++s.bounces>(s.owner===player?2:1)){s.life=0;continue}
  }
  const mine=mines.find(m=>dist(m,s)<15&&(s.owner!==player||s.bounces||m.t<1.65));
  if(mine){mine.t=0;s.life=0;continue}
  for(const t of [player,...bots]){
   if(t.hp<=0||(!s.bounces&&s.owner===t)||(s.owner!==player&&t!==player))continue;
   if(dist(s,t)<R+3){hit(t);s.life=0;break}
  }
 }
 for(const m of mines)if((m.t-=dt)<=0){
  burst(m.x,m.y,'#ff9437',38);shake=9;tone(115,28,.38,.16);
  explosions.push({x:m.x,y:m.y,t:.38,r:105});
  for(const t of [player,...bots])if(dist(t,m)<105&&canSee(m,t,2))hit(t);
  for(const s of shots)if(dist(s,m)<105)s.life=0;
 }
 mines=mines.filter(m=>m.t>0);shots=shots.filter(s=>s.life>0);bots=bots.filter(t=>t.hp>0);
 for(const p of dust){p.x+=p.vx*dt;p.y+=p.vy*dt}
 for(const list of [marks,explosions,dust])for(let i=list.length-1;i>=0;i--)if((list[i].t-=dt)<=0)list.splice(i,1);
 if(!player.hp||!bots.length){
  if(player.hp&&!bots.length)score+=player.hp*50;
  best=Math.max(score,best);try{localStorage.setItem('dune.best',String(best))}catch{}
  hud();panel(!player.hp?'lost':stage===levels.length-1?'end':'won');
 }
}
function rect(g,x,y,w,h,r,color){
 g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();
}
function circle(g,x,y,r,color){g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
function terrain(){
 tiles=document.createElement('canvas');tiles.width=1920;tiles.height=1080;
 const g=tiles.getContext('2d');g.scale(2,2);
 let seed=217+stage;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 g.fillStyle=['#e9bd7a','#dea577','#dba366','#e8c683','#e0a57b','#efbd74'][stage];g.fillRect(0,0,W,H);
 for(let i=0;i<320;i++)circle(g,rand()*W,rand()*H,rand()*80,rand()<.5?'#ffe9b219':'#b96b3010');
 for(let i=0;i<5400;i++){g.fillStyle=rand()<.5?'#82553120':'#fff3c13b';g.fillRect(rand()*W,rand()*H,rand()*4,rand()*1.8)}
 g.strokeStyle='#7d55281a';g.lineWidth=1;
 for(let i=0;i<960;i+=60){g.beginPath();g.moveTo(i,0);g.lineTo(i,H);g.moveTo(0,i);g.lineTo(W,i);g.stroke()}
 g.fillStyle='#784a2824';g.font='900 110px Arial';g.fillText('0'+(stage+1),32,139);
 for(let i=0;i<65;i++){
  const x=rand()*W,y=rand()*H;
  if(blocked(x,y,24))continue;
  for(let j=0;j<4;j++)circle(g,x+rand()*12,y+rand()*9,rand()*2.5,'#91643855');
  if(i%3)continue;
  g.save();g.translate(x,y);
  for(let j=0;j<7;j++){g.rotate(.91);rect(g,0,0,2,rand()*8+4,1,'#96763e88')}g.restore();
 }
 for(const [x,y,w,h] of walls){
  rect(g,x+6,y+9,w,h,7,'#6d432746');rect(g,x,y,w,h,6,'#374653');
  const cols=Math.max(1,Math.round(w/53)),rows=Math.max(1,Math.round(h/53));
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
   const a=x+i*w/cols,b=y+j*h/rows,u=w/cols,v=h/rows;
   rect(g,a+1,b+1,u-2,v-5,5,'#485865');rect(g,a+2,b+1,u-4,v-8,4,'#75828a');
   rect(g,a+4,b+2,u-8,3,1,'#b5bdba');rect(g,a+7,b+8,u-14,v-22,3,'#63707b');
   for(const dx of [5,u-5])for(const dy of [6,v-12])circle(g,a+dx,b+dy,1.5,'#263845');
   if((i+j)%3===0){g.fillStyle='#e3a442';for(let k=-1;k<=1;k++){g.save();g.translate(a+u/2+k*7,b+v/2-3);g.rotate(.45);g.fillRect(-2,-6,4,12);g.restore()}}
  }
 }
 g.strokeStyle='#724b3190';g.lineWidth=6;g.strokeRect(0,0,W,H);
 for(let x=14;x<W;x+=36)for(let y of [5,H-8])rect(g,x,y,15,3,1,'#fff2c49c');
 for(let y=14;y<H;y+=36)for(let x of [5,W-8])rect(g,x,y,3,15,1,'#fff2c49c');
}
function vehicle(t){
 const hero=t===player,paint=hero?'#14b8ac':['#ed5939','#e74235','#9c3740'][t.type],ink='#202b30';
 c.save();c.translate(t.x,t.y);
 if(t.safe>0&&Math.floor(t.safe*15)%2)c.globalAlpha=.45;
 circle(c,3,5,21,'#54342750');
 c.save();c.rotate(t.b);
 for(const y of [-17,9]){
  rect(c,-19,y,38,9,3,ink);
  for(let j=-16;j<=15;j+=5)rect(c,j,y+1,3,6,1,'#495052');
 }
 rect(c,-18,-12,36,24,4,ink);rect(c,-16,-11,32,21,3,paint);
 for(let y of [-9,6])rect(c,11,y,4,3,1,'#ffe6a1');
 for(let x of [-14,-11,-8])rect(c,x,-6,2,12,1,'#293b45');
 c.restore();c.rotate(t.a);
 rect(c,1,-5,31-t.recoil*6,10,2,ink);rect(c,2,-3,26-t.recoil*6,5,1,'#859398');
 rect(c,26-t.recoil*6,-6,7,12,2,ink);
 circle(c,0,0,13,ink);circle(c,0,-1,10.5,paint);
 circle(c,-1,-2,7,hero?'#68e9d8':'#ffaf62');circle(c,0,-1,5,hero?'#167575':'#992f2f');
 if(t.type===1){c.fillStyle='#ffce61';c.beginPath();c.moveTo(-5,-6);c.lineTo(7,-1);c.lineTo(-5,4);c.fill()}
 if(t.type===2)rect(c,-5,-5,10,8,2,'#30363a');
 if(t.recoil>.6)circle(c,34,0,8*t.recoil,'#fff5b0');
 c.restore();
 if(hero){
  c.fillStyle='#0a595e';c.beginPath();c.moveTo(t.x-7,t.y-34);c.lineTo(t.x+7,t.y-34);c.lineTo(t.x,t.y-26);c.fill();
 }else if(t.type===2){for(let i=0;i<t.hp;i++)rect(c,t.x-10+11*i,t.y-28,9,4,1,ink)}
}
function draw(){
 c.setTransform(2,0,0,2,0,0);c.drawImage(tiles,0,0,W,H);
 c.save();if(shake&&mode==='playing')c.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
 for(const p of marks){c.save();c.translate(p.x,p.y);c.rotate(p.a);c.globalAlpha=.18*p.t/3;for(const y of [-15,10])rect(c,-2,y,4,6,0,'#614128');c.restore()}
 for(const m of mines){
  circle(c,m.x,m.y,12,'#29353b');circle(c,m.x,m.y,8,'#f8cb4f');circle(c,m.x,m.y,4,Math.sin(m.t*24)>0?'#ec4235':'#392a24');
  c.beginPath();c.arc(m.x,m.y,105,0,TAU);c.strokeStyle='#b0312cac';c.setLineDash([6,7]);c.lineWidth=2;c.stroke();c.setLineDash([]);
 }
 if(mode==='playing'){
  let x=player.x,y=player.y,dx=Math.cos(player.a)*4,dy=Math.sin(player.a)*4,reb=0;
  for(let i=1;i<110;i++){
   let reflect=false;
   if(blocked(x+dx,y,4)){dx=-dx;reflect=true}else x+=dx;
   if(blocked(x,y+dy,4)){dy=-dy;reflect=true}else y+=dy;
   if(reflect&&++reb>1)break;
   if(i%3===0)circle(c,x,y,2,reb?'#ffffffb5':'#086767a6');
  }
 }
 for(const b of bots)vehicle(b);if(player.hp)vehicle(player);
 for(const s of shots){
  const color=s.owner===player?'#0c7776':'#b72e1d';
  c.strokeStyle=color;c.lineWidth=4;c.beginPath();c.moveTo(s.x-s.vx*.028,s.y-s.vy*.028);c.lineTo(s.x,s.y);c.stroke();
  circle(c,s.x,s.y,6,'#222e32');circle(c,s.x,s.y,4,s.owner===player?'#62fbea':'#ff6a41');
 }
 for(const p of explosions){c.globalAlpha=p.t*2;circle(c,p.x,p.y,p.r*(1-p.t/.38),'#ffb32f');c.globalAlpha=1}
 for(const p of dust)circle(c,p.x,p.y,p.t*8,p.color);
 c.restore();
}
function cursor(e){
 const r=canvas.getBoundingClientRect();pointer={x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height};
}
canvas.onpointermove=e=>{if(e.pointerType==='mouse'||shoot)cursor(e)};
canvas.onpointerdown=e=>{
 if(mode!=='playing')return;
 if(e.button===2){drop();return}
 cursor(e);player.a=Math.atan2(pointer.y-player.y,pointer.x-player.x);fire(player);shoot=true;canvas.setPointerCapture(e.pointerId);
};
canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=()=>shoot=false;
canvas.oncontextmenu=e=>e.preventDefault();
for(const id of ['drive','fire']){
 const pad=$(id);let active=null;
 function update(e){
  if(e.pointerId!==active)return;
  const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
  const len=Math.hypot(x,y),k=Math.max(24,len),v=len<6?[0,0]:[x/k,y/k];
  pad.firstElementChild.style.transform='translate('+v[0]*22+'px,'+v[1]*22+'px)';
  if(id==='drive')drive=v;else{aim=v;pointer=null}
 }
 pad.onpointerdown=e=>{if(mode!=='playing'||active!==null)return;active=e.pointerId;pad.setPointerCapture(active);update(e)};
 pad.onpointermove=update;
 pad.onlostpointercapture=pad.onpointercancel=e=>{
  if(e.pointerId!==active)return;
  active=null;pad.firstElementChild.style.transform='';
  if(id==='drive')drive=[0,0];else aim=[0,0];
 };
}
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||document.querySelector('dialog[open]'))return;
 if(e.code==='KeyP'&&!e.repeat){pause();return}
 if(mode!=='playing')return;
 if(['Space','ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.code))e.preventDefault();
 if(e.code==='Space'&&!e.repeat)drop();keys.add(e.code);
});
window.addEventListener('keyup',e=>keys.delete(e.code));
function suspend(){if(mode==='playing')pause()}
window.addEventListener('blur',suspend);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
document.querySelector('.site-bar')?.addEventListener('pointerdown',suspend);
document.getElementById('wk-dock')?.addEventListener('pointerdown',suspend);
$('play').onclick=()=>start();$('reset').onclick=()=>start(true);$('mine').onclick=drop;$('pause').onclick=pause;
$('sound').onclick=()=>{
 sound=!sound;$('sound').textContent=sound?'Son activé':'Son coupé';$('sound').setAttribute('aria-pressed',String(sound));tone(370,490,.1);
};
if(!document.fullscreenEnabled)$('full').hidden=true;
$('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await $('patrol').requestFullscreen()}catch{$('full').hidden=true}
};
let last=0,acc=0;
function frame(now){
 if(mode==='playing'){
  acc+=Math.min(.08,(now-last)/1000);
  while(acc>=1/120&&mode==='playing'){step(1/120);acc-=1/120}
  draw();
 }else acc=0;
 last=now;requestAnimationFrame(frame);
}
load(0);panel('menu');draw();requestAnimationFrame(frame);
})();