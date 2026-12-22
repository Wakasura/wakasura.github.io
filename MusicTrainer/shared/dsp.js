/* Mesures et FFT audio communes aux détecteurs. */
const midiToHz = (m, a4=440) => a4*Math.pow(2, (m-69)/12);
const hzToMidi = (f, a4=440) => 69+12*Math.log2(f/a4);
function audioRms(b){ let s = 0; for(let i=0;i<b.length;i++) s += b[i]*b[i]; return Math.sqrt(s/b.length); }

/* FFT (taille puissance de 2, fenêtre de Hann) -> spectre d'amplitude */
function fftMagnitude(x){
  const N = x.length, re = new Float32Array(N), im = new Float32Array(N);
  for(let i=0;i<N;i++) re[i] = x[i]*(.5-.5*Math.cos(2*Math.PI*i/(N-1)));
  for(let i=1,j=0;i<N;i++){ let bit = N>>1; for(; j&bit; bit>>=1) j ^= bit; j ^= bit; if(i<j){ const t = re[i]; re[i] = re[j]; re[j] = t; } }
  for(let len=2; len<=N; len<<=1){ const ang = -2*Math.PI/len, wr = Math.cos(ang), wi = Math.sin(ang), h = len>>1;
    for(let i=0;i<N;i+=len){ let cr = 1, ci = 0;
      for(let k=0;k<h;k++){ const a = i+k, b = a+h, vr = re[b]*cr-im[b]*ci, vi = re[b]*ci+im[b]*cr;
        re[b] = re[a]-vr; im[b] = im[a]-vi; re[a] += vr; im[a] += vi; const n = cr*wr-ci*wi; ci = cr*wi+ci*wr; cr = n; } } }
  const mag = new Float32Array(N>>1); for(let i=0;i<mag.length;i++) mag[i] = Math.hypot(re[i], im[i]); return mag;
}
