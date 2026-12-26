// Fotos de los mapas, sacadas del propio juego. Los tres mapas grandes se usan tambien como arenas (id acabado en 1).
import zoco from '../recursos/mapas/zoco.webp';import puerto from '../recursos/mapas/puerto.webp';import ruinas from '../recursos/mapas/ruinas.webp';import ruinas2 from '../recursos/mapas/ruinas2.webp';
import nieve from '../recursos/mapas/nieve.webp';import ciudadela from '../recursos/mapas/ciudadela.webp';import faro from '../recursos/mapas/faro.webp';import acuario from '../recursos/mapas/acuario.webp';
import estacion from '../recursos/mapas/estacion.webp';import ruinasz from '../recursos/mapas/ruinasz.webp';import campo from '../recursos/mapas/campo.webp';import patio from '../recursos/mapas/patio.webp';
import pasillos from '../recursos/mapas/pasillos.webp';import larga from '../recursos/mapas/larga.webp';
const FOTOS={zoco,puerto,ruinas,ruinas2,nieve,ciudadela,faro,acuario,estacion,ruinasz,campo,patio,pasillos,larga};
export const foto=m=>FOTOS[m.id]||FOTOS[m.id.replace(/1$/,'')]||'';
