import nuketown from '../recursos/mapas/nuketown.webp';
import rust from '../recursos/mapas/rust.webp';
import firingrange from '../recursos/mapas/firingrange.webp';
import raid from '../recursos/mapas/raid.webp';
import hijacked from '../recursos/mapas/hijacked.webp';
import highrise from '../recursos/mapas/highrise.webp';
// Fotos de los mapas, sacadas del propio juego. Los tres mapas grandes se usan tambien como arenas (id acabado en 1).
import zoco from '../recursos/mapas/zoco.webp';import puerto from '../recursos/mapas/puerto.webp';import ruinas from '../recursos/mapas/ruinas.webp';import ruinas2 from '../recursos/mapas/ruinas2.webp';
import nieve from '../recursos/mapas/nieve.webp';import ciudadela from '../recursos/mapas/ciudadela.webp';import faro from '../recursos/mapas/faro.webp';import acuario from '../recursos/mapas/acuario.webp';
import estacion from '../recursos/mapas/estacion.webp';import ruinasz from '../recursos/mapas/ruinasz.webp';import campo from '../recursos/mapas/campo.webp';import patio from '../recursos/mapas/patio.webp';
import pasillos from '../recursos/mapas/pasillos.webp';import larga from '../recursos/mapas/larga.webp';
const icono=(cielo,suelo,escena)=>'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect width="320" height="180" fill="${cielo}"/><path fill="${suelo}" d="M0 130H320V180H0Z"/>${escena}</svg>`);
const cupula=icono('#e8ac69','#895738','<circle cx="238" cy="50" r="29" fill="#ffdf97"/><path fill="#734839" d="M0 130V75L60 100L96 78L235 112L320 69V130Z"/><path fill="#f3e7d4" stroke="#ab9581" d="M90 95A70 70 0 0 1 230 95Z M90 95L160 25L230 95L160 60Z"/><path fill="#374455" d="M80 90H240V145H80Z"/><path fill="#ee7433" d="M75 90H245V99H75Z"/><path fill="#141e2e" d="M141 110H179V145H141Z"/>');
const terminal=icono('#85c8e3','#384b63','<path fill="#fff" d="M45 99Q49 81 92 81H208L242 36H259L250 89L272 100L188 111H159L118 145H96L115 111H72Q45 111 45 99Z"/><path fill="#165292" d="M208 81L242 36H259L250 81Z"/><path stroke="#203b56" stroke-width="6" stroke-dasharray="6 5" d="M72 92H206"/><path stroke="#183451" stroke-width="9" d="M0 14H320M42 0V180M282 0V180"/>');
const refineria=icono('#ffb15e','#543f40','<circle cx="240" cy="50" r="34" fill="#ffedba"/><path fill="#433440" d="M66 140V18H85V140M119 140V41H134V140M0 80H320V94H0Z"/><rect x="168" y="58" width="93" height="90" rx="18" fill="#d5d4c6"/><path stroke="#b53f21" stroke-width="16" d="M168 89H261"/>');
const acueducto=icono('#70babc','#c68952','<path fill="#f3d09a" d="M0 38H320V142H290V94a30 30 0 0 0-60 0v48h-40V94a30 30 0 0 0-60 0v48H90V94a30 30 0 0 0-60 0v48H0Z"/><path stroke="#974e32" stroke-width="9" d="M0 38H320"/>');
const FOTOS={nuketown,rust,firingrange,raid,hijacked,highrise,refineria,acueducto,cupula,terminal,zoco,puerto,ruinas,ruinas2,nieve,ciudadela,faro,acuario,estacion,ruinasz,campo,patio,pasillos,larga};
export const foto=m=>FOTOS[m.id]||FOTOS[m.id.replace(/1$/,'')]||'';
