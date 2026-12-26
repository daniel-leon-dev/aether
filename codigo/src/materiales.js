// Que balas atraviesan que cosas. Cada bala sale con una potencia; cruzar algo le resta grosor (en metros) x dureza.
// Si le llega, sale por el otro lado con menos daño; si no, se queda dentro.
// hueco: a partir de ese grosor ya no frena mas (una caja o un contenedor son paredes finas con aire dentro).
const MAT = {
  rejilla:{dureza:.2}, luz:{dureza:.5}, agua:{dureza:.5}, nieve:{dureza:1},
  madera:{dureza:1,hueco:.3}, tejas:{dureza:1.5}, blanco:{dureza:1.6}, adobe:{dureza:1.9},
  chapa:{dureza:2.4,hueco:.2}, ladrillo:{dureza:2.6}, hormigon:{dureza:3.4}, piedra:{dureza:4},
  oscura:{dureza:3}, metal:{dureza:5}, laton:{dureza:5}, arena:{dureza:6}
  // roca, asfalto, el suelo, los limites del mapa y las cortinas de niebla no se atraviesan
};
export const freno = (b, grosor) => {
  const m = MAT[b.m];
  return m ? Math.min(grosor,b.hueco ?? m.hueco ?? Infinity)*m.dureza : Infinity;
};

const CLASE = {pistolas:.22,escopetas:.16,subfusiles:.36,asalto:.8,ligeras:1.15,'precisión':1.6};
const PROPIA = {aether:.85,vectra:.3,cobra:.45,scar:1,eclipse:5.2,pulsar:.45};
export function potencia(s) {
  if(s.rocket || s.virote || s.llama)return 0;
  // las piezas que atraviesan rivales tambien ayudan con las paredes. Los de precision ya lo llevan de serie
  return (PROPIA[s.id] ?? CLASE[s.cls] ?? 0)*(s.perf && s.cls!=='precisión' ? 1.3 : 1);
}
// lo que conserva del daño: del 85 % si apenas la frena al 35 % si sale justa
export const conserva = (gasto, tenia) => .35+.5*(1-gasto/tenia);

export function atraviesa(s) {
  const p = potencia(s);
  if(!p)return 'Nada';
  if(p < .3)return 'Tablas finas';
  if(p < .5)return 'Cajas de madera';
  if(p < 1.05)return 'Madera, chapa y adobe';
  if(p < 1.4)return 'Hasta ladrillo';
  return 'Hasta hormigón';
}
