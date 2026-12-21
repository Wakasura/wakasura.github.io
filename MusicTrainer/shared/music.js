/* Utilitaires musicaux communs, sans moteur de jeu ni dépendance au rendu. */
const $ = id => document.getElementById(id);

const STEP = {C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const r3 = x => Math.round(x*1000)/1000;
const LET = ['C','D','E','F','G','A','B'], LPC = [0,2,4,5,7,9,11], FR = ['Do','Ré','Mi','Fa','Sol','La','Si'];
const CACC = {'-2':'♭♭','-1':'♭','0':'','1':'♯','2':'♯♯'};
const cfr = n => FR[LET.indexOf(n.step)] + CACC[n.alter], csy = n => n.step + CACC[n.alter];     // « Mi♭ » / « E♭ »
const R_MAJ = [['C',0],['D',-1],['D',0],['E',-1],['E',0],['F',0],['F',1],['G',0],['A',-1],['A',0],['B',-1],['B',0]];
const R_MIN = [['C',0],['C',1],['D',0],['E',-1],['E',0],['F',0],['F',1],['G',0],['G',1],['A',0],['B',-1],['B',0]];
const shuffle = a => { a = a.slice(); for(let i=a.length-1;i>0;i--){ const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; } return a; };
const QN = 3;
