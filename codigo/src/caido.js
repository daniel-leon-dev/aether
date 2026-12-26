// Caer sin morir, jugando entre dos: te quedas en el suelo con una pistola hasta que tu compañero te levanta.
// Si se acaba el tiempo, o si cae el tambien, mueres. Los zombis no hacen caso a quien esta en el suelo.
import {WEAPONS} from './weapons.js';
import {net} from './duelo.js';
import {sfx} from './audio.js';
import {Z,reserva} from './zombis.js';
export const AGUANTA=40;
const $=q=>document.querySelector(q),enPie=e=>e&&e.alive&&!e.caido;
export const Ca={
  limpia(g){g.p.caido=0;g.p.antes=null;if(g.riv)g.riv.caido=g.riv.salva=false;},
  // en el suelo solo se arrastra, apunta, dispara y recarga
  teclas(K){const o={KeyC:true};for(const k of['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','M1','M2','KeyR'])o[k]=K[k];return o;},
  // true si en vez de morir se queda en el suelo
  cae(g,p){if(!g.net||!p.player||p.caido||!enPie(g.riv))return false;const z=g.z;
    Object.assign(p,{caido:AGUANTA,hp:1,prot:1,reload:0,melee:0,toss:0,nq:0,slide:0,sprint:false,ads:0,qm:0,cu:null});z.rev=0;
    p.antes={eq:[...z.eq],am:[...p.am],slot:p.slot};const i=z.eq.findIndex(id=>WEAPONS[id].cls==='pistolas'),id=i<0?'p19':z.eq[i];
    z.eq=[id];p.slot=0;p.am=[i<0?null:p.am[i]];if(!p.am[0]){const s=g.est(id);p.am=[{n:s.mag,r:reserva(s)}];}g.equip();g.ui.ammo(p);g.setThird(g.third);sfx.hurt();g.ui.toast('¡Has caído! Aguanta hasta que te levanten');return true;},
  // devuelve las armas que llevaba
  armas(g){const p=g.p,a=p.antes;if(!a)return;g.z.eq=a.eq;p.am=a.am;p.slot=a.slot;p.antes=null;g.equip();g.ui.ammo(p);},
  sube(g,entero){const p=g.p;if(!p.caido)return;this.armas(g);p.caido=0;p.hp=entero?p.max:p.max*.5;p.prot=2.5;p.lastHit=g.t;sfx.charge();g.ui.toast(entero?'En pie: ronda superada':'Tu compañero te ha levantado');if(!net.host)net.manda({t:'zv'});else Z.aparta(g,p);},
  muere(g){const p=g.p;this.armas(g);p.caido=0;p.prot=0;g.kill(p,p,false,p.pos,{name:'Desangrado'});const d=$('#dead');d.querySelector('small').textContent='Has muerto';d.querySelector('b').textContent='No han llegado a tiempo';d.querySelector('em').textContent='';},
  texto(g){const p=g.p;return[g.riv.salva?'Te están levantando…':`En el suelo · ${Math.ceil(p.caido)} s · dispara mientras llegan`,0];},
  paso(g,dt){const p=g.p,R=g.riv;if(!g.net||g.state!=='play')return;
    if(g.z.historia?.arena)g.z.txt=null;if(p.caido){g.z.cerca=null;g.z.txt=this.texto(g);p.hp=1;p.prot=1;if(!R.salva)p.caido=Math.max(.001,p.caido-dt);const a=Math.ceil(p.caido);if(a!==this.lat&&a<=10)sfx.beep(false);this.lat=a;
      this.solo=enPie(R)?0:(this.solo||0)+dt;if(p.caido<=.001||this.solo>.6){this.solo=0;this.muere(g);}}
    // el nombre del compañero avisa en rojo mientras esta en el suelo
    const t=g.ui.tg.find(([e])=>e===R);if(t){const c=!!(R.alive&&R.caido);if(t[1].dataset.c!==String(c)){t[1].dataset.c=c;t[1].textContent=c?`¡${R.name} ha caído! Levántale`:R.name;t[1].style.color=c?'#ff7a66':'';if(c){sfx.beep(true);g.ui.toast(R.name+' ha caído · ve a levantarle');}}}}
};
