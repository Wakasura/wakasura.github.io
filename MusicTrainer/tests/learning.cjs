const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=p=>fs.readFileSync(path.join(__dirname,'..',p+'.js'),'utf8');
const storage={};
const env=vm.createContext({location:{pathname:'/MusicTrainer/guitar/'},localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v},console});
vm.runInContext(code('shared/music')+'\nconst GC={solfege:false};\n'+code('guitar/guitar-core')+'\n'+code('shared/learning'),env);
vm.runInContext(`
for(let tonic=0;tonic<12;tonic++)for(const [v,intervals] of Object.entries(SCALES_G))for(let s=0;s<2;s++){
 const e=gxOctave(tonic,v,s),up=e.steps.slice(0,intervals.length+1).map(st=>GS[st.pos[0][0]]+st.pos[0][1]);
 if(up[0]%12!==tonic||up.at(-1)!==up[0]+12||up.some((n,i)=>n-up[0]!==[...intervals,12][i]))throw Error('Incorrect octave '+tonic+' '+v+' '+s);
 if(e.steps.some(st=>st.pos.some(([s,f])=>f<0||f>e.nf)))throw Error('Invisible position');
}
for(const v of ['basic','perm','skip'])if(gxDex(v).steps.length!==48)throw Error('Incorrect dexterity');
for(const c of GLIB.filter(c=>c[3]==='o'||c[3]==='7'))for(const v of ['basic','alternating'])if(gxPicking(c[0],v).steps.some(st=>!st.pos[0]))throw Error('Invalid picking');
for(const key of Object.keys(GPROG))for(const v of Object.keys(GPV))if(gxProg(key,v).steps.length!==4)throw Error('Invalid progression');
Learning.begin('drill',3);Learning.step(0,3);Learning.wrong(1);Learning.step(1,3);Learning.step(2,3);
Learning.begin('skipped',3);Learning.step(1,3);Learning.step(2,3);
const good=Learning.Rhythm.evaluate([0,500,1000],[20,495,1050],100);
if(good.accuracy!==100||good.misses!==0||good.extras!==0)throw Error('Perfect timing');
const poor=Learning.Rhythm.evaluate([0,500,1000],[20,100,1500],100);
if(poor.accuracy!==20||poor.misses!==2||poor.extras!==2)throw Error('Misses or extra hits');
`,env);
const r=JSON.parse(storage['waka.learning.guitar']);assert.equal(r.drill.best,75);assert.equal(r.drill.runs,1);assert.equal(r.skipped,undefined);
console.log('LEARNING PASS: 120 scale routes, all picking/progressions, step validation and rhythm scoring');
