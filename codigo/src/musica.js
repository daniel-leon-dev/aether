// Música de los menús: un tema lento en re menor, tocado con osciladores (sin archivos de sonido).
// Suena fuera de la partida y se apaga al entrar. En Zombis cambia a unos acordes más oscuros y sin melodía.
import {mesa} from './audio.js';
import {S} from './save.js';
const PASO=60/66/2,POR=16; // una corchea; cada acorde dura dos compases
const hz=n=>440*Math.pow(2,(n-69)/12);
// bajo y notas del acorde (números MIDI); melodia: [paso, nota, pasos que dura]
const TEMA=[
  {b:38,n:[50,57,62,65],m:[[0,69,4],[4,74,2],[6,76,2],[8,77,6]]},
  {b:34,n:[50,58,62,65],m:[[0,76,3],[3,74,1],[4,70,8]]},
  {b:41,n:[53,57,60,65],m:[[0,69,4],[4,72,2],[6,77,2],[8,76,6]]},
  {b:36,n:[52,55,60,67],m:[[0,74,3],[3,72,1],[4,67,4],[8,69,8]]}
];
const OSCURO=[{b:38,n:[50,53,57,62],m:[]},{b:39,n:[51,55,58,63],m:[]},{b:38,n:[50,53,56,62],m:[]},{b:37,n:[49,52,56,61],m:[]}];

function nota(ac,sal,t,dura,f,{tipo='triangle',g=.1,ataque=.02,corte=2000,fin=corte,des=0,pan=0}){
  const e=ac.createGain(),l=ac.createBiquadFilter(),p=ac.createStereoPanner();l.type='lowpass';l.Q.value=.6;p.pan.value=pan;
  l.frequency.setValueAtTime(corte,t);l.frequency.exponentialRampToValueAtTime(fin,t+dura);
  e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+ataque);e.gain.setTargetAtTime(0,t+Math.max(ataque,dura*.62),dura*.15);
  for(const d of des?[-des,des]:[0]){const o=ac.createOscillator();o.type=tipo;o.frequency.value=f;o.detune.value=d;o.connect(l);o.start(t);o.stop(t+dura*1.4);}
  l.connect(e);e.connect(p);p.connect(sal);
}
// programa lo que suena en un paso. Aparte de lo demas para poder tocarlo sin altavoces en las pruebas
export function toca(ac,sal,t,paso,oscuro){
  const i=paso%POR,vuelta=paso/(POR*4)|0,L=oscuro?OSCURO:TEMA,A=L[(paso/POR|0)%4],dura=POR*PASO;
  if(!i){
    A.n.forEach((n,k)=>nota(ac,sal,t,dura*1.1,hz(n),{tipo:'sawtooth',g:.026,ataque:1.7,corte:oscuro?420:560,fin:oscuro?300:1150,des:7,pan:(k-1.5)*.4}));
    nota(ac,sal,t,dura,hz(A.b),{g:.15,ataque:.5,corte:380});
  }
  // latido
  if(i%8===0||i%8===1&&oscuro){const o=ac.createOscillator(),e=ac.createGain();o.frequency.setValueAtTime(82,t);o.frequency.exponentialRampToValueAtTime(38,t+.16);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(i%8?.14:.24,t+.008);e.gain.exponentialRampToValueAtTime(.001,t+.5);o.connect(e);e.connect(sal);o.start(t);o.stop(t+.55);}
  // arpegio; en la primera vuelta entra a mitad
  if(!oscuro&&(vuelta||paso>=POR*2)&&i%2===0)nota(ac,sal,t,.55,hz(A.n[[0,2,1,3,2,1,3,2][i/2]]+12),{g:.03,ataque:.006,corte:1900,fin:500,pan:i%4?.35:-.35});
  // la melodia descansa una vuelta de cada tres
  if((vuelta%3)!==2)for(const[q,n,d]of A.m)if(q===i)nota(ac,sal,t,d*PASO*1.15,hz(n),{g:.075,ataque:.05,corte:2300,fin:1100,des:4});
}
let ac=null,sal=null,sig=0,paso=0,osc=false,nivel=0;
// se llama varias veces por segundo: suena = hay menu delante
export function musica(suena,tono){
  const M=mesa();if(!M)return;
  const v=suena?S.set.mus*1.7:0;
  // audio.js puede rehacer el contexto entero (cascos nuevos, suspension): se empieza de cero en el nuevo
  if(ac!==M.ac){if(!v)return;ac=M.ac;sal=ac.createGain();sal.gain.value=0;sal.connect(M.master);const eco=ac.createGain();eco.gain.value=.8;sal.connect(eco);eco.connect(M.verb);nivel=0;sig=0;}
  const t=ac.currentTime;
  if(v!==nivel){sal.gain.cancelScheduledValues(t);sal.gain.setTargetAtTime(v,t,v>nivel?.8:v?.15:.35);nivel=v;}
  if(!v){sig=0;return;}
  if(!sig){sig=t+.15;paso=0;osc=tono==='zom';}
  // si la ventana ha estado parada no se tocan de golpe las notas atrasadas
  if(sig<t){const n=Math.ceil((t-sig)/PASO);sig+=n*PASO;paso+=n;}
  while(sig<t+1.6){if(paso%POR===0)osc=tono==='zom';toca(ac,sal,sig,paso++,osc);sig+=PASO;}
}
