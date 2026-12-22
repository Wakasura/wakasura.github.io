/* Lecture des exemples de théorie avec le son choisi par la page. */
document.addEventListener('click', e=>{                        // boutons « écouter » des leçons : data-play, data-vel, data-gap, data-dur, data-chord
  const b = e.target.closest('[data-play],[data-seq]'); if(!b) return;
  const play = theorySound;        // son propre à l’instrument
  if(b.dataset.seq){ const gap = +b.dataset.gap||900, dur = +b.dataset.dur||gap*.95;               // data-seq : accords séparés par |, notes par ,
    b.dataset.seq.split('|').forEach((g,i)=>g.split(',').forEach(m=>setTimeout(()=>play(+m,.7,dur), i*gap))); return; }
  const ms = b.dataset.play.split(',').map(Number), vs = (b.dataset.vel||'.7').split(',').map(Number), gap = +b.dataset.gap||450, dur = +b.dataset.dur||gap*1.6;
  ms.forEach((m,i)=>setTimeout(()=>play(m, vs[i]??vs[0], dur), b.dataset.chord ? 0 : i*gap));
});
