import {especiales,modeloEspecial} from './especiales.js';
import {bastion} from './escudo.js';
import {DOMINIO} from './dominio.js';
import {THREE,clamp} from './util.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {canvasTex,pbr,glowTex} from './textures.js';
import {CAMOS,camoMat} from './camos.js';
import {acabar,redondea,curva,arista,pule,parte,ocluye} from './acabados.js';
import {realistas} from './modelos.js';
import {ARMAS2,ESP2,TINTE,disparo,modelos} from './arsenal.js';
import {RARAS,TINTE_RARAS,modelosRaras} from './raras-armas.js';
import {ARMAS_IMP} from './armas-importadas.js';
import {CUCHILLOS} from './cuchillos.js';
import {ARMAS_BR,TINTE_BR} from './armas-br.js';
Object.assign(TINTE,TINTE_RARAS,TINTE_BR);
export {JUEGOS} from './arsenal.js';
// ---------- DATOS ----------  dmg por bala, rof disparos/min, sp dispersion cadera, rec retroceso
export const WEAPONS={
 aether:{name:'AETHER',cls:'firma',slot:1,type:'Rifle insignia · solo tuyo',price:0,dmg:32,rof:640,mag:32,rel:2.0,sp:.026,rec:.9,rng:42,auto:1,mv:.95,ads:.2,own:1,arc:1,snd:{pitch:1.12,body:1.1,arc:1},optic:'nucleo'},
 vectra:{name:'VECTRA',cls:'firma',slot:2,type:'Pistola insignia · solo tuya',price:0,dmg:38,rof:250,mag:12,rel:1.35,sp:.02,rec:1.5,rng:30,mv:1.03,ads:.13,own:1,arc:1,snd:{pitch:1.35,body:.8,arc:1}},
 p19:{name:'P-19',cls:'pistolas',slot:2,type:'Pistola semiautomática',price:400,dmg:28,rof:460,mag:17,rel:1.3,sp:.018,rec:.8,rng:30,mv:1.05,ads:.12,snd:{pitch:1.45,body:.6}},
 cobra:{name:'Cobra .50',cls:'pistolas',slot:2,type:'Pistola pesada',price:1400,dmg:60,rof:180,mag:7,rel:1.6,sp:.024,rec:2.6,rng:32,mv:1.02,ads:.16,snd:{pitch:.95,body:1.2}},
 vibora:{name:'Víbora 9',cls:'subfusiles',slot:1,type:'Subfusil compacto',price:1200,dmg:25,rof:900,mag:30,rel:1.6,sp:.03,rec:.62,rng:12,auto:1,mv:1.05,ads:.14,snd:{pitch:1.4,body:.65}},
 px90:{name:'PX-90',cls:'subfusiles',slot:1,type:'Subfusil bullpup',price:2200,dmg:25,rof:860,mag:50,rel:2.2,sp:.032,rec:.55,rng:18,auto:1,mv:1.03,ads:.16,snd:{pitch:1.5,body:.6}},
 trueno:{name:'Trueno 12',cls:'escopetas',slot:1,type:'Escopeta de corredera',price:1800,dmg:18,pel:9,rof:75,mag:7,rel:2.6,sp:.045,rec:3.4,rng:9,mv:1,ads:.19,snd:{pitch:.72,body:1.7},pump:1},
 ak47:{name:'AK-47',cls:'asalto',slot:1,type:'Fusil de asalto automático',price:2000,dmg:36,rof:600,mag:30,rel:2.2,sp:.032,rec:1.35,rng:48,auto:1,mv:.96,ads:.21,snd:{pitch:.92,body:1.2}},
 halcon:{name:'Halcón SPR',cls:'precisión',slot:1,type:'Tirador semiautomático',price:3600,dmg:64,rof:250,mag:12,rel:2.3,sp:.05,rec:2.1,rng:100,mv:.93,ads:.27,snd:{pitch:.88,body:1.4},optic:'x4'},
 m250:{name:'M250 Titán',cls:'ligeras',slot:1,type:'Ametralladora ligera',price:4200,dmg:32,rof:620,mag:100,rel:4.2,sp:.042,rec:1.05,rng:52,auto:1,mv:.86,ads:.32,snd:{pitch:.85,body:1.3}},
 rpg:{name:'RPG-7',cls:'lanzadores',slot:1,type:'Lanzacohetes',price:7500,dmg:320,rof:40,mag:1,rel:2.8,sp:.02,rec:4,rng:80,mv:.88,ads:.3,rocket:1,rad:7,snd:{pitch:.6,body:1.6}},
 // secundarias que pegan como una principal en su terreno
 matador:{name:'Matador .454',cls:'pistolas',slot:2,type:'Revólver de gran calibre · atraviesa a un rival',price:3800,dmg:64,rof:170,mag:6,rel:2.4,sp:.022,rec:3.2,rng:55,mv:1,ads:.17,perf:1,snd:{pitch:.74,body:1.6},sin:['carg']},
 avispa:{name:'Avispa',cls:'pistolas',slot:2,type:'Pistola ametralladora · vacía el cargador en un suspiro',price:2400,dmg:22,rof:960,mag:24,rel:1.7,sp:.036,rec:1.25,rng:14,auto:1,mv:1.04,ads:.13,snd:{pitch:1.55,body:.55}},
 bengala:{name:'Bengala',cls:'pistolas',slot:2,type:'Pistola de bengalas · estalla y deja ardiendo',price:5200,dmg:60,rof:70,mag:1,rel:1.5,sp:.014,rec:2.2,rng:40,mv:1.02,ads:.15,virote:1,bengala:1,rad:3.2,fuego:18,haz:'#ff7a2a',snd:{pitch:.9,body:1.1},sin:['optic','boca','bajo','carg']},
 gemelas:{name:'Gemelas P-19',cls:'pistolas',slot:2,type:'Dos pistolas a la vez',price:12000,dmg:25,rof:680,mag:34,rel:2.1,sp:.034,rec:.75,rng:22,mv:1.03,ads:.14,snd:{pitch:1.4,body:.65},sin:['optic','boca','bajo']},
 eclipse:{name:'Eclipse',cls:'precisión',slot:1,type:'Cañón de riel · cruza hasta los muros más gruesos',price:45000,dmg:108,rof:54,mag:4,rel:2.7,sp:.06,rec:3.6,rng:110,mv:.9,ads:.32,haz:'#b06aff',snd:{pitch:1.9,body:1.7,arc:1},optic:'x4',sin:['boca']},
 ciclon:{name:'Ciclón M134',cls:'ligeras',slot:1,type:'Ametralladora giratoria · tarda en arrancar',price:60000,dmg:19,rof:1260,mag:200,rel:5,sp:.05,rec:.42,rng:38,auto:1,giro:1,mv:.76,ads:.36,snd:{pitch:1.15,body:.8},sin:['optic','boca','bajo']},
 ballesta:{name:'Ballesta Nébula',cls:'lanzadores',slot:1,type:'Virotes que explotan al clavarse',price:20000,dmg:70,rof:60,mag:1,rel:1.35,sp:.012,rec:1.6,rng:75,mv:.98,ads:.2,virote:1,rad:3.8,snd:{pitch:1,body:1},optic:'punto',sin:['boca','bajo','carg']},
 dragon:{name:'Dragón',cls:'fuego',slot:1,type:'Lanzallamas de corto alcance · deja ardiendo',price:30000,dmg:14,rof:900,mag:90,rel:3,sp:.09,rec:.12,rng:9,auto:1,llama:1,fuego:24,mv:.92,ads:.25,snd:{pitch:1,body:1},sin:['optic','boca','bajo']},
};
Object.assign(WEAPONS,ARMAS2);
// todos los de precision atraviesan a los rivales que pillen en linea (cada uno que cruza le quita un 15 % de daño a la bala)
for(const id in WEAPONS)if(WEAPONS[id].cls==='precisión')WEAPONS[id].perf=9;
// armas que ya no estan porque repetian el papel de otra, con lo que costaban: a quien las tenia se le devuelve el oro
export const RETIRADAS={boreal:4800,arc6:2600,coyote:1800,cuervo:4000,coloso:6500,m1911:500,mp5:2400,spas:3000,ascua:700,avispon:2400,caldera:4000,centinela:3800,buitre:4400,meteoro:2200,rompehielos:4600};
for(const k in RARAS)Object.defineProperty(WEAPONS,k,{value:RARAS[k]});
for(const k in ARMAS_BR)Object.defineProperty(WEAPONS,k,{value:ARMAS_BR[k]});
for(const [id,value] of Object.entries(especiales))Object.defineProperty(WEAPONS,id,{value});
Object.defineProperty(WEAPONS,'bastion',{value:{name:'Bastión',cls:'cuerpo',slot:3,dmg:85,rof:85,mag:1,rel:1,sp:.01,rec:1,rng:2,mv:.78,ads:.22,snd:{pitch:.6,body:1}}});
// el cuchillo lo lleva todo el mundo en el 3: no se compra ni sale en listas (por eso no es enumerable)
Object.defineProperty(WEAPONS,'cuchillo',{value:{name:'Cuchillo',cls:'cuerpo',slot:3,type:'Cuchillo',price:0,dmg:175,rof:120,mag:1,rel:1,sp:.01,rec:1,rng:3,mv:1.12,ads:.2,snd:{pitch:1,body:1},sin:['optic','boca','bajo','carg']}});
export const CLASSES=[['firma','Insignia'],['pistolas','Secundarias'],['subfusiles','Subfusiles'],['escopetas','Escopetas'],['asalto','Asalto'],['precisión','Precisión'],['ligeras','Ligeras'],['lanzadores','Lanzadores'],['fuego','Fuego']];
export const SKINS={fabrica:{name:'Fábrica',price:0,css:'linear-gradient(135deg,#3a3f47,#1a1c20)'},estelar:{name:'Llanero estelar',price:3500,solo:'llanero',css:'linear-gradient(135deg,#9aa3ad 0 30%,#2b2f36 30% 70%,#111 70%)'},oliva:{name:'Verde oliva',price:150,css:'linear-gradient(135deg,#5b6538,#333b20)'},artico:{name:'Ártico',price:400,css:'linear-gradient(135deg,#fff,#aeb9c4)'},cobalto:{name:'Cobalto',price:600,css:'linear-gradient(135deg,#1f6bd8,#0b2f77)'},carmesi:{name:'Telaraña',price:600,css:'repeating-conic-gradient(#8e1220 0 9%,#3a060c 10% 11%)'},desierto:{name:'Digital',price:800,css:'conic-gradient(#b99a68 25%,#7d6440 0 50%,#d8c092 0 75%,#584529 0) 0 0/14px 14px'},tigre:{name:'Tigre',price:1200,css:'repeating-linear-gradient(115deg,#d9781f 0 9px,#17110d 10px 15px)'},oro:{name:'Baño de oro',price:3000,css:'linear-gradient(135deg,#fff0a8,#c8932b 50%,#7c5310)'},astral:{name:'Astral',price:5000,css:'linear-gradient(135deg,#c79bff,#5a3fd0 40%,#1a1440)'}};
export const OPTICS={hierro:{name:'Miras de hierro',price:0,zoom:1.25},punto:{name:'Punto rojo',price:300,zoom:1.35,note:'Mira limpia'},holo:{name:'Holográfica',price:500,zoom:1.5,note:'Zoom 1,5x'},x4:{name:'Telescópica 4x',price:900,zoom:4,scope:1,note:'Zoom 4x'},x8:{name:'Telescópica 8x',price:1500,zoom:8,scope:1,note:'Zoom 8x',only:['precisión']},nucleo:{name:'Óptica Aether',price:0,zoom:2.6,scope:2,note:'Zoom 2,6x · tuya',only:['firma']}};
export const PARTS={
 boca:{silenciador:{name:'Silenciador',price:700,note:'No te delata · −10 % alcance'},compensador:{name:'Compensador',price:500,note:'−25 % retroceso'}},
 bajo:{empunadura:{name:'Empuñadura',price:450,note:'−20 % dispersión'},laser:{name:'Puntero láser',price:600,note:'−35 % dispersión sin apuntar'}},
 carg:{ampliado:{name:'Cargador ampliado',price:800,note:'+40 % balas'},rapido:{name:'Recarga rápida',price:800,note:'−30 % tiempo de recarga'}}};
export const CHARMS={brujula:{name:'Brújula',price:0},placa:{name:'Placas',price:250},calavera:{name:'Calavera',price:400},bala:{name:'Bala .50',price:300},dados:{name:'Dados',price:500},granada:{name:'Minigranada',price:800},rayo:{name:'Rayo',price:600}};
export const GEAR={granadas:{name:'Granadas x2',price:0,note:'Tecla E. Se reponen al reaparecer'},granadas4:{name:'Bandolera',price:1500,note:'Llevas 4 granadas, 2 de humo y 2 cegadoras'},chaleco:{name:'Chaleco táctico',price:2500,note:'+25 de vida máxima'},botas:{name:'Botas ligeras',price:1800,note:'+8 % velocidad'},botiquin:{name:'Suero',price:2000,note:'Te curas solo con el tiempo. En zombis y en clásico, el doble de rápido'},manos:{name:'Manos rápidas',price:2200,note:'Cambias y apuntas un 25 % antes'}};
// pieza especial de cada arma: solo se puede llevar una. Los numeros multiplican la caracteristica
export const ESP={
 aether:{inestable:{name:'Núcleo inestable',note:'Atraviesa a un rival · −10 % cadencia',v:'bobina',perf:1,m:{rof:.9}},voraz:{name:'Núcleo voraz',note:'La sobrecarga se llena el doble de rápido',v:'gatillo',carga:2}},
 vectra:{latido:{name:'Doble latido',note:'Automática y más rápida · −20 % daño',v:'gatillo',auto:1,m:{rof:1.5,dmg:.8}},pesado:{name:'Rayo pesado',note:'+35 % daño · −30 % cadencia',v:'bobina',m:{dmg:1.35,rof:.7}}},
 p19:{selector:{name:'Selector automático',note:'Dispara en ráfaga continua · +40 % cadencia · más retroceso',v:'gatillo',auto:1,m:{rof:1.4,rec:1.3,sp:1.2}},tiro:{name:'Cañón de tiro',note:'+50 % alcance · +12 % daño',v:'canon',m:{rng:1.5,dmg:1.12}}},
 cobra:{b500:{name:'Balas .500',note:'+20 % daño · +30 % alcance · −30 % balas',v:'bala',m:{dmg:1.2,rng:1.3,mag:.7,rec:1.2}},rapida:{name:'Extractor rápido',note:'Recarga casi en la mitad',v:'gatillo',m:{rel:.55}}},
 matador:{expansiva:{name:'Punta expansiva',note:'+15 % daño · una bala menos',v:'bala',m:{dmg:1.15,mag:5/6}},cargador:{name:'Cargador rápido',note:'Recarga un 40 % antes',v:'gatillo',m:{rel:.6}}},
 avispa:{largo:{name:'Cargador de 40',note:'+65 % balas · recarga más lenta',v:'tambor',m:{mag:1.65,rel:1.2}},culatin:{name:'Culatín plegable',note:'−30 % retroceso · apuntas más despacio',v:'nada',m:{rec:.7,ads:1.25}}},
 bengala:{magnesio:{name:'Carga de magnesio',note:'Arde el doble · −10 % daño',v:'bala',fuego:18,m:{dmg:.9}},doble:{name:'Doble cañón',note:'Dos bengalas antes de recargar · recarga más lenta',v:'canon',m:{mag:2,rel:1.35}}},
 gemelas:{alargados:{name:'Cargadores largos',note:'+60 % balas · −3 % movilidad',v:'nada',m:{mag:1.6,mv:.97}},locas:{name:'Gatillos finos',note:'+15 % cadencia · más dispersión',v:'gatillo',m:{rof:1.15,sp:1.2}}},
 vibora:{doble:{name:'Cargador doble',note:'+70 % balas · recarga más lenta',v:'tambor',m:{mag:1.7,rel:1.2,mv:.98}},loca:{name:'Gatillo loco',note:'+15 % cadencia · más retroceso',v:'gatillo',m:{rof:1.15,rec:1.2}}},
 px90:{ochenta:{name:'Cinta de 80',note:'+60 % balas · −4 % movilidad',v:'bala',m:{mag:1.6,mv:.96}},perfora:{name:'Punta perforante',note:'Atraviesa a un rival',v:'canon',perf:1}},
 trueno:{aliento:{name:'Aliento de dragón',note:'Prende fuego · −15 % daño',v:'bala',fuego:14,m:{dmg:.85}},recortada:{name:'Cañón recortado',note:'+4 perdigones · se abre más',v:'gatillo',pel:4,m:{sp:1.3,rng:.75,ads:.8}}},
 ak47:{tambor:{name:'Tambor de 75',note:'+150 % balas · recarga más lenta',v:'tambor',m:{mag:2.5,rel:1.35,mv:.94}},pesada:{name:'Munición pesada',note:'+40 % alcance · +15 % retroceso',v:'bala',m:{rng:1.4,rec:1.15}}},
 halcon:{compet:{name:'Gatillo de competición',note:'+20 % cadencia',v:'gatillo',m:{rof:1.2,rec:1.1}},acero:{name:'Punta de acero',note:'+12 % daño · −8 % cadencia',v:'canon',m:{dmg:1.12,rof:.92}}},
 eclipse:{bateria:{name:'Batería extra',note:'Cargador doble',v:'tambor',m:{mag:2}},sobrecarga:{name:'Condensador rápido',note:'+40 % cadencia · −10 % daño',v:'bobina',m:{rof:1.4,dmg:.9}}},
 m250:{cinta:{name:'Cinta doble',note:'200 balas · −6 % movilidad',v:'bala',m:{mag:2,mv:.94}},agua:{name:'Camisa de agua',note:'−45 % retroceso · −25 % dispersión',v:'canon',m:{rec:.55,sp:.75}}},
 ciclon:{motor:{name:'Motor turbo',note:'Arranca el doble de rápido · +12 % cadencia',v:'bobina',giro:2,m:{rof:1.12}},titanio:{name:'Chasis de titanio',note:'+14 % movilidad',v:'gatillo',m:{mv:1.14}}},
 rpg:{compe:{name:'Carga de competición',note:'Recargas un 35 % antes',v:'gatillo',m:{rel:.65}},aletas:{name:'Tubo largo',note:'−60 % dispersión · apuntas antes',v:'nada',m:{sp:.4,ads:.75}}},
 ballesta:{triple:{name:'Cargador de tres',note:'3 virotes · recarga más lenta',v:'tambor',m:{mag:3,rel:1.6}},tensa:{name:'Cuerda tensa',note:'Virotes un 50 % más rápidos · +15 % daño',v:'gatillo',vel:1.5,m:{dmg:1.15}}},
 dragon:{presion:{name:'Boquilla a presión',note:'+45 % alcance · menos abierto',v:'canon',m:{rng:1.45,sp:.65}},napalm:{name:'Napalm',note:'Arden el doble',v:'tambor',fuego:26}}};
Object.assign(ESP,ESP2);
// precio de una pieza segun lo que vale el arma
const precioSegun=(vale,x)=>Math.round((x.price||0)*clamp(.6+vale/4000,.6,3)/50)*50;
export const precio=(id,x)=>precioSegun(WEAPONS[id].own?5000:WEAPONS[id].price,x);
// lo pagado por un arma retirada: ella, sus piezas (las especiales valian 2500), camuflajes y amuletos
export function devuelve(id,{p=[],s=[],c=[]}={}){
  const vale=RETIRADAS[id],pieza=k=>OPTICS[k]||PARTS.boca[k]||PARTS.bajo[k]||PARTS.carg[k]||{price:2500};
  return p.reduce((n,k)=>n+precioSegun(vale,pieza(k)),vale)+s.reduce((n,k)=>n+((SKINS[k]||CAMOS[k])?.price||0),0)+c.reduce((n,k)=>n+(CHARMS[k]?.price||0),0);
}
for(const id in ESP)for(const k in ESP[id])ESP[id][k].price=2500;
// El perfil viaja con snd también en bots, multijugador y repeticiones.
for(const id of Object.getOwnPropertyNames(WEAPONS)){
  const w=WEAPONS[id];
  if(w.snd)w.snd={...w.snd,id,bolt:!!w.bolt,familia:w.pel?'escopetas':w.cls};
}
for(const [id,{extras}] of Object.entries(DOMINIO)){
  [ESP[id].serie,ESP[id].elite]=extras;
}
// ---------- DISPARO COMO EN VALORANT ----------
// Datos del juego (version 13.11): cadencia, cargador, recarga, dano por distancia [hasta, cabeza, cuerpo, pierna], velocidad (run), tiempo en sacar (eq) y
// error de la primera bala en grados sin apuntar y apuntando (fb). Riot no publica todo lo demas; esto es aproximado:
// e = error que se suma [andando, agachado moviendote, corriendo, en el aire], up/n/sd = grados que sube, balas que tarda en subir y vaiven, gr = lo que se abre la rafaga
const RIF=[1.1,.8,5.5,10],PIS=[.8,.5,2.6,8],SMG=[.6,.4,2.8,7],PES=[2,1.2,6,12],PRE=[1.5,1,7,12],ESC=[0,0,.6,1.5];
export const VAL={
 aether:{como:'Phantom',rof:660,mag:30,rel:2.5,run:.8,eq:1,fb:[.2,.11],e:RIF,up:6.2,n:10,sd:1.7,gr:1,az:1.25,ar:.9,d:[[20,156,39,33],[1e9,140,35,30]]},
 vectra:{como:'Bandit',rof:360,mag:8,rel:1.5,run:.85,eq:.75,fb:[.275,.2],e:PIS,up:4.5,n:4,sd:.8,gr:1,az:1.15,ar:1,d:[[10,152,39,33],[30,128,39,33],[1e9,112,34,28]]},
 p19:{como:'Ghost',rof:445,mag:13,rel:1.5,run:.85,eq:.75,fb:[.3,.2],e:PIS,up:4,n:5,sd:.7,gr:1.2,az:1.15,ar:1,d:[[30,105,30,25.5],[1e9,87.5,25,21]]},
 cobra:{como:'Sheriff',rof:240,mag:6,rel:2.25,run:.8,eq:1,fb:[.25,.17],e:[1,.6,3.5,9],up:6.5,n:3,sd:.9,gr:2,az:1.15,ar:1,d:[[30,159.5,55,46.75],[1e9,145,50,42.5]]},
 matador:{rof:150,mag:6,rel:2.6,run:.8,eq:1,fb:[.3,.2],e:[1,.6,3.5,9],up:7.5,n:2,sd:1,gr:2,az:1.15,ar:1,d:[[30,240,80,68],[1e9,215,72,61]]},
 avispa:{auto:1,rof:1000,mag:24,rel:1.9,run:.85,eq:.75,fb:[.7,.5],e:PIS,up:6.5,n:8,sd:2,gr:1.9,az:1.1,ar:1,d:[[9,70,28,23],[18,56,22,18],[1e9,42,17,14]]},
 gemelas:{como:'Frenzy',auto:1,rof:645,mag:30,rel:1.9,run:.85,eq:1,fb:[.65,.5],e:PIS,up:5.5,n:9,sd:1.8,gr:2,az:1.15,ar:1,d:[[20,78,26,22],[1e9,63,21,18]]},
 vibora:{como:'Stinger',rof:960,mag:20,rel:2.25,run:.85,eq:.75,fb:[.65,.35],e:SMG,up:6,n:9,sd:1.8,gr:1.5,az:1.15,ar:.9,d:[[12,68,30,24],[22,57,23,19],[1e9,48,19,16]]},
 px90:{como:'Spectre',rof:880,mag:40,rel:2.55,run:.85,eq:.75,fb:[.4,.25],e:SMG,up:5,n:10,sd:1.6,gr:1.1,az:1.15,ar:.9,d:[[15,80,30,24],[28,65,23,19],[1e9,55,19,16]]},
 trueno:{como:'Bucky',rof:66,mag:5,rel:2.5,run:.75,eq:1,pel:15,fb:[2.15,1.8],e:ESC,up:4,n:1,sd:.3,gr:0,az:1.15,ar:1,d:[[10,38,19,16],[15,28,14,12],[1e9,18,9,7.7]]},
 ak47:{como:'Vandal',rof:585,mag:25,rel:2.5,run:.8,eq:1,fb:[.25,.157],e:RIF,up:7,n:9,sd:2.1,gr:1.2,az:1.25,ar:.9,d:[[1e9,160,40,34]]},
 halcon:{como:'Guardian',rof:315,mag:12,rel:2.5,run:.8,eq:1,fb:[.1,0],e:RIF,up:5,n:4,sd:.8,gr:1.2,az:1.5,ar:1,d:[[1e9,195,65,48.75]]},
 eclipse:{como:'Outlaw',rof:68,mag:4,rel:3.8,run:.8,eq:1.25,fb:[3.5,0],e:PRE,up:3,n:1,sd:.2,gr:0,az:1.5,ar:1,d:[[24,238,150,112],[1e9,220,135,105]]},
 m250:{como:'Odin',rof:690,mag:100,rel:5,run:.76,eq:1.25,fb:[.8,.79],e:PES,up:6,n:12,sd:1.9,gr:.8,az:1.15,ar:1.05,d:[[30,95,36,30],[1e9,77.5,31,26]]},
 ciclon:{rof:1260,mag:200,rel:5,run:.7,eq:1.25,fb:[1,.9],e:PES,up:5,n:16,sd:2,gr:1,az:1.15,ar:1,d:[[30,52,21,18],[1e9,42,17,14]]}};
Object.assign(VAL,disparo(VAL));
// con el cuchillo en la mano se va a toda velocidad (6,75 m/s)
Object.defineProperty(VAL,'cuchillo',{value:{rof:120,mag:1,rel:1,run:1,eq:.75,fb:[0,0],e:[0,0,0,0],up:0,n:1,sd:0,gr:0,az:1,ar:1,d:[[1e9,175,175,175]]}});
// val: con el disparo de Valorant. Las piezas multiplican igual en los dos casos (k = cuanto cambia cada cosa respecto al arma pelada)
export function stats(id,c={},val){const v=val&&VAL[id],w=v?{...WEAPONS[id],rof:v.rof,mag:v.mag,rel:v.rel,pel:v.pel||WEAPONS[id].pel}:WEAPONS[id],s={...w,id},x=ESP[id]?.[c.esp];if(c.boca==='silenciador'){s.sup=1;s.rng*=.9;}if(c.boca==='compensador')s.rec*=.75;if(c.bajo==='empunadura')s.sp*=.8;if(c.bajo==='laser')s.sp*=.65;if(c.carg==='ampliado')s.mag=Math.ceil(s.mag*1.4);if(c.carg==='rapido')s.rel*=.7;if(x){for(const k in x.m||{})s[k]*=x.m[k];s.mag=Math.round(s.mag);if(x.pel)s.pel+=x.pel;for(const k of['perf','auto','carga','fuego','giro','vel'])if(x[k])s[k]=k==='fuego'?(s.fuego||0)+x[k]:x[k];}s.op=OPTICS[c.optic||w.optic||'hierro'];if(v){s.v=v;if(v.auto)s.auto=1;s.k={d:s.dmg/w.dmg,sp:s.sp/w.sp,rec:s.rec/w.rec,rng:s.rng/w.rng,mv:s.mv/w.mv};if(!s.op.scope)s.op={...s.op,zoom:v.az};}return s;}
// dano de una bala segun la distancia y donde da
// vida de jugadores y bots fuera de zombis (sin contar el chaleco)
export const VIDA=75,vidaBase=val=>val?150:VIDA;
export const danoClasico=(s,dist)=>s.dmg*(dist<s.rng?1:Math.max(.45,1-(dist-s.rng)/s.rng*.6));
export function danoImpacto(s,dist,parte,zombi=false){
  if(s.v)return danoVal(s,dist,parte);
  if(s.llama)return s.dmg;
  const base=danoClasico(s,dist);
  if(parte!=='head')return base*(parte==='leg'?.8:1);
  const factor=s.pel?1.3:s.bolt?2:1.9;
  return base*factor*(zombi?(s.pel?2:1.55):1);
}
// dano de una explosion a d metros del pecho. El cohete propio va aparte: no crece con el arma, para que el salto con cohete siga costando lo mismo
export const danoExplosion=(s,d,propia)=>{const r=s.rad||6.2;if(d>r)return 0;if(s.rocket)return propia?35*Math.pow(Math.max(0,1-d/6.6),1.1):s.dmg*Math.pow(1-d/(r+.4),1.3);return s.dmg*Math.pow(1-d/(r+.4),.7)*(propia?.55:1);};
export const danoVal=(s,dist,part)=>{const d=s.v.d.find(x=>dist<=x[0]*s.k.rng)||s.v.d[s.v.d.length-1];return d[part==='head'?1:part==='leg'?3:2]*s.k.d;};
export const canAttach=(id,k)=>{const w=WEAPONS[id];if(w.sin?.includes(k))return false;if(k==='optic')return !w.rocket;if(w.rocket)return false;if(w.cls==='firma'&&k==='boca')return true;return k==='bajo'?w.cls!=='pistolas'&&id!=='vectra':true;};

// ---------- MATERIALES ----------
const mats={};const M=(k,f)=>mats[k]||(mats[k]=f());
const std=o=>new THREE.MeshStandardMaterial(o);
let brushed;const br=()=>brushed||(brushed=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#ccc';g.fillRect(0,0,w,h);for(let i=0;i<900;i++){g.fillStyle=`rgba(${Math.random()>.5?255:90},${Math.random()>.5?255:90},${120},.05)`;g.fillRect(Math.random()*w,Math.random()*h,30+Math.random()*90,1);}for(let i=0;i<60;i++){g.strokeStyle='rgba(255,255,255,.25)';g.beginPath();const x=Math.random()*w,y=Math.random()*h;g.moveTo(x,y);g.lineTo(x+Math.random()*24-12,y+Math.random()*10-5);g.stroke();}}));
const rep=t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;};
const GAS='#a4a8ae'; // acero que asoma donde el acabado se ha ido con el uso
export function mat(k){return M(k,()=>{switch(k){
  case'dark':return acabar(std({color:'#24272c',roughness:.5,metalness:.62}),'acero',{gasta:GAS,fuerza:.8});
  case'steel':return acabar(std({color:'#3a3d43',roughness:.36,metalness:.95}),'acero',{gasta:'#b4b8be'});
  case'poly':return acabar(std({color:'#1a1b1d',roughness:.62,metalness:0}),'polimero');
  case'goma':return acabar(std({color:'#131314',roughness:.85,metalness:0}),'polimero',{rel:1.4});
  case'alu':return acabar(std({color:'#2a2c30',roughness:.44,metalness:.7}),'ceramica',{gasta:'#b9bcc2',fuerza:.9});
  case'metal':return acabar(std({color:'#8b9098',roughness:.3,metalness:1}),'cepillado');
  case'gold':return acabar(std({color:'#b9843e',roughness:.27,metalness:1}),'cepillado',{gasta:'#f0cf8c',fuerza:.6});
  case'laton':return acabar(std({color:'#c99a4a',roughness:.26,metalness:1}),'cepillado');
  case'cobre':return acabar(std({color:'#b46a42',roughness:.3,metalness:1}),'cepillado');
  case'miel':return new THREE.MeshStandardMaterial({color:'#6b4a26',roughness:.18,metalness:0,transparent:true,opacity:.42,depthWrite:false});
  case'red2':return acabar(std({color:'#9c1a18',roughness:.42}),'ceramica');
  case'verdeg':return acabar(std({color:'#4a5232',roughness:.55,metalness:.15}),'ceramica',{gasta:'#8c8f86',fuerza:.8});
  case'lona':return acabar(std({color:'#6a6a4c',roughness:.95}),'nailon');case'nylon':return acabar(std({color:'#3a3a2c',roughness:.95}),'nailon');
  case'negro':return new THREE.MeshBasicMaterial({color:'#020203'});
  case'wood':return acabar(std({color:'#ffffff',roughness:.42,metalness:0}),'madera');
  case'glow':{return new THREE.MeshBasicMaterial({color:new THREE.Color(.09,.36,1),toneMapped:false});}
  case'red':return new THREE.MeshBasicMaterial({color:new THREE.Color(1,.06,.04),toneMapped:false});
  case'green':return acabar(std({color:'#454d30',roughness:.62,metalness:.2}),'ceramica',{gasta:'#7d7f78',fuerza:.8});
  case'glass':return std({color:'#7fb4d8',roughness:.05,metalness:.2,transparent:true,opacity:.075,depthWrite:false});
  case'lens':return std({color:'#0b1c3a',roughness:.04,metalness:.95,emissive:'#123a86',emissiveIntensity:.35});
  case'bone':return std({color:'#d8ccb0',roughness:.6});case'dice':return std({color:'#b01828',roughness:.25});
  case'white':return std({color:'#fff',roughness:.4});
  default:return std({color:'#888'});}});}
// pintura de fabrica: acero pavonado, o ceramica si el cuerpo lleva color
const AC=new Set(['mandibula','cobra']),PO=o=>acabar(o,'ceramica',{gasta:'#9a9da2',fuerza:.85,color:false});
function skinMat(k){return M('sk_'+k,()=>{if(CAMOS[k])return acabar(camoMat(k),'ceramica',{color:false});if(k==='firma')return acabar(std({color:'#20222a',roughness:.34,metalness:.85}),'ceramica',{gasta:'#c3a36a',fuerza:.7});const c=TH[k]?.b;if(k==='fabrica'||c||TH[k]?.solo){const ac=!c||AC.has(k.slice(2));return acabar(std({color:c||'#2f3237',roughness:ac?.4:.5,metalness:ac?.85:.22}),ac?'acero':'ceramica',{gasta:GAS,fuerza:.95});}return PO(skinPinta(k));});}
function skinPinta(k){return (()=>{const t=(d,o)=>std({map:rep(canvasTex(256,256,d)),roughness:.5,metalness:.35,...o});switch(k){
  case'oliva':return std({color:'#74834a',roughness:.65,metalness:.15,map:rep(br())});
  case'artico':return t((g,w,h)=>{g.fillStyle='#e9eef2';g.fillRect(0,0,w,h);for(let i=0;i<26;i++){g.fillStyle=['#c3ccd4','#aab5bf','#f8fbfd'][i%3];g.beginPath();g.ellipse(Math.random()*w,Math.random()*h,14+Math.random()*34,8+Math.random()*14,Math.random()*3,0,7);g.fill();}},{metalness:.1});
  case'cobalto':return std({color:'#1f6cf0',roughness:.26,metalness:.5,map:rep(br())});
  case'carmesi':return t((g,w,h)=>{g.fillStyle='#c4142a';g.fillRect(0,0,w,h);g.strokeStyle='#14060a';g.lineWidth=2;for(const[cx,cy]of[[70,80],[190,200]]){for(let a=0;a<12;a++){g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(a*.5236)*180,cy+Math.sin(a*.5236)*180);g.stroke();}for(let r=14;r<150;r+=17){g.beginPath();for(let a=0;a<=12;a++){const q=a*.5236;a?g.quadraticCurveTo(cx+Math.cos(q-.26)*r*.86,cy+Math.sin(q-.26)*r*.86,cx+Math.cos(q)*r,cy+Math.sin(q)*r):g.moveTo(cx+r,cy);}g.stroke();}}},{roughness:.32,metalness:.25});
  case'desierto':return t((g,w,h)=>{const c=['#b89a68','#8a7048','#d6bf92','#5a472b'];for(let y=0;y<h;y+=8)for(let x=0;x<w;x+=8){const n=Math.sin(x*.05+Math.sin(y*.04)*2)+Math.cos(y*.06+x*.02)+Math.random()*.9;g.fillStyle=c[clamp((n+1.6)*1.1|0,0,3)];g.fillRect(x,y,8,8);}},{metalness:.15});
  case'tigre':return t((g,w,h)=>{g.fillStyle='#f0801c';g.fillRect(0,0,w,h);g.fillStyle='#140e0b';for(let i=0;i<20;i++){const x=i*26-90;g.beginPath();g.moveTo(x,0);g.quadraticCurveTo(x+50+Math.random()*30,h/2,x+40,h);g.lineTo(x+52,h);g.quadraticCurveTo(x+74,h/2,x+6,0);g.fill();}},{roughness:.35});
  case'oro':return std({color:'#ffc545',roughness:.2,metalness:.88,emissive:'#6a3c00',emissiveIntensity:.35,map:rep(br())});
  case'astral':{const d=(g,w,h,e)=>{g.fillStyle=e?'#07041a':'#1a1440';g.fillRect(0,0,w,h);g.strokeStyle=e?'#8f7bff':'#6b5bff';g.shadowColor='#7f6bff';g.shadowBlur=e?10:4;for(let i=0;i<9;i++){g.lineWidth=1+Math.random()*2;g.beginPath();let x=Math.random()*w,y=Math.random()*h;g.moveTo(x,y);for(let k=0;k<7;k++){x+=Math.random()*50-20;y+=Math.random()*44-22;g.lineTo(x,y);}g.stroke();}};return std({map:rep(canvasTex(256,256,(g,w,h)=>d(g,w,h,0))),emissiveMap:rep(canvasTex(256,256,(g,w,h)=>d(g,w,h,1))),emissive:'#ffffff',emissiveIntensity:1.6,roughness:.3,metalness:.7});}
  default:return std({color:'#34383f',roughness:.42,metalness:.75,map:rep(br())});}})();}

// cada skin pinta el arma entera: cuerpo, piezas oscuras (tono 2), adornos y brillo
const TH={oliva:{d:['#3f4827',.7,.2],o:'#98a65e',a:['#20251a',.5,.5],g:'#b8ff5e'},artico:{d:['#8fa3b4',.5,.2,1],o:'#dfeaf2',a:['#3d5a72',.35,.6],g:'#8fe8ff'},cobalto:{d:['#0a2a78',.3,.55],a:['#d5deea',.22,.95],g:'#7fd4ff'},carmesi:{d:['#6a6a6a',.35,.4,1],o:'#e9d3d3',a:['#17090c',.3,.7],g:'#ff3b33'},desierto:{d:['#9a9a9a',.6,.1,1],o:'#dcc596',a:['#3a2d1b',.55,.3],g:'#ffc868'},tigre:{d:['#8c8c8c',.4,.25,1],o:'#f58a22',a:['#17100c',.35,.5],g:'#ff8a1f'},oro:{d:['#5a3b10',.3,.8],a:['#fff0b8',.12,1],g:'#fff2b4'},astral:{d:['#a8a8c8',.3,.5,1],a:['#8f6bff',.22,.9],g:'#c79bff'}};
// w: la skin tambien pinta la madera (armas que son casi todo culata y guardamanos)
for(const k in CAMOS)TH[k]={an:1,a:CAMOS[k].m,g:CAMOS[k].g,w:CAMOS[k].w};
// brillo propio de fabrica de algunas armas
for(const[k,g]of[['eclipse','#b06aff'],['ballesta','#5affb0'],['dragon','#ff7a2a']])TH['f_'+k]={g,solo:1};
for(const k in TINTE)TH['f_'+k]={g:'#2f7bff',...TINTE[k],solo:1};
export const skinGlow=k=>TH[k]?.g;
function part(skin,m){if(m==='base')return skinMat(skin);const t=TH[skin];if(m==='wood'&&t?.w)return skinMat(skin);if(t?.solo&&m==='gold'&&t.o)return M('o_'+skin,()=>PO(std({color:t.o,roughness:.45,metalness:.45})));if(m==='alu'&&t&&!t.solo)return skinMat(skin);if(m==='poly'&&t&&!t.solo)m='dark';if((m==='verdeg'||m==='lona')&&t&&!t.solo)return skinMat(skin);if(!t||(t.solo&&m!=='glow')||!['dark','gold','metal','wood','green','glow','lens'].includes(m))return mat(m);
  if(m==='glow')return M('g_'+skin,()=>new THREE.MeshBasicMaterial({color:t.g,toneMapped:false}));if(m==='lens')return M('l_'+skin,()=>std({color:'#0b0f1a',roughness:.05,metalness:.9,emissive:t.g,emissiveIntensity:.35}));
  if(m==='dark')return M('d_'+skin,()=>{if(t.an)return acabar(camoMat(skin,.4),'ceramica',{color:false});const[c,ro,me,pat]=t.d;if(pat){const q=skinMat(skin).clone();q.color.set(c);if(q.emissiveMap)q.emissiveIntensity=.9;return PO(q);}return PO(std({color:c,roughness:ro,metalness:me}));});
  if(m==='gold'&&t.o)return M('o_'+skin,()=>PO(std({color:t.o,roughness:.4,metalness:.3})));
  return M('a_'+skin,()=>PO(std({color:t.a[0],roughness:t.a[1],metalness:t.a[2]})));}

// ---------- CONSTRUCTOR ---------- perfil lateral: f = hacia delante, y = arriba, x = derecha
// basto: version ligera para las armas que llevan los demas (sin redondeos ni biseles finos)
export class Gun{
  constructor(basto=false){this.p={};this.a={};this.basto=basto;}
  add(g,m,grp='body',o={}){if(g.index)g=g.toNonIndexed();for(const k in g.attributes)if(k!=='position')g.deleteAttribute(k);g=arista(g,o.ex?1:2,o.w||0);if(!this.basto&&o.t!==0)g=parte(g,.045);g=pule(g,o.cos??.6);
    // textura proyectada por la cara que mas mira; la veta siempre va a lo largo del arma
    const P=g.attributes.position,U=new Float32Array(P.count*2),s=3.2,a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();for(let i=0;i<P.count;i+=3){a.fromBufferAttribute(P,i);b.fromBufferAttribute(P,i+1).sub(a);c.fromBufferAttribute(P,i+2).sub(a);b.cross(c);const x=Math.abs(b.x),y=Math.abs(b.y),z=Math.abs(b.z);for(let k=i;k<i+3;k++){U[k*2]=(z>2.2*Math.max(x,y)?P.getX(k)+.37:P.getZ(k))*s;U[k*2+1]=(y>x&&y>=z?P.getX(k)+.61:P.getY(k))*s;}}
    if(o.v&&m==='wood')for(let i=0;i<U.length;i+=2){const t=U[i];U[i]=U[i+1];U[i+1]=t;}
    g.setAttribute('uv',new THREE.BufferAttribute(U,2));const k=grp+'|'+m;(this.p[k]||(this.p[k]=[])).push(g);return this;}
  // perfil lateral extruido. r: radio de las esquinas, s: perfil curvo (puntos por tramo), h: huecos, b: bisel
  ex(pts,t,m='base',o={}){const F=!this.basto,rd=(p,k)=>o.s?curva(p,F?o.s:2):F&&o.r!==0?redondea(p,(o.r??.0045)*k):p,pinta=(q,L)=>L.forEach((p,i)=>i?q.lineTo(p[0],p[1]):q.moveTo(p[0],p[1])),s=new THREE.Shape();pinta(s,rd(pts,1));for(const h of o.h||[]){const q=new THREE.Path();pinta(q,rd(h,.7));s.holes.push(q);}
    const b=o.b??Math.min(.005,t*.22),g=new THREE.ExtrudeGeometry(s,{depth:t-2*b,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:F&&b>.0012?2:1,curveSegments:8});g.translate(0,0,-(t-2*b)/2);g.rotateY(Math.PI/2);g.translate(o.x||0,0,0);return this.add(g,m,o.g,{ex:1});}
  box(f0,f1,y0,y1,w,m='base',o={}){return this.ex([[f0,y0],[f1,y0],[f1,y1],[f0,y1]],w,m,{r:.0025,...o});}
  // perfil de revolucion a lo largo del cañon: puntos [f, radio]
  torno(L,y,m='steel',o={}){const S=this.basto?Math.min(o.s||12,12):o.s>10||!o.s?30:o.s,g=new THREE.LatheGeometry(L.map(([f,r])=>new THREE.Vector2(Math.max(r,1e-5),-f)).reverse(),S);g.rotateX(Math.PI/2);if(S===8)g.rotateZ(Math.PI/8);if(o.side)g.rotateY(-Math.PI/2);g.translate(o.x||0,y,0);if(o.side)g.translate(0,0,-(o.f||0));return this.add(g,m,o.g,{w:o.w??.0011,cos:S<=10?.8:.72});}
  tube(f0,f1,y,r,m='dark',o={}){if(o.op){const g=new THREE.CylinderGeometry(r,o.r2??r,f1-f0,o.s||20,1,true);g.rotateX(Math.PI/2);g.translate(o.x||0,y,-(f0+f1)/2);return this.add(g,m,o.g);}const R=o.r2??r,c=Math.min(.0014,(f1-f0)*.25,r*.2,R*.2);return this.torno([[f0,0],[f0,r-c],[f0+c,r],[f1-c,R],[f1,R-c],[f1,0]],y,m,o);}
  // cañon con anima: el agujero se ve de verdad
  canon(f0,f1,y,r,ri=.0042,m='steel',o={}){const c=Math.min(.0014,r*.2);this.torno([[f0,0],[f0,r-c],[f0+c,r],[f1-c,r],[f1,r-c],[f1,ri+.0006],[f1-.0008,ri],[f1-.03,ri]],y,m,o);return this.torno([[f1-.031,0],[f1-.028,ri*1.05],[f1-.0275,0]],y,'negro',{x:o.x,g:o.g});}
  ring(f,y,r,t,m='metal',o={}){const g=new THREE.TorusGeometry(r,t,this.basto?5:9,o.s&&o.s<12?o.s:this.basto?14:30);if(o.side)g.rotateY(Math.PI/2);g.translate(o.x||0,y,-f);return this.add(g,m,o.g,{t:0});}
  disc(f,y,r,w,m,o={}){const g=new THREE.CylinderGeometry(o.r2??r,r,w,this.basto?Math.min(o.s||12,12):o.s||28);g.rotateZ(-Math.PI/2);g.translate(o.x||0,y,-f);return this.add(g,m,o.g,{t:0,cos:o.s&&o.s<=8?.8:.72});}
  // pieza organica: secciones a lo largo de f [f, y centro, medio alto, medio ancho, forma (2 redonda, 6 casi cuadrada)]
  barra(L,m='poly',o={}){return this.piel(L.map(([f,y,h,w,e=3])=>a=>{const c=Math.cos(a),s=Math.sin(a);return[(o.x||0)+Math.sign(c)*Math.pow(Math.abs(c),2/e)*w,y+Math.sign(s)*Math.pow(Math.abs(s),2/e)*h,-f];}),m,o);}
  // lo mismo pero de arriba abajo (empuñaduras): [y, f centro, medio fondo, medio ancho, forma]
  poste(L,m='poly',o={}){return this.piel(L.map(([y,f,d,w,e=2.6,q=0])=>a=>{const c=Math.cos(a),s=Math.sin(a),u=Math.sign(s)*Math.pow(Math.abs(s),2/e)*d;return[(o.x||0)+Math.sign(c)*Math.pow(Math.abs(c),2/e)*w,y+u*q,-(f+u)];}),m,{...o,v:1});}
  piel(L,m,o){const S=this.basto?10:o.n||26,P=[],T=[],pt=(i,j)=>T[i][j%S];for(const f of L)T.push(Array.from({length:S},(_,j)=>f((j+.5)/S*Math.PI*2)));const tri=(a,b,c)=>P.push(...a,...b,...c);for(let i=0;i<T.length-1;i++)for(let j=0;j<S;j++){tri(pt(i,j),pt(i+1,j),pt(i,j+1));tri(pt(i,j+1),pt(i+1,j),pt(i+1,j+1));}
    for(const[i,q]of[[0,0],[T.length-1,1]]){const c=[0,1,2].map(k=>T[i].reduce((s,p)=>s+p[k],0)/S);for(let j=0;j<S;j++)q?tri(c,pt(i,j+1),pt(i,j)):tri(c,pt(i,j),pt(i,j+1));}
    let v=0;for(let i=0;i<P.length;i+=9)v+=P[i]*(P[i+4]*P[i+8]-P[i+5]*P[i+7])+P[i+1]*(P[i+5]*P[i+6]-P[i+3]*P[i+8])+P[i+2]*(P[i+3]*P[i+7]-P[i+4]*P[i+6]);if(v<0)for(let i=0;i<P.length;i+=9)for(let k=0;k<3;k++){const t=P[i+3+k];P[i+3+k]=P[i+6+k];P[i+6+k]=t;}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));return this.add(g,m,o.g,{cos:o.cos??.55,v:o.v});}
  // carril Picatinny: base estrecha y dientes con los cantos caidos
  rail(f0,f1,y,w=.021,m='alu'){const W=w/2,x=(L,a,b)=>{const s=new THREE.Shape();L.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));const g=new THREE.ExtrudeGeometry(s,{depth:b-a,bevelEnabled:false});g.translate(0,0,-b);return this.add(g,m,'body',{t:this.basto?0:1,w:.002});};x([[-W*.72,y-.005],[W*.72,y-.005],[W*.72,y+.0032],[-W*.72,y+.0032]],f0,f1);if(this.basto)return x([[-W,y+.003],[W,y+.003],[W*.78,y+.0082],[-W*.78,y+.0082]],f0,f1);
    for(let f=f0+.001;f<f1-.004;f+=.01)x([[-W*.72,y+.0024],[W*.72,y+.0024],[W,y+.0046],[W,y+.0058],[W*.76,y+.0084],[-W*.76,y+.0084],[-W,y+.0058],[-W,y+.0046]],f,f+.0052);return this;}
  disc2(f,y,r,x=0){const g=new THREE.CircleGeometry(r,20);g.rotateY(Math.PI);g.translate(x,y,-f-.0004);return this.add(g,'negro','body',{t:0});}
  // tornillos allen: cabeza con su hueco
  screws(L,x,m='steel'){for(const[f,y,r=.0036]of L)for(const s of[-1,1]){this.disc(f,y,r,.0024,m,{x:s*x,s:this.basto?6:18});if(!this.basto)this.disc(f,y,r*.5,.0004,'negro',{x:s*(x+.0012),s:6});}return this;}
  // pasador: circulo a ras
  pins(L,x,m='steel'){return this.screws(L.map(([f,y,r=.0026])=>[f,y,r]),x,m);}
  // guardamonte de una pieza y gatillo curvo
  guard(f0,f1,y,h=.045,m='poly'){const q=.0038,e=h*.3;this.ex([[f0,y],[f0,y-h],[f1-e*.4,y-h],[f1,y-h+e],[f1,y]],.0125,m,{b:.0012,r:h*.36,h:[[[f0+q,y-.001],[f0+q,y-h+q],[f1-e*.4-q*.4,y-h+q],[f1-q,y-h+e+q*.4],[f1-q,y-.001]]]});
    const c=f0+(f1-f0)*.42;return this.ex([[c-.004,y+.004],[c+.006,y+.004],[c+.0035,y-h*.3],[c+.0045,y-h*.52],[c+.0095,y-h*.72],[c+.006,y-h*.75],[c-.0005,y-h*.6],[c-.0035,y-h*.34]],.0075,'steel',{b:.0022,s:3});}
  // letras o numeros grabados en un costado (solo de cerca)
  marca(txt,f,y,h,x,lado=1){if(this.basto)return this;(this.txt||(this.txt=[])).push([txt,f,y,h,x,lado]);return this;}
}
const B={}; // constructores por arma
// empuñadura con forma de mano: panza delante, cola arriba y base plana
const grip=(g,f=0,y=0,m='poly',s=1)=>{const L=[[.008,-.004,.026,.0135,3],[-.004,-.0065,.0245,.0145,2.8],[-.02,-.0115,.0222,.0158,2.6],[-.038,-.0165,.0222,.0166,2.5],[-.056,-.0215,.0235,.0169,2.5],[-.074,-.0265,.0238,.0166,2.6],[-.09,-.031,.0245,.0162,2.8],[-.1,-.0335,.0262,.0166,3.2],[-.105,-.035,.0255,.0158,3.4]];g.poste(L.map(([a,b,d,w,e])=>[y+a*s,f+b*s,d*s,w*Math.min(s,1.08),e,-.22]),m);
  if(!g.basto&&m!=='wood')for(const x of[-1,1])for(let i=0;i<9;i++)g.box(f-.029*s-i*.0019*s,f-.004*s-i*.0019*s,y-.027*s-i*.0062*s,y-.0243*s-i*.0062*s,.0016,m,{x:x*.0163*Math.min(s,1.08),b:.0005,r:0});};
B.p19=g=>{g.ex([[-.075,.052],[.115,.052],[.118,.058],[.118,.086],[-.07,.09],[-.082,.075]],.027,'base',{g:'slide'});for(let i=0;i<6;i++)g.box(-.066+i*.008,-.062+i*.008,.057,.084,.0285,'dark',{g:'slide',b:.0008});g.tube(.1,.124,.071,.0075,'metal');g.box(-.066,.112,.026,.052,.026,'dark');g.box(.05,.11,.018,.03,.02,'dark');g.guard(-.004,.056,.03,.04);grip(g,-.03,.034);g.box(.1,.106,.088,.095,.004,'white',{g:'slide',b:0});for(const x of[-.006,.006])g.box(-.07,-.062,.088,.097,.005,'dark',{g:'slide',b:0,x});g.box(-.088,-.042,-.078,-.07,.03,'dark',{g:'mag'});g.box(-.078,-.044,-.07,-.01,.018,'metal',{g:'mag'});return{muzzle:[.124,.071],rail:[-.02,.09],sight:.096,under:[.08,.02],fore:[-.03,-.03],grip:[-.045,-.012],mag:[-.06,-.03],charm:[-.075,.0],eject:[.02,.08]};};
B.cobra=g=>{g.ex([[-.09,.05],[.19,.05],[.19,.082],[.17,.1],[-.06,.1],[-.09,.088]],.034,'base',{g:'slide'});g.ex([[0,.1],[.165,.1],[.15,.112],[.01,.112]],.018,'base');for(let i=0;i<7;i++)g.box(-.08+i*.008,-.076+i*.008,.057,.092,.0355,'dark',{g:'slide',b:.0008});g.tube(.18,.196,.078,.012,'dark');g.box(-.075,.14,.022,.05,.03,'dark');g.guard(-.002,.06,.026,.044);grip(g,-.032,.03,'wood',1.15);g.screws([[-.045,-.02],[-.06,-.065]],.0175);g.box(.165,.172,.112,.12,.004,'red',{b:0});for(const x of[-.007,.007])g.box(-.074,-.064,.1,.119,.005,'dark',{b:0,x,g:'slide'});g.box(-.096,-.042,-.098,-.088,.034,'metal',{g:'mag'});g.box(-.085,-.05,-.088,-.02,.02,'metal',{g:'mag'});return{muzzle:[.196,.078],rail:[.05,.112],sight:.119,under:[.1,.022],fore:[-.03,-.035],grip:[-.05,-.02],mag:[-.06,-.04],charm:[-.09,-.01],eject:[.03,.09]};};
B.vibora=g=>{g.ex([[-.13,.03],[-.05,.012],[.13,.012],[.2,.024],[.2,.092],[.12,.1],[-.1,.1],[-.13,.08]],.046,'base');g.ex([[.2,.028],[.31,.034],[.31,.082],[.2,.092]],.042,'dark',{h:[[[.215,.05],[.24,.05],[.24,.064],[.215,.064]],[[.25,.05],[.275,.05],[.275,.064],[.25,.064]]]});g.tube(.3,.36,.06,.011,'metal');g.rail(-.09,.18,.103);g.guard(.004,.066,.014,.04);grip(g,-.02,.016);g.ex([[.075,.014],[.118,.014],[.13,-.075],[.088,-.08]],.034,'dark');g.ex([[.082,.01],[.112,.01],[.132,-.13],[.128,-.17],[.092,-.165]],.024,'metal',{g:'mag'});g.ex([[-.13,.078],[-.13,.062],[-.27,.05],[-.29,.075],[-.29,-.03],[-.275,-.035],[-.262,.02],[-.13,.036],[-.13,.03],[-.3,-.01],[-.31,-.055],[-.29,-.06],[-.31,.09],[-.29,.095]].slice(0,8),.02,'dark');g.box(-.31,-.285,-.05,.09,.032,'dark');for(const x of[-.012,.012])g.box(-.07,-.062,.108,.128,.005,'dark',{b:0,x});g.box(.165,.171,.108,.126,.004,'dark',{b:0});g.screws([[-.08,.05],[.03,.05],[.15,.05]],.024);g.box(-.02,.04,.066,.084,.048,'metal');return{muzzle:[.36,.06],rail:[.02,.111],sight:.127,under:[.25,.03],fore:[.25,.03],grip:[-.036,-.03],mag:[.1,-.05],charm:[-.12,.03],eject:[.01,.075]};};
B.px90=g=>{g.ex([[-.27,.0],[-.2,-.05],[-.1,-.055],[-.055,-.1],[-.01,-.1],[.0,-.05],[.05,-.05],[.075,-.085],[.12,-.075],[.135,.0],[.2,.02],[.2,.066],[-.27,.066]],.05,'base',{b:.01,h:[[[-.1,-.03],[-.05,-.03],[-.045,.012],[-.1,.012]],[[.02,-.03],[.07,-.03],[.085,.01],[.02,.01]]]});g.ex([[-.24,.068],[.17,.068],[.17,.088],[-.24,.088]],.044,'lens',{g:'mag'});g.box(-.26,-.2,.066,.092,.046,'dark',{g:'mag'});g.box(-.05,.13,.088,.106,.03,'dark');g.rail(-.05,.13,.109);g.tube(.19,.27,.045,.013,'metal');g.tube(.24,.29,.045,.017,'dark');g.box(-.285,-.268,-.005,.07,.052,'dark');g.box(.0,.006,.114,.128,.004,'dark',{b:0});for(const x of[-.012,.012])g.box(-.04,-.03,.114,.129,.005,'dark',{b:0,x});g.screws([[-.18,.03],[.15,.045]],.026);return{muzzle:[.29,.045],rail:[.03,.117],sight:.128,under:[.17,.02],fore:[.09,-.05],grip:[-.035,-.05],mag:[-.1,.08],charm:[-.25,-.01],eject:[-.12,-.05]};};
B.trueno=g=>{g.ex([[-.1,.012],[.14,.012],[.16,.03],[.16,.085],[-.07,.09],[-.1,.07]],.042,'base');g.tube(.15,.66,.07,.0135,'metal');g.tube(.15,.6,.038,.0145,'dark');g.box(.58,.61,.03,.085,.02,'dark');for(let i=0;i<9;i++)g.box(.26+i*.017,.27+i*.017,.018,.06,.05,'wood',{g:'slide',b:.003});g.box(.255,.42,.02,.058,.044,'wood',{g:'slide',b:.01});g.guard(.0,.066,.014,.042);g.ex([[-.1,.075],[-.1,.018],[-.13,-.01],[-.18,-.075],[-.22,-.07],[-.19,.0],[-.42,-.055],[-.42,.07]],.034,'wood',{b:.009});g.box(-.436,-.418,-.058,.073,.036,'dark');g.box(.02,.08,.05,.078,.044,'metal');g.disc(.65,.088,.004,.006,'gold');g.box(-.05,.12,.088,.094,.012,'dark');g.screws([[-.06,.035],[.11,.035]],.022);return{muzzle:[.665,.07],rail:[.03,.094],sight:.098,under:[.5,.03],fore:[.34,.03],grip:[-.155,-.03],mag:[.06,.0],charm:[-.1,.015],eject:[.05,.07]};};
B.ak47=g=>{g.ex([[-.12,.018],[.12,.018],[.14,.03],[.14,.066],[-.12,.066]],.034,'base');g.ex([[-.12,.066],[.09,.066],[.09,.082],[-.1,.09],[-.125,.075]],.03,'base',{b:.007});for(let i=0;i<5;i++)g.box(-.08+i*.033,-.074+i*.033,.07,.092,.0315,'dark',{b:.001});g.ex([[.14,.022],[.3,.028],[.3,.058],[.14,.058]],.04,'wood',{b:.009});g.ex([[.14,.064],[.29,.068],[.29,.09],[.14,.09]],.034,'wood',{b:.009});g.tube(.28,.5,.052,.0085,'metal');g.tube(.29,.42,.08,.0085,'metal');g.ex([[.4,.045],[.424,.045],[.424,.088],[.41,.092],[.4,.088]],.018,'dark');g.ex([[.45,.045],[.476,.045],[.468,.11],[.456,.11]],.012,'dark',{h:[[[.459,.07],[.466,.07],[.464,.1],[.461,.1]]]});g.tube(.5,.55,.052,.0115,'dark');g.box(.09,.135,.082,.1,.022,'dark');for(const x of[-.0065,.0065])g.box(.092,.098,.1,.111,.006,'dark',{b:0,x});g.guard(-.002,.062,.018,.042);grip(g,-.03,.02,'wood');g.ex([[-.12,.06],[-.12,.02],[-.17,.002],[-.36,-.06],[-.385,-.055],[-.375,.055],[-.2,.066]],.032,'wood',{b:.009});g.box(-.388,-.374,-.058,.058,.034,'metal');g.ex([[.066,.016],[.118,.016],[.126,-.05],[.15,-.115],[.182,-.165],[.136,-.19],[.1,-.13],[.078,-.06]],.026,'base',{g:'mag',b:.005});for(let i=0;i<3;i++)g.ex([[.09+i*.006,-.04-i*.035],[.122+i*.009,-.035-i*.035],[.124+i*.009,-.041-i*.035],[.092+i*.006,-.046-i*.035]],.0285,'dark',{g:'mag',b:.001});g.box(-.03,.05,.05,.062,.038,'metal');g.screws([[-.09,.036],[.02,.03],[.1,.036]],.018);return{muzzle:[.55,.052],rail:[-.02,.092],sight:.1095,under:[.24,.025],fore:[.22,.03],grip:[-.045,-.024],mag:[.1,-.05],charm:[-.12,.02],eject:[.02,.06],sightF:.1};};
B.m250=g=>{g.ex([[-.16,.02],[.18,.012],[.2,.03],[.2,.1],[-.14,.105],[-.16,.09]],.056,'base');g.ex([[-.1,.105],[.16,.1],[.15,.122],[-.08,.124]],.05,'base');g.rail(-.07,.14,.127);g.tube(.2,.56,.066,.012,'metal');g.ex([[.2,.034],[.38,.04],[.38,.094],[.2,.1]],.05,'dark',{b:.009});for(let i=0;i<5;i++)for(const s of[-1,1])g.box(.22+i*.03,.238+i*.03,.06,.075,.003,'metal',{x:s*.0255,b:0});g.tube(.55,.61,.066,.017,'dark');g.box(.24,.4,.1,.112,.014,'dark');g.guard(.0,.066,.016,.044);grip(g,-.03,.02);g.box(.05,.2,-.13,.0,.1,'green',{g:'mag',b:.008,x:-.01});g.box(.05,.2,-.012,.004,.104,'dark',{g:'mag',x:-.01});for(let i=0;i<6;i++)g.tube(.09,.135,.03+i*.009,.0055,'gold',{x:-.034-Math.sin(i*.6)*.012,s:8,g:'mag'});g.ex([[-.16,.09],[-.16,.03],[-.22,.03],[-.38,-.05],[-.4,-.045],[-.4,.09]],.04,'dark',{b:.009});g.box(-.416,-.398,-.05,.094,.044,'dark');for(const s of[-1,1])g.ex([[.4,.04],[.412,.046],[.5,-.01],[.49,-.02]],.012,'metal',{x:s*.022});for(const x of[-.012,.012])g.box(-.06,-.05,.13,.156,.005,'dark',{b:0,x});g.box(.38,.386,.112,.154,.005,'dark',{b:0});g.screws([[-.12,.06],[.0,.05],[.16,.06]],.0285);return{muzzle:[.61,.066],rail:[.03,.135],sight:.155,under:[.32,.036],fore:[.3,.036],grip:[-.045,-.024],mag:[.12,-.06],charm:[-.16,.03],eject:[.05,.05]};};
// Perfil compartido por la carga y el proyectil en vuelo.
function cabezaRpg(g,f,y,grupo){
  const tramo=(a,b,r,r2,m)=>g.tube(f+a,f+b,y,r,m,{r2,g:grupo,s:24});
  tramo(0,.068,.018,.018,'dark');
  tramo(.022,.048,.019,.019,'metal');
  tramo(.055,.078,.021,.027,'base');
  tramo(.078,.132,.027,.049,'green');
  tramo(.132,.176,.049,.049,'green');
  tramo(.136,.146,.0496,.0496,'gold');
  tramo(.176,.184,.05,.05,'dark');
  tramo(.184,.223,.049,.045,'green');
  tramo(.223,.282,.045,.03,'green');
  tramo(.282,.331,.03,.012,'green');
  tramo(.331,.34,.013,.013,'gold');
  tramo(.34,.354,.011,.008,'metal');
}
B.rpg=g=>{
  const tubo=(a,b,r,m,r2=r)=>g.tube(a,b,.09,r,m,{r2,s:24});
  // Campana trasera, protector de madera y abrazaderas
  tubo(-.63,-.565,.063,'dark',.049);
  tubo(-.565,-.46,.049,'base',.027);
  tubo(-.638,-.62,.066,'metal');
  tubo(-.639,-.638,.059,'dark');
  tubo(-.465,.405,.026,'base');
  tubo(-.425,-.128,.034,'wood');
  for(const f of[-.434,-.344,-.231,-.139]){
    tubo(f,f+.018,.036,'dark');
    tubo(f+.003,f+.006,.0365,'metal');
  }
  for(const x of[-.033,.033])g.box(-.42,-.14,.087,.093,.004,'dark',{x,b:.001});
  tubo(-.12,.08,.031,'green');
  tubo(.08,.095,.032,'dark');
  tubo(.108,.32,.027,'green');
  for(const f of[.102,.314,.364,.396])tubo(f,f+.009,.029,'dark');
  tubo(.405,.44,.032,'dark');
  tubo(.429,.441,.033,'metal');
  tubo(.441,.442,.025,'dark');
  cabezaRpg(g,.44,.09,'mag');

  g.ex([[-.1,.084],[.074,.084],[.062,.044],[-.016,.044],[-.065,.024],[-.1,.048]],.044,'dark');
  g.screws([[-.077,.059,.006],[-.032,.064],[.046,.058]],.0225);
  g.guard(-.002,.06,.05,.044);
  grip(g,-.03,.06);
  g.box(-.226,-.151,.048,.067,.039,'dark');
  g.ex([[-.207,.052],[-.165,.052],[-.186,-.05],[-.225,-.05]],.035,'wood',{b:.007});
  g.box(-.23,-.182,-.056,-.043,.038,'dark',{b:.003});
  g.screws([[-.189,.028],[-.2,-.024]],.0175);

  // Alza abierta y punto protegido, con el centro libre al apuntar.
  for(const f of[.014,.338]){
    g.box(f-.02,f+.02,.11,.128,.033,'dark');
    g.disc(f,.127,.008,.038,'metal');
    for(const x of[-.012,.012])g.box(f-.006,f+.006,.126,.177,.005,'dark',{x,b:.001});
  }
  g.box(.005,.023,.127,.153,.022,'base');
  g.box(.334,.342,.126,.166,.004,'dark',{b:.0005});
  g.box(.334,.342,.164,.168,.004,'bone',{b:.0005});
  return{muzzle:[.44,.09],rail:[0,.12],sight:.168,under:[.2,.06],fore:[-.19,.0],grip:[-.045,.016],mag:[.6,.09],charm:[-.3,.06],eject:[0,0]};};
// nucleo de brujula de las armas insignia, en los dos costados
function core(g,f,y,r,w){g.disc(f,y,r*1.02,w,'dark');for(const s of[-1,1]){const x=s*(w/2);g.disc(f,y,r*.7,.004,'lens',{x:x+s*.001});g.ring(f,y,r*.95,r*.13,'gold',{side:1,x:x+s*.002,s:28});g.ring(f,y,r*.7,r*.06,'metal',{side:1,x:x+s*.004,s:28});g.disc(f,y,r*.2,.005,'glow',{x:x+s*.004,s:12});
  for(let i=0;i<8;i++){const a=i*Math.PI/4,c=Math.cos(a),d=Math.sin(a),l=(i%2?.38:.66)*r,q=r*(i%2?.05:.085);g.ex([[f+c*l,y+d*l],[f-d*q+c*r*.14,y+c*q+d*r*.14],[f+d*q+c*r*.14,y-c*q+d*r*.14]],.003,'glow',{x:x+s*.004,b:0});
    const R0=r*.95,R1=r*1.24,t=r*.085;g.ex([[f+c*R0-d*t,y+d*R0+c*t],[f+c*R1-d*t*.6,y+d*R1+c*t*.6],[f+c*R1+d*t*.6,y+d*R1-c*t*.6],[f+c*R0+d*t,y+d*R0-c*t]],.008,'gold',{x:x-s*.002,b:.001});}}}
// Placas estriadas a ambos lados de la caja y testigos en la cara trasera.
function placasFirma(g,pistola){
  if(g.basto)return;
  const f=pistola?-.098:-.104,y=pistola?.058:.067;
  for(const lado of [-1,1]){
    const x=lado*(pistola?.022:.023);
    const inicio=pistola?-.083:f;
    const fin=pistola?-.041:-.025;
    g.box(inicio,fin,y-.008,y+.008,.003,'dark',{x,b:.0006});
    const n=pistola?5:9;
    for(let i=0;i<n;i++){
      const u=inicio+.004+i*(fin-inicio-.009)/(n-1);
      g.ex([[u,y-.006],[u+.003,y-.006],[u+.006,y+.006],[u+.003,y+.006]],
        .002,i===n-1?'gold':'steel',{x:x+lado*.0018,b:.00035,r:.0006});
    }
  }
  if(pistola){
    g.box(-.103,-.097,.09,.104,.033,'steel',{b:.0008});
    for(const x of [-.01,0,.01])
      g.box(-.104,-.102,.094,.1,.005,x?'gold':'glow',{x,b:.0003,r:.0006});
  }
}
B.aether=g=>{
  placasFirma(g,false);
  g.ex([[-.15,.062],[-.12,.03],[-.04,.022],[.075,.022],[.1,.006],[.19,.012],[.21,.035],[.21,.108],[.16,.12],[-.1,.12],[-.15,.104]],.046,'base',{b:.007});
  g.ex([[.2,.028],[.43,.04],[.5,.052],[.5,.088],[.36,.104],[.2,.116]],.044,'base',{b:.008});g.ex([[.2,.118],[.34,.108],[.5,.092],[.5,.098],[.34,.122],[.2,.13]],.03,'dark');
  g.ex([[.16,.12],[.19,.13],[.265,.118],[.225,.072],[.205,.072],[.215,.1],[.17,.108]],.052,'gold',{b:.003});g.ex([[.33,.112],[.36,.108],[.325,.06],[.36,.034],[.33,.032],[.29,.06]],.05,'gold',{b:.003});g.ex([[.12,.012],[.2,.012],[.31,.03],[.31,.04],[.2,.03],[.13,.028]],.05,'gold',{b:.003});g.ex([[.44,.044],[.5,.054],[.5,.066],[.43,.056]],.047,'gold',{b:.002});
  for(const s of[-1,1]){const x=s*.0235;g.box(.215,.32,.066,.0725,.006,'glow',{x,b:0});g.disc(.3,.069,.0075,.008,'glow',{x,s:12});for(let i=0;i<4;i++)g.box(.355+i*.017,.36+i*.017+.002,.082,.096,.004,'glow',{x:s*.0215,b:0});for(let i=0;i<3;i++)g.ex([[.425+i*.017,.058],[.43+i*.017,.058],[.438+i*.017,.076],[.433+i*.017,.076]],.004,'glow',{x:s*.021,b:0});g.box(.41,.495,.0835,.0865,.003,'glow',{x:s*.0205,b:0});g.box(-.105,-.03,.089,.094,.006,'glow',{x,b:0});g.disc(-.035,.0915,.006,.007,'glow',{x,s:10});}
  g.tube(.49,.57,.07,.022,'dark',{s:8});g.ring(.55,.07,.022,.0045,'gold',{s:8});g.tube(.565,.6,.07,.017,'metal',{s:8});g.tube(.598,.602,.07,.011,'glow',{s:8});
  core(g,.07,.074,.05,.056);g.rail(-.1,.19,.124,.024,'dark');g.ex([[.185,.122],[.2,.122],[.215,.138],[.2,.146],[.188,.14]],.02,'gold');g.ex([[-.1,.12],[-.02,.12],[-.03,.134],[-.09,.136]],.034,'gold',{b:.002});
  g.ex([[-.14,.05],[-.07,.05],[-.06,.034],[-.12,.034]],.05,'gold',{b:.002});g.guard(-.012,.062,.024,.046,'gold');
  // empunadura con remate dorado
  g.ex([[-.05,.03],[-.006,.028],[-.012,-.02],[-.034,-.085],[-.078,-.075],[-.066,-.02]],.034,'dark',{b:.008});g.ex([[-.03,-.08],[-.022,-.092],[-.082,-.098],[-.092,-.076],[-.076,-.07]],.038,'gold',{b:.003});for(let i=0;i<5;i++)g.box(-.062-i*.002,-.02-i*.004,-.004-i*.014,-.0005-i*.014,.036,'metal',{b:.0008});
  // cargador inclinado hacia atras
  g.ex([[.09,.012],[.165,.012],[.132,-.13],[.05,-.112]],.032,'dark',{g:'mag',b:.004});g.ex([[.05,-.1],[.134,-.12],[.128,-.145],[.042,-.124]],.036,'gold',{g:'mag',b:.003});for(const s of[-1,1])for(const o of[0,.024])g.ex([[.108+o,-.005],[.113+o,-.005],[.09+o,-.1],[.085+o,-.1]],.003,'glow',{g:'mag',x:s*.0165,b:0});g.ex([[.06,.014],[.18,.014],[.172,-.012],[.082,-.012]],.042,'gold',{b:.003});
  // culata
  g.tube(-.22,-.14,.09,.017,'metal');g.ex([[-.15,.118],[-.4,.118],[-.4,.06],[-.3,.055],[-.2,.066],[-.15,.074]],.042,'base',{b:.008});g.ex([[-.16,.07],[-.2,.066],[-.33,-.03],[-.39,-.052],[-.39,-.03],[-.33,-.006]],.03,'dark');g.ex([[-.15,.06],[-.128,.05],[-.16,.0],[-.2,-.01],[-.19,.004]],.022,'dark');g.ex([[-.385,.128],[-.425,.128],[-.43,-.056],[-.385,-.062]],.05,'dark',{b:.008});g.ex([[-.38,.13],[-.43,.133],[-.434,.108],[-.384,.104]],.054,'gold',{b:.003});g.ex([[-.38,-.04],[-.43,-.036],[-.434,-.064],[-.38,-.068]],.054,'gold',{b:.003});g.ex([[-.24,.12],[-.31,.12],[-.27,.06],[-.215,.064],[-.25,.09]],.047,'gold',{b:.002});for(const s of[-1,1])g.box(-.375,-.362,-.02,.09,.04,'glow',{x:0,b:.001});g.box(-.36,-.33,-.02,.056,.026,'dark');
  g.screws([[-.12,.075],[.19,.09],[.23,.05],[.4,.065],[-.34,.1],[.14,.024]],.0245,'gold');
  return{muzzle:[.602,.07],rail:[.03,.132],sight:.15,under:[.38,.036],fore:[.29,.026],grip:[-.045,-.02],mag:[.1,-.05],charm:[.02,-.022],eject:[-.02,.09],core:[.07,.074,.05,.03]};};
B.vectra=g=>{
  placasFirma(g,true);
  g.ex([[-.1,.09],[-.085,.045],[.16,.045],[.19,.052],[.19,.106],[.15,.114],[-.06,.114],[-.1,.104]],.044,'base',{b:.007});g.ex([[.19,.054],[.215,.05],[.215,.108],[.19,.104]],.05,'dark',{b:.004});g.tube(.205,.228,.079,.027,'metal',{s:6});g.tube(.222,.23,.079,.021,'glow',{s:6});
  g.ex([[.09,.118],[.185,.11],[.185,.09],[.14,.086],[.115,.072],[.09,.08],[.105,.096]],.05,'gold',{b:.003});g.ex([[-.1,.112],[-.105,.09],[-.075,.066],[-.04,.07],[-.055,.092],[-.03,.118],[-.06,.126]],.05,'gold',{b:.003});
  g.ex([[.03,.042],[.18,.042],[.2,.03],[.195,.014],[.06,.02]],.034,'dark',{b:.005});g.tube(.19,.2,.028,.009,'glow');for(const s of[-1,1]){g.box(.045,.125,.0615,.0665,.005,'glow',{x:s*.0225,b:0});g.disc(.045,.064,.006,.007,'glow',{x:s*.0225,s:10});g.box(.08,.165,.027,.031,.004,'glow',{x:s*.0165,b:0});for(let i=0;i<3;i++)g.ex([[.12+i*.014,.092],[.126+i*.014,.092],[.132+i*.014,.103],[.126+i*.014,.103]],.004,'dark',{x:s*.0255,b:0});g.box(.0,.07,.1,.105,.004,'glow',{x:s*.0215,b:0});}
  core(g,.0,.077,.036,.05);g.rail(-.03,.12,.118,.02,'dark');for(const x of[-.008,.008])g.box(-.046,-.034,.118,.137,.006,'gold',{x,b:.001});g.ex([[.15,.112],[.17,.11],[.164,.132],[.154,.132]],.006,'gold',{b:.001});g.box(.152,.166,.132,.136,.004,'glow',{b:0});
  g.guard(-.01,.056,.046,.05,'gold');g.ex([[-.085,.05],[-.02,.05],[-.026,.0],[-.05,-.085],[-.105,-.07],[-.088,-.005],[-.1,.03]],.036,'dark',{b:.009});g.ex([[-.044,-.076],[-.034,-.09],[-.108,-.092],[-.12,-.066],[-.1,-.058]],.04,'gold',{b:.003});g.ex([[-.11,.05],[-.094,.05],[-.084,-.0],[-.1,-.06],[-.112,-.056],[-.098,-.002]],.03,'gold',{b:.002});for(let i=0;i<4;i++)g.box(-.078-i*.003,-.036-i*.005,.012-i*.016,.0155-i*.016,.0375,'metal',{b:.0008});
  g.ex([[-.05,-.088],[-.1,-.09],[-.102,-.1],[-.052,-.1]],.034,'metal',{g:'mag',b:.002});g.box(-.095,-.055,-.088,-.02,.02,'glow',{g:'mag'});g.screws([[.15,.075],[-.07,.1],[.1,.032]],.0235,'gold');
  return{muzzle:[.23,.079],rail:[.03,.126],sight:.134,under:[.12,.014],fore:[-.05,-.02],grip:[-.06,-.012],mag:[-.075,-.05],charm:[-.1,-.055],eject:[.01,.1],core:[0,.077,.036,.027]};};

// karambit: hoja curva en garra (filo por dentro), mango de goma con relieve y anilla abajo para meter el dedo y hacerlo girar
// las demas formas (bayoneta, mariposa...) estan en cuchillos.js
B.cuchillo=(g,forma='recto')=>{forma=forma||'recto';if(CUCHILLOS[forma]?.b)return CUCHILLOS[forma].b(g);
  const C=[.086,.046],R=.086,A=1.95,N=24,fuera=[],dentro=[],filo=[],brillo=[],brillo2=[];
  for(let i=0;i<=N;i++){const a=i/N*A,w=.0165*(1-Math.pow(i/N,1.6))+.0008,x=C[0]-Math.cos(a)*R,y=C[1]+Math.sin(a)*R,nx=-Math.cos(a),ny=Math.sin(a);
    fuera.push([x+nx*w,y+ny*w]);dentro.push([x-nx*w,y-ny*w]);filo.push([x-nx*w*.25,y-ny*w*.25]);brillo.push([x+nx*w*.3,y+ny*w*.3]);brillo2.push([x+nx*w*.5,y+ny*w*.5]);}
  const tip=[C[0]-Math.cos(A+.07)*R,C[1]+Math.sin(A+.07)*R];
  g.ex([...fuera,tip,...dentro.slice().reverse()],.0055,'dark',{r:.0012});
  g.ex([...filo,tip,...dentro.slice().reverse()],.0062,'metal',{r:.0008});
  g.ex([...brillo.slice(2,N-4),...brillo2.slice(2,N-4).reverse()],.0058,'glow',{r:0});
  // lomo dentado cerca del mango
  for(let i=0;i<4;i++){const a=(1.5+i*1.1)/N*A,x=C[0]-Math.cos(a)*(R+.018),y=C[1]+Math.sin(a)*(R+.018);g.box(x-.003,x+.003,y-.003,y+.004,.005,'dark',{b:0});}
  // mango algo curvo con relieve de goma, guarda y pasadores
  g.ex([[-.017,-.07],[.015,-.07],[.019,-.02],[.016,.046],[-.014,.05],[-.02,-.02]],.022,'goma',{b:.004});
  for(let i=0;i<5;i++)g.box(-.0205,.0195,-.058+i*.02,-.053+i*.02,.0235,'dark',{b:.0008});
  g.ex([[-.026,.044],[.03,.044],[.034,.054],[-.022,.056]],.026,'gold',{b:.002});
  for(const y of[-.045,.0,.03])g.disc(.0,y,.0045,.025,'gold',{s:10});
  // anilla para el dedo
  g.ex([[-.017,-.07],[.015,-.07],[.01,-.082],[-.012,-.082]],.02,'gold',{b:.002});
  g.ring(0,-.097,.017,.0045,'metal',{side:1});
  return{muzzle:[.08,.12],rail:[0,.05],sight:.1,under:[0,0],fore:[.05,-.16],grip:[0,-.01],mag:[0,-.05],charm:[-.01,-.11],eject:[0,.05],anilla:[0,-.097]};};

// ---------- armas nuevas ----------
// Matador: revólver largo con tambor de seis; el tambor es el grupo del cargador
B.matador=g=>{g.ex([[-.075,.04],[.06,.04],[.07,.05],[.07,.108],[-.03,.114],[-.08,.1]],.03,'base',{b:.005});
  g.tube(-.005,.066,.077,.026,'metal',{g:'mag',s:18});for(const f of[.0,.061])g.ring(f+.003,.077,.0255,.0022,'dark',{g:'mag'});
  for(let i=0;i<6;i++){const a=i*Math.PI/3;g.tube(.064,.067,.077+Math.sin(a)*.015,.0055,'negro',{x:Math.cos(a)*.015,g:'mag',s:8});g.box(.008,.058,.077+Math.sin(a+.52)*.0245-.002,.077+Math.sin(a+.52)*.0245+.002,.003,'dark',{x:Math.cos(a+.52)*.0245,g:'mag',b:0});}
  g.canon(.066,.29,.084,.0125,.0062,'metal');g.ex([[.066,.094],[.29,.094],[.29,.103],[.066,.106]],.014,'base',{b:.002});g.ex([[.066,.056],[.27,.066],[.27,.077],[.066,.077]],.022,'base',{b:.003});
  for(let i=0;i<5;i++)g.box(.09+i*.04,.11+i*.04,.098,.104,.0145,'dark',{b:.0008});g.box(.27,.282,.104,.118,.004,'red',{b:0});g.box(-.035,-.015,.112,.122,.014,'dark',{b:.001});
  g.ex([[-.072,.1],[-.058,.104],[-.074,.12],[-.09,.117]],.01,'dark',{b:.002});g.guard(-.012,.05,.04,.042);grip(g,-.045,.04,'wood',1.15);g.screws([[-.06,.0],[.03,.06]],.016,'gold');
  return{muzzle:[.29,.084],rail:[0,.114],sight:.12,under:[.15,.05],fore:[-.03,-.035],grip:[-.062,-.01],mag:[.03,.077],charm:[-.085,.0],eject:[.03,.09]};};
// Avispa: pistola ametralladora con compensador, cargador largo y empuñadura delantera
B.avispa=g=>{g.ex([[-.08,.05],[.15,.05],[.155,.058],[.155,.09],[-.074,.094],[-.086,.078]],.03,'base',{g:'slide'});for(let i=0;i<6;i++)g.box(-.07+i*.008,-.066+i*.008,.056,.088,.0315,'dark',{g:'slide',b:.0008});
  g.ex([[.152,.056],[.205,.056],[.205,.09],[.152,.09]],.033,'dark',{b:.003,h:[[[.162,.078],[.174,.078],[.174,.086],[.162,.086]],[[.182,.078],[.194,.078],[.194,.086],[.182,.086]]]});g.tube(.2,.21,.073,.008,'metal');
  g.box(-.07,.15,.024,.05,.028,'dark');g.ex([[.088,.024],[.118,.024],[.112,-.055],[.092,-.055]],.02,'dark',{b:.005});g.ex([[.09,-.05],[.114,-.05],[.114,-.06],[.09,-.06]],.022,'gold',{b:.002});
  g.guard(-.004,.06,.024,.04);grip(g,-.03,.03);g.box(-.03,-.012,.058,.066,.034,'gold',{b:.001});
  g.box(-.095,-.045,-.165,-.07,.026,'metal',{g:'mag',b:.003});g.box(-.099,-.041,-.176,-.164,.031,'gold',{g:'mag',b:.002});
  g.box(.14,.146,.09,.098,.004,'white',{g:'slide',b:0});for(const x of[-.006,.006])g.box(-.07,-.062,.09,.099,.005,'dark',{g:'slide',b:0,x});
  return{muzzle:[.21,.073],rail:[-.02,.094],sight:.098,under:[.1,.024],fore:[.1,-.03],grip:[-.045,-.016],mag:[-.07,-.1],charm:[-.08,.0],eject:[.02,.08]};};
// Bengala: cañón grueso abatible con boca abocinada y el cartucho a la vista
B.bengala=g=>{g.tube(.03,.24,.08,.021,'base',{s:20});g.torno([[.228,0],[.228,.024],[.25,.028],[.258,.028],[.258,0]],.08,'dark');g.tube(.2555,.259,.08,.0175,'negro');for(const f of[.06,.2])g.ring(f,.08,.021,.003,'gold');
  g.ex([[-.075,.04],[.045,.04],[.05,.058],[.05,.1],[-.04,.104],[-.08,.09]],.036,'dark',{b:.006});g.disc(.035,.05,.009,.042,'metal');g.ex([[-.074,.098],[-.06,.102],[-.076,.118],[-.092,.115]],.012,'metal',{b:.002});
  g.tube(.018,.034,.08,.0155,'red',{g:'mag',s:14});g.ring(.032,.08,.0158,.0022,'gold',{g:'mag'});g.box(.22,.232,.1,.11,.005,'glow',{b:0});
  g.guard(-.012,.05,.04,.044);grip(g,-.045,.04,'dark',1.12);
  return{muzzle:[.259,.08],rail:[.05,.104],sight:.11,under:[.12,.05],fore:[-.03,-.035],grip:[-.062,-.01],mag:[.017,.08],charm:[-.085,.0],eject:[.03,.09]};};
B.gemelas=g=>{const a=B.p19(g);g.tube(.12,.155,.071,.0125,'gold',{s:8});g.ring(.154,.071,.0115,.0022,'metal');g.ex([[-.07,.05],[.06,.05],[.05,.056],[-.06,.056]],.031,'gold',{b:.001});g.disc(-.045,-.02,.012,.036,'gold',{s:8});
  for(const k in g.p)g.p[k].push(...g.p[k].map(q=>q.clone().translate(-.25,0,0)));return{...a,muzzle:[.155,.071],fore:[-.045,-.012],par:-.25};};
B.eclipse=g=>{g.ex([[-.14,.02],[-.04,.008],[.16,.012],[.22,.03],[.22,.1],[.14,.112],[-.1,.112],[-.14,.09]],.05,'base',{b:.009});for(const y of[.036,.092])g.ex([[.2,y-.012],[.7,y-.008],[.72,y],[.7,y+.008],[.2,y+.012]],.034,'base',{b:.004});
  g.box(.22,.68,.058,.07,.01,'glow',{b:0});for(let i=0;i<6;i++){const f=.27+i*.075;g.box(f,f+.022,.024,.104,.044,'dark',{b:.004});g.box(f+.007,f+.015,.05,.078,.047,'glow',{b:0});}g.ring(.7,.064,.034,.006,'gold',{s:8});
  g.rail(-.08,.14,.116);g.guard(-.004,.062,.012,.044);grip(g,-.03,.014);g.ex([[.08,.012],[.16,.012],[.15,-.07],[.09,-.075]],.036,'dark',{g:'mag',b:.004});for(const x of[-1,1])g.box(.1,.14,-.055,-.005,.004,'glow',{g:'mag',x:x*.0185,b:0});
  g.ex([[-.14,.095],[-.14,.03],[-.2,.02],[-.38,-.045],[-.4,-.04],[-.4,.09]],.036,'dark',{b:.009,h:[[[-.33,.0],[-.22,.04],[-.22,.066],[-.33,.066]]]});g.box(-.416,-.398,-.05,.096,.042,'gold',{b:.003});for(const s of[-1,1]){g.disc(.05,.064,.028,.006,'gold',{x:s*.026});g.disc(.05,.064,.02,.007,'glow',{x:s*.0265});}
  return{muzzle:[.72,.064],rail:[.03,.124],sight:.15,under:[.3,.02],fore:[.26,.02],grip:[-.045,-.03],mag:[.12,-.04],charm:[-.13,.02],eject:[0,.06]};};
B.ciclon=g=>{for(let i=0;i<6;i++){const a=i*Math.PI/3,x=Math.cos(a)*.034,y=Math.sin(a)*.034;g.tube(.12,.62,y,.0105,'metal',{x,g:'slide',s:10});g.tube(.61,.625,y,.0125,'dark',{x,g:'slide',s:10});}for(const f of[.2,.4,.58])g.tube(f,f+.02,0,.054,'dark',{g:'slide',s:18});g.tube(.1,.64,0,.013,'dark',{g:'slide'});
  g.tube(-.12,.13,0,.068,'base',{s:12});g.tube(.12,.16,0,.062,'gold',{s:12});g.tube(-.22,-.11,0,.05,'dark',{s:12});g.box(-.2,.1,.05,.085,.06,'base',{b:.008});g.rail(-.16,.08,.088);g.ex([[.1,-.06],[.2,-.056],[.2,-.082],[.1,-.09]],.05,'dark',{b:.008});
  g.ex([[-.2,.03],[-.27,.02],[-.3,-.05],[-.29,-.12],[-.255,-.12],[-.25,-.05],[-.2,-.02]],.034,'dark',{b:.007});g.box(-.23,-.215,-.05,-.02,.012,'red',{b:.001});
  g.tube(-.08,.1,-.115,.07,'green',{g:'mag',s:16});g.tube(-.09,-.08,-.115,.064,'metal',{g:'mag',s:16});g.tube(.1,.11,-.115,.064,'metal',{g:'mag',s:16});for(let i=0;i<5;i++)g.tube(-.01,.035,-.05+i*.011,.0055,'gold',{x:-.062-Math.sin(i*.7)*.008,s:8,g:'mag'});
  g.screws([[-.05,.03],[.06,.03],[-.05,-.03],[.06,-.03]],.066);return{muzzle:[.64,0],rail:[0,.1],sight:.17,under:[.1,-.05],fore:[.15,-.075],grip:[-.27,-.045],mag:[0,-.1],charm:[-.1,-.06],eject:[0,.05]};};
B.ballesta=g=>{g.ex([[-.1,.03],[.0,.018],[.36,.03],[.42,.04],[.42,.066],[-.1,.07]],.036,'base',{b:.006});g.box(.0,.4,.066,.074,.012,'metal',{b:.001});g.guard(-.002,.062,.022,.042);grip(g,-.03,.024);g.ex([[-.1,.066],[-.1,.03],[-.18,.01],[-.36,-.05],[-.38,-.045],[-.375,.06],[-.2,.072]],.034,'base',{b:.009});g.box(-.392,-.374,-.055,.066,.036,'gold',{b:.003});
  for(const s of[-1,1]){let x=.02*s,f=.4;for(let i=0;i<5;i++){const an=s*(.12+i*.17),l=.062,q=new THREE.BoxGeometry(l+.012,.03-i*.003,.017-i*.0016);const nx=x+Math.cos(an)*l*s,nf=f-Math.abs(Math.sin(an))*l;q.rotateY(-Math.atan2(-(nf-f),nx-x));q.translate((x+nx)/2,.052,-(f+nf)/2);g.add(q,i%2?'dark':'base');x=nx;f=nf;}const w=new THREE.CylinderGeometry(.013,.013,.012,14);w.translate(x,.052,-f);g.add(w,'gold');
    const L=Math.hypot(x,f-.08),c=new THREE.CylinderGeometry(.0017,.0017,L,5);c.rotateZ(Math.PI/2);c.rotateY(-Math.atan2(-(.08-f),-x));c.translate(x/2,.076,-(f+.08)/2);g.add(c,'white');}
  g.tube(.06,.44,.082,.0055,'dark',{g:'mag',s:8});g.tube(.44,.49,.082,.011,'glow',{g:'mag',s:8,r2:.003});g.ring(.44,.082,.009,.002,'gold',{g:'mag'});for(const r of[0,1,2]){const q=new THREE.BoxGeometry(.002,.03,.05);q.rotateZ(r*2.094);q.translate(0,.082,-.1);g.add(q,'glow','mag');}
  g.rail(-.08,.05,.094);for(const x of[-.012,.012])g.box(-.04,.01,.07,.092,.006,'dark',{x,b:.001});g.ex([[.2,.03],[.23,.03],[.24,-.04],[.21,-.04]],.026,'dark',{b:.005});return{muzzle:[.49,.082],rail:[-.015,.102],sight:.125,under:[.3,.03],fore:[.225,-.015],grip:[-.045,-.02],mag:[.1,.04],charm:[-.11,.02],eject:[0,.06],vert:1};};
B.dragon=g=>{g.ex([[-.14,.03],[-.04,.014],[.16,.014],[.2,.03],[.2,.09],[-.12,.096],[-.14,.08]],.046,'base',{b:.009});g.tube(.19,.52,.062,.017,'metal');g.tube(.24,.48,.062,.027,'dark',{s:8});for(let i=0;i<6;i++)for(const s of[-1,1])g.box(.26+i*.035,.276+i*.035,.052,.072,.004,'glow',{x:s*.0265,b:0});
  g.tube(.51,.58,.062,.03,'base',{r2:.02,s:10});g.ring(.58,.062,.03,.005,'gold',{s:10});g.tube(.5,.6,.02,.006,'metal');g.tube(.598,.606,.02,.008,'glow');for(const s of[-1,1])g.ex([[.5,.09],[.56,.088],[.6,.13],[.54,.105]],.007,'gold',{x:s*.018,b:.001});
  g.tube(-.02,.22,-.05,.042,'green',{g:'mag',s:16});g.tube(.22,.25,-.05,.03,'metal',{g:'mag',r2:.042,s:16});g.tube(-.04,-.02,-.05,.042,'metal',{g:'mag',r2:.03,s:16});g.box(.02,.06,-.08,-.02,.087,'red',{g:'mag',b:.002});g.tube(.05,.14,.105,.012,'gold');g.disc(.1,.112,.018,.05,'metal');g.disc(.1,.112,.013,.052,'white');
  g.guard(-.03,.03,.014,.03);g.ex([[-.075,.02],[-.035,.02],[-.045,-.03],[-.06,-.09],[-.105,-.09],[-.095,-.03]],.032,'dark',{b:.008});g.ex([[-.14,.085],[-.14,.035],[-.2,.03],[-.34,-.03],[-.36,-.025],[-.36,.085]],.034,'dark',{b:.009,h:[[[-.3,.01],[-.2,.045],[-.2,.062],[-.3,.062]]]});g.screws([[-.1,.06],[.02,.055],[.15,.055]],.024);
  return{muzzle:[.6,.062],rail:[0,.1],sight:.15,under:[.3,.03],fore:[.32,.028],grip:[-.075,-.035],mag:[.1,-.04],charm:[-.13,.03],eject:[0,.06]};};
modelos(B,grip,THREE);modelosRaras(B,grip);
realistas(B,grip,THREE);
// piezas especiales a la vista: un adorno segun el tipo
function especial(g,a,v){const[mf,my]=a.muzzle,D=a.par?[0,a.par]:[0];for(const x of D){
  if(v==='canon'){g.tube(mf-.015,mf+.085,my,.0135,'metal',{x,s:8});g.ring(mf+.004,my,.0145,.003,'gold',{x});g.ring(mf+.082,my,.0135,.0025,'gold',{x});}
  if(v==='bobina')for(let i=0;i<4;i++){g.ring(mf-.03-i*.022,my,.027,.0036,i%2?'gold':'glow',{x,s:16});}
  if(v==='gatillo'){g.disc(a.grip[0]+.01,a.grip[1]+.062,.011,.058,'gold',{x,s:6});g.disc(a.grip[0]+.01,a.grip[1]+.062,.006,.061,'red',{x,s:10});}}
  if(v==='tambor'){const[f,y]=[a.mag[0]+.01,a.mag[1]-.035];g.disc(f,y,.052,.052,'dark',{g:'mag'});for(const s of[-1,1]){g.ring(f,y,.044,.004,'gold',{side:1,x:s*.026,g:'mag'});g.disc(f,y,.014,.004,'metal',{x:s*.028,g:'mag'});}}
  if(v==='bala')for(let i=0;i<5;i++){const c=new THREE.CylinderGeometry(.0052,.0052,.034,8);c.translate(.034,a.eject[1]-.03,-(a.eject[0]-.055+i*.0135));g.add(c,'gold');const p=new THREE.ConeGeometry(.005,.012,8);p.translate(.034,a.eject[1]-.007,-(a.eject[0]-.055+i*.0135));g.add(p,'red');}
  if(v==='canon')a.muzzle=[mf+.085,my];}

// accesorios
// La placa se apoya en el lateral del cuerpo, por debajo de la línea de mira.
// Se calcula una sola vez por modelo antes de colocar las piezas opcionales.
function placa(g,a,id,c){
  if(!DOMINIO[id])return;
  const w=WEAPONS[id],nivel=ESP[id][c.esp]?.baj||0;
  const corto=w.slot===2,hoja=w.hoja;
  const f=({filo:0,ciclon:-.04,aether:.156,vectra:.121,trueno:.112,eclipse:-.064,m250:-.045})[id]??a.rail[0];
  const y=hoja?.027:id==='ballesta'?.046:id==='ciclon'?.036:a.muzzle[1]-.008;
  const l=hoja?.014:corto?.032:.049,h=hoja?.005:corto?.008:.011;
  // Intersección lateral en el centro y en ambos extremos de la placa.
  const A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3(),q=new THREE.Vector3();
  const ray=new THREE.Ray(new THREE.Vector3(),new THREE.Vector3(1,0,0));
  let ancho=.006;
  for(const [k,partes] of Object.entries(g.p)){
    if(!k.startsWith('body|')&&!k.startsWith('slide|'))continue;
    for(const pieza of partes){
      const p=pieza.attributes.position;
      for(let i=0;i<p.count;i+=3){
        A.fromBufferAttribute(p,i);B.fromBufferAttribute(p,i+1);C.fromBufferAttribute(p,i+2);
        if(Math.max(A.y,B.y,C.y)<y||Math.min(A.y,B.y,C.y)>y)continue;
        for(const z of [-f-l*.7,-f,-f+l*.7]){
          ray.origin.set(-.14,y,z);
          if(ray.intersectTriangle(A,B,C,false,q)&&Math.abs(q.x)<.115)ancho=Math.max(ancho,Math.abs(q.x));
        }
      }
    }
  }
  const metal=nivel===20?'gold':nivel?'cobre':'steel';
  const x=ancho+.002;
  for(const lado of [-1,1]){
    const pos=lado*x;
    g.ex([[f-l,y-h],[f+l*.78,y-h],[f+l,y],[f+l*.78,y+h],[f-l,y+h]],.006,metal,{x:pos,b:.0008});
    if(g.basto)continue;
    g.box(f-l*.9,f+l*.77,y-h*.78,y+h*.78,.002,'negro',{x:pos+lado*.003,b:.0003});
    for(let i=0;i<(nivel===20?3:nivel?2:1);i++){
      const t=f+l*(.44-i*.17);
      g.ex([[t,y-h*.6],[t+l*.09,y-h*.6],[t+l*.22,y+h*.6],[t+l*.13,y+h*.6]],.001,metal,{x:pos+lado*.0045,b:0,r:0});
    }
    // Reborde inferior específico del arma. Deja libre la ventana de expulsión.
    if(!hoja){
      const borde=pos+lado*.001;
      if(w.pel||w.cls==='ligeras'){
        for(let i=0;i<4;i++){
          const t=f-l*.82+i*l*.36;
          g.box(t,t+l*.24,y-h*1.5,y-h*.85,.005,metal,{x:borde,b:.0004});
        }
      }else if(w.cls==='precisión'||w.slot===2){
        g.ex([[f-l,y-h],[f+l*.78,y-h],[f+l*.45,y-h*1.36],[f-l*.65,y-h*1.36]],.003,metal,{x:borde,b:.0004});
      }else{
        for(let i=0;i<3;i++){
          const t=f-l*.85+i*l*.45;
          g.ex([[t,y-h*1.55],[t+l*.24,y-h*1.55],[t+l*.39,y-h*.85],[t+l*.15,y-h*.85]],.004,metal,{x:borde,b:.0003});
        }
      }
    }
    if(!hoja)g.marca(id.toUpperCase(),f-l*.4,y+h*.24,h*.65,x+.0047,lado);
  }
  a.panel={x:-(x+.0048),y:hoja?y:y-h*.36,z:-(f-l*.8),l:l*(hoja?.8:1),h:h*.29};
}
const barraGeo=new THREE.BoxGeometry(1,1,1).translate(0,0,-.5);
barraGeo.userData.keep=1;
const luces=[0xff503e,0xffbc48,0x68ecff].map(color=>new THREE.MeshBasicMaterial({color,toneMapped:false}));
export function indicador(o,carga){
  const u=o.userData,b=u.panel;
  if(!b)return;
  const f=clamp(carga,0,1);
  b.scale.z=u.a.panel.l*Math.max(.055,f);
  b.material=luces[f<=.15?0:f<=.35?1:2];
}

function attach(g,a,id,c){
  placa(g,a,id,c);
  const op=c.optic||WEAPONS[id].optic||'hierro',[rf,ry]=a.rail;a.sightY=a.sight;a.op=op;if(ESP[id]?.[c.esp])especial(g,a,ESP[id][c.esp].v);
  if(op==='punto'||op==='holo'){
    const holo=op==='holo',y=ry+(holo?.043:.036),r=holo?.027:.021,f=rf+.018;
    g.box(rf-.041,rf+.042,ry-.004,ry+.012,r*2,'dark',{b:.002});
    g.box(rf-.039,rf+.04,ry+.011,ry+.014,r*1.85,'metal',{b:.001});
    if(holo){
      for(const side of [-1,1]){
        const x=side*(r+.002);
        g.ex([[rf-.022,ry+.01],[rf+.04,ry+.01],[rf+.035,y+r],[rf+.01,y+r],[rf-.022,y+.016]],.005,'dark',{x});
        g.box(rf-.019,rf+.031,y-.014,y+.013,.0015,'metal',{x:side*(r+.005),b:.0005});
        for(const z of [-.012,.024])g.disc(rf+z,y-.006,.003,.002,'dark',{s:6,x:side*(r+.006)});
      }
      g.box(rf+.008,rf+.036,y+r-.002,y+r+.003,2*r+.009,'dark',{b:.0015});
      g.box(f,f+.001,y-r,y+r-.002,r*2,'glass',{b:0});
    }else{
      g.tube(f-.01,f+.012,y,r+.002,'dark',{op:true,s:40});
      for(const z of [-.01,.012])g.ring(f+z,y,r+.001,.002,'dark',{s:40});
      g.ring(f-.011,y,r+.001,.00065,'metal',{s:40});
      g.tube(f,f+.001,y,r,'glass',{s:40});
      g.box(rf-.012,rf+.03,ry+.01,y-r+.002,.028,'dark',{b:.001});
    }
    for(const side of [-1,1]){
      const x=side*(r-.006);
      g.tube(rf-.043,rf-.04,ry+.004,.003,'metal',{x,s:12});
      g.tube(rf-.044,rf-.043,ry+.004,.0016,'dark',{x,s:6});
    }
    a.sightY=y;a.dot=[f,y];a.holo=holo;
  }
  if(op==='x4'||op==='x8'||op==='nucleo'){const L=op==='x8'?1.35:1,y=ry+.036,nu=op==='nucleo',m=nu?'base':'dark',t=nu?'gold':'metal';g.tube(rf-.07*L,rf+.07*L,y,.015,m);g.tube(rf+.055*L,rf+.12*L,y,.026,m,{r2:.02,s:nu?8:16});g.tube(rf-.11*L,rf-.06*L,y,.017,m,{r2:.022});g.ring(rf+.12*L,y,.0235,.0035,t);g.ring(rf-.11*L,y,.02,.003,t);g.tube(rf+.117*L,rf+.119*L,y,.022,nu?'glow':'lens');g.tube(rf-.109*L,rf-.107*L,y,.019,'lens');for(const f of[-.035,.035]){g.ring(rf+f,y,.017,.0045,t);g.box(rf+f-.008,rf+f+.008,ry-.004,y-.008,.02,'dark');}const k=new THREE.CylinderGeometry(.009,.009,.014,12);k.translate(0,y+.021,-rf);g.add(k,t);const h=k.clone();h.translate(0,-y-.021,rf);h.rotateZ(Math.PI/2);h.translate(.021,y,-rf);g.add(h,t);if(nu){for(const s of[-1,1]){g.box(rf-.05,rf+.05,y-.002,y+.002,.004,'glow',{x:s*.015,b:0});g.ex([[rf+.05,y-.012],[rf+.09,y-.018],[rf+.1,y+.006],[rf+.06,y+.01]],.004,'gold',{x:s*.0225});}}a.sightY=y;}
  const[mf,my]=a.muzzle;if(c.boca==='silenciador'){g.tube(mf-.01,mf+.15,my,.0185,'dark');for(let i=0;i<3;i++)g.ring(mf+.02+i*.045,my,.0185,.0015,'metal');a.muzzle=[mf+.15,my];}
  if(c.boca==='compensador'){g.tube(mf-.008,mf+.06,my,.017,'metal',{s:8});for(let i=0;i<3;i++)g.box(mf+.006+i*.017,mf+.014+i*.017,my+.006,my+.02,.022,'dark',{b:.001});a.muzzle=[mf+.06,my];}
  const[uf,uy]=a.under;if(c.bajo==='empunadura'){g.box(uf-.03,uf+.03,uy-.01,uy+.004,.024,'dark');g.ex([[uf-.014,uy],[uf+.018,uy],[uf+.008,uy-.075],[uf-.02,uy-.072]],.026,'dark',{b:.007});a.fore=[uf-.004,uy-.045];a.vert=1;}
  if(c.bajo==='laser'){g.box(uf-.03,uf+.035,uy-.022,uy+.0,.022,'dark');g.tube(uf+.034,uf+.038,uy-.011,.006,'red');a.laser=[uf+.038,uy-.011];}
}
function charm(k){const g=new Gun(),c=(y)=>{for(let i=0;i<4;i++)g.ring(0,y-i*.0075,.0042,.0011,'gold',{side:i%2});};c(-.004);const y=-.048;
  if(k==='brujula'){g.ring(0,y,.017,.0028,'gold',{s:24,side:1});for(let i=0;i<8;i++){const a=i*Math.PI/4,cx=Math.cos(a),d=Math.sin(a);g.ex([[cx*(i%2?.022:.026),y+d*(i%2?.022:.026)],[-d*.0026,y+cx*.0026],[d*.0026,y-cx*.0026]],.003,'gold',{b:0});}g.disc(0,y,.0045,.006,'glow');}
  if(k==='placa')for(const s of[0,1])g.ex([[-.011,y+.02],[-.007,y+.024],[.007,y+.024],[.011,y+.02],[.011,y-.014],[.007,y-.018],[-.007,y-.018],[-.011,y-.014]],.002,'metal',{x:s*.004-.002,b:.0005});
  if(k==='calavera'){const s=new THREE.SphereGeometry(.0165,14,12);s.scale(.9,1,1.05);s.translate(0,y+.003,0);g.add(s,'bone');g.box(-.009,.009,y-.021,y-.008,.016,'bone',{b:.003});for(const sx of[-1,1])for(const sz of[-1,1]){const e=new THREE.SphereGeometry(.0048,8,8);e.translate(sx*.0125,y+.001,sz*.0085);g.add(e,'dark');}for(let i=0;i<4;i++)g.box(-.007+i*.004,-.0062+i*.004,y-.021,y-.012,.0168,'dark',{b:0});}
  if(k==='bala'){const a=new THREE.CylinderGeometry(.006,.007,.034,14);a.translate(0,y,0);g.add(a,'gold');const b=new THREE.ConeGeometry(.0058,.02,14);b.rotateX(Math.PI);b.translate(0,y-.027,0);g.add(b,'metal');}
  if(k==='dados')for(const[x,dy,r]of[[.008,0,.4],[-.009,-.014,-.5]]){const d=new THREE.BoxGeometry(.018,.018,.018);d.rotateY(r);d.rotateZ(r*.6);d.translate(x,y+dy,0);g.add(d,'dice');for(let q=0;q<4;q++)for(const[a,b]of[[-.005,-.005],[.005,.005],[0,0]]){const e=new THREE.SphereGeometry(.0018,6,5);e.translate(a,b,.0091);e.rotateY(q*Math.PI/2);e.rotateY(r);e.rotateZ(r*.6);e.translate(x,y+dy,0);g.add(e,'white');}}
  if(k==='granada'){const s=new THREE.SphereGeometry(.014,12,10);s.scale(1,1.2,1);s.translate(0,y-.004,0);g.add(s,'green');for(let i=-1;i<2;i++){const r=new THREE.TorusGeometry(.0138-Math.abs(i)*.001,.0012,5,16);r.rotateX(Math.PI/2);r.translate(0,y-.004+i*.007,0);g.add(r,'dark');}const t=new THREE.CylinderGeometry(.005,.005,.01,10);t.translate(0,y+.016,0);g.add(t,'metal');g.ex([[.004,y+.02],[.014,y+.012],[.017,y-.01],[.0145,y-.01],[.011,y+.008],[.003,y+.016]],.004,'metal',{b:0});}
  if(k==='rayo')g.ex([[.002,y+.024],[-.012,y-.002],[-.002,y-.002],[-.006,y-.026],[.012,y+.004],[.002,y+.004],[.01,y+.024]],.004,'glow',{b:.0005});
  return g;}
const cache={};
// en la version ligera se juntan materiales parecidos: menos llamadas de dibujo por enemigo
const BASTO={poly:'dark',goma:'dark',negro:'dark',steel:'dark',alu:'base',laton:'gold',cobre:'gold',miel:'dark',red2:'dark',verdeg:'green',lona:'green',nylon:'dark'},NOB=new Set(['bengala','rpg','ciclon','dragon','ballesta','cuchillo','filo','eclipse','pulsar','aether','vectra','mandibula']);
const build=(g,skin,parent,grps)=>{for(const k in g.p){const[gr,m]=k.split('|');const geo=mergeGeometries(g.p[k]);geo.userData.keep=1;const me=new THREE.Mesh(geo,part(skin,m));me.userData.keep=1;me.userData.m=m;(grps[gr]||(grps[gr]=new THREE.Group(),parent.add(grps[gr]),grps[gr])).add(me);}};
// Piezas de las variantes de Zombis, agrupadas con las del cuerpo del arma.
function legendaria(g,a,id){
  const [f,y]=a.muzzle;
  if(id==='eclipse'){
    for(let i=0;i<4;i++)g.ring(f-.035-i*.038,y,.04+.006*Math.sin(i),.004,i%2?'gold':'glow');
    for(const x of [-.041,.041])g.tube(f-.23,f-.01,y,.007,'gold',{x});
  }else if(id==='mandibula'){
    for(const x of [-.034,.034]){
      g.box(f-.15,f-.012,y-.024,y+.017,.018,'gold',{x});
      for(let i=0;i<4;i++)g.box(f-.13+i*.03,f-.115+i*.03,y-.018,y+.012,.006,'glow',{x:x*1.3});
    }
  }else if(id==='ciclon'){
    for(let i=0;i<5;i++)g.ring(f-.08-i*.019,y,.058,.005,i%2?'glow':'cobre');
    for(const x of [-.059,.059])g.tube(f-.21,f-.032,y,.009,'glow',{x});
  }
}
export function makeWeapon(id,c={},low=false){
  if(especiales[id])return modeloEspecial(id);
  if(ARMAS_IMP[id])return ARMAS_IMP[id]();
  // pinturas que son un modelo entero (solo de un arma): si no ha cargado, se ve de fábrica
  if(SKINS[c.skin]?.solo){if(ARMAS_IMP[id+'|'+c.skin])return ARMAS_IMP[id+'|'+c.skin]();c={...c,skin:'fabrica'};}
  if(id==='bastion'){
    const g=bastion(),v=(x,y,z)=>new THREE.Vector3(x,y,z);
    g.userData={id,a:{muzzle:[.3,0],vert:true},muzzle:v(0,0,-.04),grip:v(.16,-.075,.09),fore:v(-.16,-.075,.09),sightY:.23};
    return g;
  }
  const key=id+(c.legendaria?"|z":"")+[c.optic,c.boca,c.bajo,c.esp,c.forma].join(),ab=(c.optic||WEAPONS[id].optic||'hierro')!=='hierro';if(low){let q=cache[key+'|b'];if(!q){const g=new Gun(true);g.abatida=ab;const a=B[id](g,c.forma);if(c.legendaria)legendaria(g,a,id);attach(g,a,id,c);ocluye(Object.values(g.p).flat(),.01,1);const by={};for(const k in g.p){let m=k.split('|')[1];if(m==='glass'||m==='white')continue;m=BASTO[m]||m;(by[m]||(by[m]=[])).push(...g.p[k]);}q=cache[key+'|b']={a,low:Object.entries(by).map(([m,l])=>{const g=mergeGeometries(l);g.userData.keep=1;return{m,g};})};}}
  let r=low?cache[key+'|b']:cache[key];if(!r){const g=new Gun();g.abatida=ab;const a=B[id](g,c.forma);if(c.legendaria)legendaria(g,a,id);attach(g,a,id,c);if(!NOB.has(id)&&!g.p['body|negro']){const[f,y]=a.muzzle;for(const x of a.par?[0,a.par]:[0])g.disc2(f,y,.0052,x);}ocluye(Object.values(g.p).flat());r=cache[key]={g,a};}
  const o=new THREE.Group(),grps={};let skin=c.skin||'fabrica';if(skin==='fabrica'&&(id==='aether'||id==='vectra'))skin='firma';if(skin==='fabrica'&&TH['f_'+id])skin='f_'+id;if(skin==='fabrica'&&id==='cuchillo'&&(!c.forma||c.forma==='recto'))skin='f_filo';
  if(low)for(const m of r.low){const me=new THREE.Mesh(m.g,part(skin,m.m));me.userData.keep=1;o.add(me);}
  else build(r.g,skin,o,grps);
  if(!low)for(const[t,f,y,h,x,l]of r.g.txt||[]){const q=letrero(t),me=new THREE.Mesh(q.g,q.m);me.userData.keep=1;me.scale.set(h*q.k,h,1);me.position.set(l*x,y,-f);me.rotation.y=l*Math.PI/2;o.add(me);}
  const v=([f,y])=>new THREE.Vector3(0,y,-f);const a=r.a;o.userData={a,grps,mag:grps.mag,slide:grps.slide,muzzle:v(a.muzzle),grip:v(a.grip),fore:v(a.fore).setX(a.par||0),sightY:a.sightY,id};
  if(!low){
    if(a.panel){
      const b=new THREE.Mesh(barraGeo,luces[2]),q=a.panel;
      b.userData.keep=1;b.position.set(q.x,q.y,q.z);b.scale.set(.001,q.h,q.l);
      o.add(b);o.userData.panel=b;
    }
    if(a.dot){const s=new THREE.Mesh(new THREE.PlaneGeometry(.011,.011),new THREE.MeshBasicMaterial({map:a.holo?holoTex():glowTex(),color:a.holo?'#ff4a30':'#ff2a1a',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));if(a.holo)s.scale.setScalar(1.9);else s.scale.setScalar(.7);s.position.copy(v(a.dot));s.position.z+=.004;o.add(s);o.userData.reticulo=s;}
    if(a.core)for(const s of[-1,1]){const h=new THREE.Mesh(new THREE.PlaneGeometry(a.core[2]*3,a.core[2]*3),new THREE.MeshBasicMaterial({map:glowTex(),color:TH[skin]?.g||'#2f7bff',transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));h.rotation.y=s*Math.PI/2;h.position.set(s*(a.core[3]+.006),a.core[1],-a.core[0]);o.add(h);(o.userData.halos||(o.userData.halos=[])).push(h);}
    if(c.charm&&CHARMS[c.charm]){const cg=new THREE.Group();build(charm(c.charm),'fabrica',cg,{});cg.position.set(-.012,a.charm[1],-a.charm[0]);cg.scale.setScalar(1.15);o.add(cg);o.userData.charm=cg;}
  }
  return o;}
const letras={};function letrero(t){return letras[t]||(letras[t]=(()=>{const n=t.length*20+16,x=canvasTex(n,40,g=>{g.font='600 28px Arial Narrow, Arial';g.textBaseline='middle';g.textAlign='center';g.fillStyle='#fff';g.fillText(t,n/2,21,n-6);}),g=new THREE.PlaneGeometry(1,1);g.userData.keep=1;return{g,k:n/40,m:new THREE.MeshStandardMaterial({color:'#b9bcc0',map:x,transparent:true,opacity:.62,roughness:.6,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})};})());}
let ht;const holoTex=()=>ht||(ht=canvasTex(64,64,g=>{g.strokeStyle='#fff';g.lineWidth=2.5;g.beginPath();g.arc(32,32,24,0,7);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(32,32,2.6,0,7);g.fill();for(const[x,y]of[[32,4],[32,54],[4,32],[54,32]])g.fillRect(x-(x===32?1.2:0),y-(y===32?1.2:0),x===32?2.4:7,y===32?2.4:7);}));
export function fragModel(){const g=new Gun();const s=new THREE.SphereGeometry(.04,14,12);s.scale(1,1.2,1);g.add(s,'green');for(let i=-1;i<2;i++){const r=new THREE.TorusGeometry(.039-Math.abs(i)*.004,.003,5,18);r.rotateX(Math.PI/2);r.translate(0,i*.02,0);g.add(r,'dark');}const t=new THREE.CylinderGeometry(.013,.013,.03,10);t.translate(0,.058,0);g.add(t,'metal');g.ex([[.01,.072],[.04,.05],[.05,-.02],[.043,-.02],[.034,.044],[.006,.062]],.012,'metal',{b:0});const o=new THREE.Group();build(g,'fabrica',o,{});return o;}
export function rocketModel(){
  const g=new Gun();
  cabezaRpg(g,-.1,0,'body');
  g.tube(-.19,-.1,0,.014,'dark');
  for(let i=0;i<2;i++){
    const fin=new THREE.BoxGeometry(.003,.084,.065);
    fin.rotateZ(i*Math.PI/2);
    g.add(fin.translate(0,0,.154),'metal');
  }
  const o=new THREE.Group();build(g,'fabrica',o,{});return o;}

// bengala: cartucho rojo con la llama por delante
export function viroteModel(bengala){const g=new Gun();if(bengala){g.tube(-.05,.02,0,.017,'red',{s:12});g.ring(-.05,0,.017,.003,'gold');g.torno([[.02,0],[.02,.02],[.05,.026],[.09,.016],[.12,0]],0,'glow',{s:12});const o=new THREE.Group();build(g,'f_bengala',o,{});return o;}g.tube(-.3,.1,0,.007,'dark',{s:8});g.tube(.1,.17,0,.016,'glow',{r2:.003,s:8});g.ring(.1,0,.013,.003,'gold');for(const r of[0,1,2]){const q=new THREE.BoxGeometry(.003,.05,.08);q.rotateZ(r*2.094);q.translate(0,0,.25);g.add(q,'glow');}const o=new THREE.Group();build(g,'fabrica',o,{});return o;}

// La punta se orienta hacia -Z, igual que los otros proyectiles.
let plantillaFilo;
export function filoModel(){
  if(!plantillaFilo){
    const g=new Gun();
    B.filo(g);
    const hoja=new THREE.Group();
    build(g,'fabrica',hoja,{});
    hoja.rotation.x=-Math.PI/2;
    plantillaFilo=new THREE.Group();
    plantillaFilo.add(hoja);
  }
  return plantillaFilo.clone();
}
