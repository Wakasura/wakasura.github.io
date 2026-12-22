// Run with node MusicTrainer/tests/micro.cjs. Synthetic audio, no microphone required.
const fs=require('fs'),assert=require('assert');
const code=p=>fs.readFileSync(require('path').join(__dirname,'..',p+'.js'),'utf8');
const dsp=code('shared/dsp')+'\n';
const runGuitar=new Function(dsp+code('guitar/guitar-audio')+'\n'+code('guitar/guitar-mic').split('/* ---------- accordeur')[0]+`
const GC={mode:'drill'},GT={idx:0,got:new Set()},GS=[0],Learning={step(){}};
${code('guitar/guitar').split('function gDrillAdvance(){')[1].split('function gxStop(){')[0].replace(/^/,'function gDrillAdvance(){')}
function gScore(){} function gfb(){} function gRender(){}
return {GT,gMicProcess}`);
const runPiano=new Function(dsp+code('piano/piano-mic').split('(()=>{')[0]+`
const S={pressed:new Set(),mode:'partition',idx:0},steps=[[60,64,67],[62,65,69],[72]];
const expected=()=>steps[S.idx]||[];
function press(m){if(!expected().includes(m))throw Error('wrong '+m);S.pressed.add(m);if(S.pressed.size===expected().length){S.pressed.clear();S.idx++}}
return {pianoDetector,pianoValidate,S,steps}`);
const instrument=process.argv[2]||'all';
assert.ok(['all','piano','guitar'].includes(instrument),'choose piano, guitar or all');
for(const sr of [44100,48000]){
function frame(seq,ms,t,n,amp=.03){
return Float32Array.from({length:n},(_,i)=>{
 const time=t/1000+(i-n)/sr;if(time<0)return 0;
 const chord=seq[Math.floor(time*1000/ms)]||[];
 return chord.reduce((sum,m)=>{const a=2*Math.PI*440*2**((m-69)/12)*time;return sum+amp*(Math.sin(a)+.32*Math.sin(2*a)+.17*Math.sin(3*a))},0)
})}
if(instrument!=='piano'){
for(const seq of [[40,42,44,45,47,49,51,52],[60,62,64,65,67,69,71,72],[52,52,52]]){
 const {GT,gMicProcess}=runGuitar();GT.ex={steps:seq.map(m=>({pos:[[0,m]]}))};
 for(let t=20;t<=100*seq.length;t+=20){
 const b=frame(seq.map(m=>[m]),100,t,8192);
 if(seq[1]===52){for(let i=0;i<b.length;i++){let x=(t+(i-b.length)*1000/sr)%100;b[i]*=Math.exp(-x/42)}}
 gMicProcess(b,sr)}
 console.log('guitar',sr,GT.idx,seq.length);assert.equal(GT.idx,seq.length)
}
const legato=runGuitar(),line=[52,54,56,57,59,61];
legato.GT.ex={steps:line.map(m=>({pos:[[0,m]]}))};
for(let t=20;t<=600;t+=20){
 const seq=line.map(m=>[m]), b=frame(seq,100,t,8192), tail=frame(seq,100,t-100,8192,.018);
 for(let i=0;i<b.length;i++) b[i]+=tail[i];
 legato.gMicProcess(b,sr);
}
assert.equal(legato.GT.idx,6,'overlap');
const q=runGuitar();q.GT.ex={steps:[52,52].map(m=>({pos:[[0,m]]}))};
for(let t=20;t<=500;t+=20)q.gMicProcess(frame([[52]],600,t,8192),sr);
assert.equal(q.GT.idx,1);
}
if(instrument!=='guitar'){
const {pianoDetector,pianoValidate,S,steps}=runPiano(),det=pianoDetector();
// The detector requires 44 quiet calibration frames before real notes.
for(let i=0;i<44;i++) det(new Float32Array(8192),sr,.0012);
for(let t=25;t<=900;t+=25){
 const b=frame([[60,64,67],[62,65,69],[72]],300,t,8192,.003);
 const before=S.idx;
 const {notes,fresh}=det(b,sr,.0012,steps[S.idx]||[]);
 if(t<300 && fresh.some(m=>![60,64,67].includes(m))) throw Error('overtone');
 pianoValidate(notes,fresh); if(S.idx!==before)det.advanced?.();
}
assert.equal(S.idx,3);
for(const chord of [[60],[60,64,67],[60,64,67,71],[48,55,60,64],[57,60,64]]){
 const check=pianoDetector(),hits=[];
 for(let i=0;i<44;i++)check(new Float32Array(8192),sr,.0012);
 for(let t=25;t<=450;t+=25) hits.push(...check(frame([chord],500,t,8192),sr,.0012).fresh);
 console.log('piano',hits);
 assert.deepStrictEqual(hits.sort((a,b)=>a-b),chord);
}
}
}
