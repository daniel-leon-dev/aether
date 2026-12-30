import {BR} from './br.js';
import {Vehiculo} from './vehiculos.js';
export function blindado(g,x,z){
  const id=g.br.veh.length+1;
  g.br.veh.push(new Vehiculo(g,'tanque',x,z,0,id));
  if(g.net&&net.host)net.manda({t:'bblindado',x,z,id});
}
import {THREE} from './util.js';
import {net} from './duelo.js';
import {dado} from './coop.js';
import {sitios} from './brlocuras.js';
import {Eventos} from './breventos.js';
import {fragModel} from './weapons.js';
import {mete,armaNueva} from './botin.js';

export const reglas={luna:'Gravedad lunar',nitro:'Nitro infinito',rapido:'Velocidad ×5',lluvia:'Lluvia de granadas',taxi:'Diez taxistas',noche:'Apagón',rpg:'RPG para todos',vuelo:'Coches voladores',carga:'Veinte suministros',bala:'Balas explosivas',cambio:'Intercambio de posiciones',mini:'Miniaturas',muertos:'Los muertos regresan',tanque:'Refuerzos blindados'};
export function prepara(g,activo){
  const br=g.br;
  br.caos=activo;br.turno=-1;br.orden=Object.keys(reglas);
  const azar=dado(br.sem+234);
  for(let i=br.orden.length-1;i>0;i--){
    const j=Math.floor(azar()*(i+1));[br.orden[i],br.orden[j]]=[br.orden[j],br.orden[i]];
  }
  br.boton=sitios(g.w,br.G,dado(br.sem+682),1,2,20,[...br.globos,...br.ruletas])[0];
  const b=br.boton;if(!b)return;
  b.m=new THREE.Group();b.m.position.set(b.x,b.y,b.z);g.w.scene.add(b.m);
  for(const [radio,alto,y,color] of [[1.45,.8,.35,0x263344],[1.32,.16,.83,0xffbb27],[1.12,.46,1.1,0xff1616]]){
    const pieza=new THREE.Mesh(new THREE.CylinderGeometry(radio,radio,alto,32),new THREE.MeshStandardMaterial({color,emissive:y>1?0x990000:0}));
    pieza.position.y=y;b.m.add(pieza);b.tapa=pieza;
  }
  b.caja={x0:b.x-1.2,x1:b.x+1.2,z0:b.z-1.2,z1:b.z+1.2,y0:b.y-.2,y1:b.y+1.25,m:'metal'};g.w.pon(b.caja);
}
export function junto(g,p){
  const b=g.br.boton;
  return b&&p.alive&&!p.veh&&!p.fase&&!p.cae&&p.pos.distanceTo(b.m.position)<3.6;
}
export function pulsa(g,p){
  const br=g.br,b=br.boton;
  if(!junto(g,p)||b.fin>br.t)return;
  if(g.net&&!net.host){net.manda({t:'bcaos'});return;}
  const lista=Object.keys(reglas).filter(k=>k!==br.regla);
  const k=lista[Math.floor(Math.random()*lista.length)];
  sorpresa(g,k);if(g.net)net.manda({t:'bsorpresa',k});
}
export function sorpresa(g,k){
  if(!Object.hasOwn(reglas,k)||!g.br.boton)return;
  g.br.boton.fin=g.br.t+60;g.br.extra=k;
}
function inicia(g,k){
  const br=g.br,manda=!g.net||net.host;
  br.regla=k;br.proxima=br.t+3;
  g.ui.toast('Caos absoluto · '+reglas[k]);
  if(k==='rpg')for(const e of g.ents){
    if(!e.alive||e.aj||e.rem||!e.inv||e.cae||e.especialBR||e.zombiBR)continue;
    const a=e.inv.armas;
    if(a[0]&&a[0].id!=='rpg')BR.dejaCaja(g,e.pos,[{k:'arma',a:a[0]}],'Arma anterior','#594f36',null);
    a[0]=armaNueva('rpg',1);mete(e.inv,'cohete',8);
    if(e.player){e.slot=0;g.equip(true);}else{e.rpg=true;e.manoI=0;g.brVisteBot(e);}
  }
  if(!manda)return;
  if(k==='taxi'||k==='carga')for(let i=0;i<(k==='taxi'?10:4);i++)Eventos.lanza(g,k);
  if(k==='cambio'){
    const vivos=g.ents.filter(e=>e.alive&&!e.zbr&&!e.fase&&!e.veh&&!e.cae&&!e.preso&&!e.tiro&&!e.globo);
    const posiciones=vivos.map(e=>e.pos.toArray());
    vivos.forEach((e,i)=>{
      const pos=posiciones[(i+1)%vivos.length];
      if(e.rem)net.manda({t:'bsalto',pos});else{e.pos.fromArray(pos);e.vel.set(0,0,0);}
    });
  }
  if(k==='muertos')for(const e of g.ents){
    if(!e.brb||e.alive||e.aj||e.especialBR)continue;
    const q=br.zona.meta(),a=e.ni*2.4,x=q.x+Math.sin(a)*q.r*.5,z=q.z+Math.cos(a)*q.r*.5;
    BR.regresa(g,e,x,z);e.zombiBR=true;e.name='Retornado';e.hp=e.max=65;
  }
  if(k==='tanque')for(const equipo of br.equipos){
    const e=equipo.m.find(e=>e.alive&&!e.fase);if(!e)continue;
    for(let i=0;i<24;i++){
      const x=e.pos.x+Math.sin(i)*18,z=e.pos.z+Math.cos(i)*18,y=g.w.h(x,z);
      if(y>1&&g.w.free(x,y+.2,z,5,4)){blindado(g,x,z);break;}
    }
  }
}
export function caos(g){
  const br=g.br,b=br.boton;
  if(b)b.tapa.position.y=b.fin>br.t?.87:1.1;
  if(!br.caos&&!br.extra)return;
  if(br.caos&&br.t<40&&!br.extra)return;
  const turno=Math.floor(Math.max(0,br.t-40)/60);
  if(br.caos&&br.t>=40&&br.turno!==turno){br.turno=turno;br.extra=null;inicia(g,br.orden[turno%br.orden.length]);}
  if(br.extra&&br.regla!==br.extra)inicia(g,br.extra);
  if(br.extra&&br.t>=b.fin){br.extra=null;br.regla=null;}
  const k=br.regla;
  g.w.lunar=k==='luna';
  if(k==='mini'||br.mini){
    br.mini=k==='mini';
    for(const e of g.ents){
      if(e.z)continue;
      e.escalaBR=br.mini?.55:1;e.ch?.root.scale.setScalar(e.escalaBR);
    }
  }
  if(k==='lluvia'&&br.t>=br.proxima&&(!g.net||net.host)){
    br.proxima=br.t+4;
    for(const e of g.ents.filter(e=>e.alive&&!e.fase&&(e.player||e.rem))){
      for(let i=0;i<5;i++){
        const a=Math.random()*6.28,m=fragModel(),p=e.pos.clone();p.y+=12;p.x+=Math.cos(a)*7;p.z+=Math.sin(a)*7;
        m.position.copy(p);g.w.scene.add(m);g.lanza({m,p,v:new THREE.Vector3(),by:g.p,t:2.7,s:{name:'Lluvia',dmg:75}});
      }
    }
  }
}
