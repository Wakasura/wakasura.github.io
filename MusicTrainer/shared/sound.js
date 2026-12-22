/* ---------- son : piano échantillonné (Tone.js) avec repli oscillateur ---------- */
let actx, samp;
let audioFeedback = () => {};
let pianoMuteUntil=0;
function playNote(m, vel=.8, dur=1000, when){
  pianoMuteUntil=Math.max(pianoMuteUntil, performance.now()+(Number.isFinite(dur)?dur:900)+350);
  if(dur===Infinity) sustained.delete(m);                                  // touche rejouée pendant la pédale
  if(window.Tone){
    Tone.start();
    if(!samp) samp = new Tone.Sampler({urls:{A1:'A1.mp3',C2:'C2.mp3',A2:'A2.mp3',C3:'C3.mp3',A3:'A3.mp3',C4:'C4.mp3',A4:'A4.mp3',C5:'C5.mp3',A5:'A5.mp3',C6:'C6.mp3',A6:'A6.mp3',C7:'C7.mp3'},
      baseUrl:'https://tonejs.github.io/audio/salamander/', release:1, onload:()=>audioFeedback('Sons de piano chargés',true), onerror:()=>audioFeedback('Échantillons indisponibles : son simplifié',false)}).toDestination();
    if(samp.loaded){ const n = Tone.Frequency(m,'midi').toNote();
      dur===Infinity ? samp.triggerAttack(n,undefined,vel) : samp.triggerAttackRelease(n,dur/1000,when,vel); return; }
  }
  actx = actx || new (window.AudioContext||window.webkitAudioContext)();
  const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime, L = Math.min(dur,1500)/1000;
  o.type='triangle'; o.frequency.value = 440*Math.pow(2,(m-69)/12);
  g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(0.4*vel,t+0.01);
  g.gain.exponentialRampToValueAtTime(0.0001,t+L);
  o.connect(g).connect(actx.destination); o.start(t); o.stop(t+L+.05);
}
/* pédale de sustain (MIDI CC64) : les notes relâchées pendant la pédale sont retenues jusqu'à son relâchement */
const sustained = new Set(); let pedal = false;
function offNote(m){ if(samp?.loaded) try{ samp.triggerRelease(Tone.Frequency(m,'midi').toNote()); }catch(e){} }
function releaseNote(m){ if(pedal) sustained.add(m); else offNote(m); }
function setPedal(on){ pedal = on; if(!on){ sustained.forEach(offNote); sustained.clear(); } }
