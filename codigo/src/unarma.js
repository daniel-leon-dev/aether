// Modo "Un arma": todos (tú y los bots) llevan la misma arma toda la partida.
// Se elige en el menú de la partida: las tuyas de siempre, una que eliges tú o una al azar.
import {WEAPONS} from './weapons.js';
import {S} from './save.js';

// modos normales en los que se puede jugar con una sola arma
export const CON_UNA=['ffa','tdm','dom','sd','ctf','rey'];
// grupos para elegir; los lanzacohetes, la ballesta, el lanzallamas y la bengala y los cuchillos arrojadizos (Filo) no entran porque los bots no saben usarlos
export const GRUPOS={asalto:['Fusiles',['firma','asalto'],1],subfusiles:['Subfusiles',['subfusiles']],escopetas:['Escopetas',['escopetas']],precision:['Precisión',['precisión']],pesadas:['Pesadas',['ligeras']],pistolas:['Pistolas',['firma','pistolas'],2]};
const FUERA=new Set(['bengala']);
export const armasDe=k=>{const[,cls,slot]=GRUPOS[k];return Object.entries(WEAPONS).filter(([id,w])=>cls.includes(w.cls)&&(!slot||w.slot===slot)&&!w.especial&&!w.hoja&&!FUERA.has(id)).map(([id])=>id);};
export const TODAS=()=>Object.keys(GRUPOS).flatMap(armasDe);
// lo que hay elegido en el menú: '' (las tuyas), 'elige' o 'azar'
export const modoUna=()=>['elige','azar'].includes(S.set.unModo)?S.set.unModo:'';
export const elegida=()=>TODAS().includes(S.set.unArma)?S.set.unArma:'ak47';
// el arma de esta partida, o null si cada uno lleva la suya
export function armaPartida(modo,az=Math.random){
  const m=modoUna();if(!m||!CON_UNA.includes(modo))return null;
  if(m==='elige')return elegida();
  const L=GRUPOS[S.set.unGrupo]?armasDe(S.set.unGrupo):TODAS();
  return L[az()*L.length|0];
}
