// Run with node MusicTrainer/tests/micro.cjs. Synthetic audio, no microphone required.
const fs=require('fs'),assert=require('assert');
const code=p=>fs.readFileSync(require('path').join(__dirname,'../js',p+'.js'),'utf8');
const lib=code('guitar-audio')+'\n'+code('piano-mic').split('(()=>{')[0]+code('guitar-mic').split('/* ---------- accordeur')[0];
const run=new Function(lib+`
const GC={mode:'drill'},GT={idx:0,got:new Set()},GS=[0],S={pressed:new Set(),mode:'partition',idx:0},steps=[[60,64,67],[62,65,69],[72]];
const expected=()=>steps[S.idx]||[];
function press(m){if(!expected().includes(m))throw Error('wrong '+m);S.pressed.add(m);if(S.pressed.size===expected().length){S.pressed.clear();S.idx++}}
function gScore(){} function gfb(){} function gRender(){}
return {pianoDetector,pianoValidate,GT,GM,gMicProcess,S}`);
for(const sr of [44100,48000]){
function frame(seq,ms,t,n,amp=.03){
return Float32Array.from({length:n},(_,i)=>{
 const time=t/1000+(i-n)/sr;if(time<0)return 0;
 const chord=seq[Math.floor(time*1000/ms)]||[];
 return chord.reduce((sum,m)=>{const a=2*Math.PI*440*2**((m-69)/12)*time;return sum+amp*(Math.sin(a)+.32*Math.sin(2*a)+.17*Math.sin(3*a))},0)
})}
for(const seq of [[40,42,44,45,47,49,51,52],[60,62,64,65,67,69,71,72],[52,52,52]]){
 const {GT,gMicProcess}=run();GT.ex={steps:seq.map(m=>({pos:[[0,m]]}))};
 for(let t=20;t<=100*seq.length;t+=20){
 const b=frame(seq.map(m=>[m]),100,t,8192);
 if(seq[1]===52){for(let i=0;i<b.length;i++){let x=(t+(i-b.length)*1000/sr)%100;b[i]*=Math.exp(-x/42)}}
 gMicProcess(b,sr)}
 console.log('guitar',sr,GT.idx,seq.length);assert.equal(GT.idx,seq.length)
}
const legato=run(),line=[52,54,56,57,59,61];
legato.GT.ex={steps:line.map(m=>({pos:[[0,m]]}))};
for(let t=20;t<=600;t+=20){
 const seq=line.map(m=>[m]), b=frame(seq,100,t,8192), tail=frame(seq,100,t-100,8192,.018);
 for(let i=0;i<b.length;i++) b[i]+=tail[i];
 legato.gMicProcess(b,sr);
}
assert.equal(legato.GT.idx,6,'overlap');
const {pianoDetector,pianoValidate,S}=run(),det=pianoDetector();
for(let t=25;t<=900;t+=25){
 const b=frame([[60,64,67],[62,65,69],[72]],300,t,8192,.003);
 const {notes,fresh}=det(b,sr,.0012);
 if(t<300 && fresh.some(m=>![60,64,67].includes(m))) throw Error('overtone');
 pianoValidate(notes,fresh);
}
assert.equal(S.idx,3);
for(const chord of [[60],[60,64,67],[60,64,67,71],[48,55,60,64],[57,60,64]]){
 const check=pianoDetector(),hits=[];
 for(let t=25;t<=450;t+=25) hits.push(...check(frame([chord],500,t,8192),sr,.0012).fresh);
 console.log('piano',hits);
 assert.deepStrictEqual(hits.sort(),chord);
}
const q=run();q.GT.ex={steps:[52,52].map(m=>({pos:[[0,m]]}))};
for(let t=20;t<=500;t+=20)q.gMicProcess(frame([[52]],600,t,8192),sr);
assert.equal(q.GT.idx,1);
}