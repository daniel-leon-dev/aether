// Lo pequeño y lejano no se dibuja: en la isla grande hay miles de grupos sueltos (camiones, globos, cañones,
// torres, atracciones...) y a 400 m apenas son unos puntos, pero cada uno cuesta decenas de dibujos por imagen.
// Cada 0,4 s se mira la distancia de cada grupo a la cámara: si queda más lejos que 80 veces su tamaño (y nunca
// a menos de 200 m) sus mallas salen de la capa 0, la que ve la cámara. No se toca .visible, que lo usa el juego.
// No entran el terreno ni lo enorme, ni vehículos (ya tienen su recorte), ni personajes, ni efectos.
import {THREE} from './util.js';

export const LEJOS={cada:.4,veces:80,min:200,grande:150};
const v=new THREE.Vector3(),caja=new THREE.Box3(),bola=new THREE.Sphere();
// los efectos y lo animado por dentro no se pueden medir bien con su caja
const apto=o=>{let ok=true;o.traverse(x=>{if(x.isPoints||x.isLine||x.isSprite||x.isInstancedMesh||x.isSkinnedMesh||x.isLight||x.isCamera||x.frustumCulled===false)ok=false;});return ok;};
// distancia a partir de la que se deja de dibujar (o 0 si no se recorta nunca)
export function limite(r){return r>LEJOS.grande?0:Math.max(LEJOS.min,r*LEJOS.veces);}
function capa(o,fuera){o.traverse(m=>{if(!m.isMesh)return;if(fuera){if(m.layers.isEnabled(0)){m.layers.disable(0);m.userData.lejos=1;}}else if(m.userData.lejos){m.layers.enable(0);delete m.userData.lejos;}});}

export function lejania(g,dt){
  const br=g.br,L=br.lejos||(br.lejos={t:0,info:new WeakMap(),fuera:new Set()});
  if((L.t-=dt)>0)return;L.t=LEJOS.cada;
  const s=g.w.scene,c=g.cam.position,no=new Set();
  for(const q of br.veh)if(q.m)no.add(q.m);
  for(const e of g.ents)if(e.ch?.root)no.add(e.ch.root);
  for(const o of s.children){
    if(no.has(o)||!(o.isGroup||o.isMesh)||o.isInstancedMesh)continue;
    let I=L.info.get(o);
    if(!I){
      I={lim:0};
      if(apto(o)){
        o.updateMatrixWorld(true);caja.setFromObject(o);
        if(!caja.isEmpty()){caja.getBoundingSphere(bola);o.getWorldPosition(v);I.lim=limite(bola.radius+bola.center.distanceTo(v));}
      }
      L.info.set(o,I);
    }
    if(!I.lim)continue;
    o.getWorldPosition(v);
    const fuera=v.distanceTo(c)>I.lim;
    if(fuera!==L.fuera.has(o)){capa(o,fuera);if(fuera)L.fuera.add(o);else L.fuera.delete(o);}
  }
}
// al acabar la partida todo vuelve a la capa de siempre
export function quitaLejania(g){const L=g.br?.lejos;if(!L)return;for(const o of L.fuera)capa(o,false);g.br.lejos=null;}
