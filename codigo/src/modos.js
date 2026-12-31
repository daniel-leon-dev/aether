// Los modos de Partida y en que mapas se juegan (todos en todos; la ciudad tiene una version para equipos y otra para el resto).
import {MAPS,ZOM} from './maps.js';
export const TIPOS={
  ffa:{n:'Todos contra todos',d:'Cada uno por su cuenta. Gana quien haga más bajas.'},
  tdm:{n:'Duelo por equipos',d:'Dos equipos. Gana el que haga más bajas.'},
  dom:{n:'Dominio',d:'Tres banderas: A, B y C. Cada una que tengas da un punto cada 5 segundos. A mitad de partida se cambia de lado.'},
  sd:{n:'Buscar y destruir',d:'Por rondas y con una sola vida. Unos ponen la bomba en A o en B; los otros lo impiden. Cada ronda se cambia de lado.'},
  ctf:{n:'Capturar la bandera',d:'Roba la bandera rival y llévala a tu base con la tuya en su sitio. A mitad de partida se cambia de lado.'},
  rey:{n:'Rey de la colina',d:'Una zona que cambia de sitio cada minuto. Si solo hay gente de tu equipo dentro, sumáis un punto por segundo. Gana el primero a 150.'},
  escalada:{n:'Escalada de armas',d:'Cada baja te da el arma siguiente: 16 armas y la última, a cuchillo. Si te matan a cuchillo, bajas un nivel.'},
  infeccion:{n:'Infección',d:'Un bot empieza infectado y va a cuchillo. Quien cae se pasa a su bando. Aguanta hasta el final para ganar.'},
  unabala:{n:'Una bala',d:'Una Cobra .50 con una sola bala que mata de un tiro. Cada baja te da otra. Tienes tres vidas y gana el último en pie.'}
};
export const porEquipos=m=>['tdm','dom','sd','ctf','rey'].includes(m);
export const conObjetivo=m=>['dom','sd','ctf','rey'].includes(m);
// el Rey de la colina solo va en los mapas grandes: la Ciudad en Ruinas y el Distrito Quemado
export const MAPAS_REY=['ruinas','distrito'];
export const mapasPara=k=>MAPS.slice(0,ZOM).map((m,i)=>[i,m]).filter(([,m])=>k==='rey'?MAPAS_REY.includes(m.id):m.id!==(k==='tdm'?'ruinas':'ruinas2'));
// el mismo mapa (o su version) para otro modo
export const mapaPara=(k,i)=>{const L=mapasPara(k),id=MAPS[i]?.id.replace(/2$/,'');return(L.find(([j])=>j===i)||L.find(([,m])=>m.id.replace(/2$/,'')===id)||L[0])[0];};
export const RONDAS_SD=[3,4,6];
