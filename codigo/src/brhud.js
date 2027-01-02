import {reglas,junto as juntoBoton} from './brcaos.js';
import {leyenda} from './brleyenda.js';
import {companeros,zoomMapa} from './brmapa.js';
import {mejora,comparar} from './saqueo.js';
import {Puertas} from './aberturas.js';
import {icono} from './iconos-br.js';
// Pantalla de la Batalla real: brujula, vivos, zona, escuadra, protecciones, avisos de la tecla F,
// minimapa con el norte arriba, mapa grande (M) e inventario (Tab).
import {THREE,clamp} from './util.js';
import {WEAPONS} from './weapons.js';
import {S} from './save.js';
import {net} from './duelo.js';
import {sfx} from './audio.js';
import {plano} from './isla.js';
import {BR,REANIMA} from './br.js';
import {TORRE,activa} from './brtorres.js';
import {FUERTE} from './brfuertes.js';
import {Locuras} from './brlocuras.js';
import {Tanques} from './brtanque.js';
import {Excavadoras} from './brexcavadora.js';
import {Tren} from './brtren.js';
import {Zombis} from './brzombis.js';
import {Canones} from './brcanon.js';
import {Faro} from './brfaro.js';
import {Ovni} from './brovni.js';
import {Estampida} from './brestampida.js';
import {Volcan} from './brvolcan.js';
import {Guerra,GUERRA} from './guerra.js';
import {OBJ,MUN,CALIBRE,ACC,PROT,admite,hay,peso,capacidad,nombreArma,tipoMunicion,nombreObjeto,textoObjeto,accNombre} from './botin.js';
const $=q=>document.querySelector(q),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const mmss=t=>{t=Math.max(0,Math.ceil(t));return(t/60|0)+':'+String(t%60).padStart(2,'0');};
const aBordo=g=>g.ents.reduce((n,e)=>e.alive&&!e.fuera&&e.fase==='avion'?n+1:n,0);
function sentido(x,a,b,c,d,color){
  const largo=Math.hypot(c-a,d-b);
  x.save();x.translate(a,b);x.rotate(Math.atan2(d-b,c-a));
  x.strokeStyle='#101926';x.lineWidth=2;x.fillStyle=color;
  for(let i=32;i<largo;i+=68){
    x.beginPath();x.moveTo(i+8,0);x.lineTo(i-6,7);x.lineTo(i-3,0);x.lineTo(i-6,-7);
    x.closePath();x.stroke();x.fill();
  }
  x.restore();
}
function marcaAliada(br,x,P,r){
  if(!br.marcaAliada)return;
  const [a,b]=P(br.marcaAliada.x,br.marcaAliada.z);
  x.save();x.translate(a,b);x.rotate(Math.PI/4);
  x.lineWidth=2;x.strokeStyle='#071425';x.fillStyle='#67dfff';
  x.fillRect(-r,-r,r*2,r*2);x.strokeRect(-r,-r,r*2,r*2);x.restore();
}
const RUMBO=['N','NE','E','SE','S','SO','O','NO'];
const ORDEN=['venda','botiquin','kit','bebida','analgesico','adrenalina','granada','humo','cegadora','molotov','gasolina'];
const V1=new THREE.Vector3();
export const BRH={
  start(g){const br=g.br;$('#br')?.remove();$('#hud').classList.add('br');
    $('#hud').insertAdjacentHTML('beforeend',`<div id="br">

      <div id="brc" aria-hidden="true"><div class="cinta"></div><strong hidden></strong><strong class="aliada" hidden></strong><i></i><b></b></div>
      <div id="brv"><span><b>100</b>vivos</span><span><b>0</b>bajas</span></div>
      <div id="brz"></div><div id="brq"></div><div id="brp"></div><div id="bra"></div>
      <div id="brf"></div><div id="brb" hidden><span></span><div class="bar"><i></i></div></div>
      <div id="brmapa" hidden><div class="hoja"><canvas width="900" height="900"></canvas><aside tabindex="0" aria-label="Leyenda del mapa">
        <header><h2>Isla Ceniza</h2><p class="note">Clic para poner o quitar marca · Rueda para acercar · M o Esc para cerrar</p></header>
        <div class="ley">${leyenda}</div>
        <p class="note">Desde la mira, marca con el clic de rueda o el botón lateral atrás.</p></aside></div></div>
      <div id="brinv" hidden></div><div id="brfin" hidden></div></div>`);
    // la cinta de la brujula: 1080 grados para que nunca se acabe
    let h='';for(let a=0;a<1080;a+=15){const n=a%360;h+=`<span style="left:${a*4}px" class="${n%45?'':'m'}">${n%45?n%90?'':'':RUMBO[n/45]}${n%45?'<i></i>':''}</span>`;}$('#brc .cinta').innerHTML=h;
    // El fondo es fijo. Los jugadores, las marcas y la zona se pintan aparte.
    const clave=br.G.seed+'|'+br.km;
    if(this.fondoIsla?.clave!==clave)this.fondoIsla={clave,img:plano(br.G,(br.km===2?1024:br.km===4?1024:1536))};
    br.img=this.fondoIsla.img;br.imgK=br.img.width/br.G.S;br.zoom=1;br.centro=null;
    const mapa=$('#brmapa canvas');mapa.addEventListener('click',e=>this.marca(g,e));
    $('#brmapa').addEventListener('wheel',e=>{
      e.stopPropagation();
      if(e.target!==mapa)return;
      e.preventDefault();
      if(!e.deltaY||!br.vista)return;
      const r=mapa.getBoundingClientRect(),unidad=e.deltaMode===1?32:e.deltaMode===2?r.height:1;
      zoomMapa(br,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height,e.deltaY*unidad);
      this.pintaMapa(g);
    },{passive:false});
    // se actua al pulsar (no al soltar): si la mochila se redibujaba entre pulsar y soltar, el clic se perdia
    const M=$('#brinv');M.addEventListener('pointerdown',e=>{this.pulsa=true;if(e.button===2){const b=e.target.closest('[data-t]');if(b){BR.accion(g,'tira',b.dataset.t);sfx.ui(1);this.inv(g,true);}return;}if(e.button!==0)return;const b=e.target.closest('[data-q]');if(b){this.pulsado=performance.now();actua(b);}});
    this.suelta??=()=>{this.pulsa=false;};
    addEventListener('pointerup',this.suelta);
    M.addEventListener('click',e=>{if(performance.now()-(this.pulsado||0)<1500&&e.detail>0)return;const b=e.target.closest('[data-q]');if(b)actua(b);});// con teclado (Enter) llega solo el click
    const actua=b=>{
      if(b.dataset.q==='cerrar'){this.cierra(g);return;}
      if(b.dataset.q==='mejorar'){
        const caja=BR.cajaCerca(g);
        if(caja&&!g.p.cae&&!g.p.veh&&!g.p.fase)BR.saquea(g,caja);
      }else BR.accion(g,b.dataset.q,b.dataset.v);sfx.ui(1);this.inv(g,true);};
    M.addEventListener('contextmenu',e=>e.preventDefault());
    $('#brfin').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b)return;if(b.dataset.f==='mira'){$('#brfin').hidden=true;br.mirando=true;}});
    this.c={};},
  limpia(){$('#br')?.remove();$('#hud').classList.remove('br');},
  pin(g,nodo,m,quien){
    if(!m){nodo.hidden=true;return;}
    V1.set(m.x,m.y,m.z);
    const metros=Math.round(V1.distanceTo(g.p.pos));
    V1.project(g.cam);
    if(!(Math.abs(V1.x)<1&&Math.abs(V1.y)<1&&Math.abs(V1.z)<1)){nodo.hidden=true;return;}
    nodo.hidden=false;
    nodo.style.left=(50+50*V1.x)+'%';
    nodo.style.top=(50-50*V1.y)+'%';
    const texto=quien+' · '+metros+' m';
    if(nodo.textContent!==texto)nodo.textContent=texto;
  },
  indicaMarca(pin,marca,pos,deg,simbolo){
    pin.hidden=!marca;
    if(!marca)return;
    const rumbo=Math.atan2(marca.x-pos.x,pos.z-marca.z)*180/Math.PI;
    const delta=(rumbo-deg+900)%360-180;
    const limite=pin.parentNode.clientWidth*.32;
    pin.style.transform=`translateX(${clamp(delta*4,-limite,limite)}px)`;
    const signo=Math.abs(delta*4)<=limite?simbolo:delta<0?'◀':'▶';
    if(pin.textContent!==signo)pin.textContent=signo;
  },
  // ---------- cada fotograma (desde ui.frame) ----------
  update(g,dt){const br=g.br,p=g.p,C=this.c;if(!C)return;const set=(k,v,f)=>{if(C[k]!==v){C[k]=v;f(v);}};
    // brujula
    const deg=((-p.yaw*180/Math.PI)%360+360)%360;$('#brc .cinta').style.transform=`translateX(${-(deg+360)*4}px)`;set('rumbo',Math.round(deg),v=>$('#brc b').textContent=v+'°');
    this.indicaMarca($('#brc strong'),br.marca,p.pos,deg,'▼');
    this.indicaMarca($('#brc .aliada'),br.marcaAliada,p.pos,deg,'◆');
    // vivos y bajas
    const vivos=g.ents.filter(e=>e.alive&&!e.fuera).length;set('vivos',vivos,v=>$('#brv span b').textContent=v);set('bajas',p.k,v=>$('#brv span:last-child b').textContent=v);
    // zona
    if(br.gue){const h=Guerra.hud(g);set('gue',h,v=>{$('#brz').innerHTML=v;$('#br').classList.add('gue');});}
    const z=br.gue?null:br.zona;if(z){const fuera=!z.dentro(p.pos.x,p.pos.z),d=Math.max(0,Math.hypot(p.pos.x-z.meta().x,p.pos.z-z.meta().z)-z.meta().r);
      const txt=z.modo==='antes'?`Zona en ${mmss(z.t)}`:z.modo==='espera'?`Cierra en ${mmss(z.t)}`:z.modo==='cierre'?`Cerrándose · ${mmss(z.t)}`:'Zona final';
      const meta=z.meta(),angulo=Math.atan2(meta.x-p.pos.x,p.pos.z-meta.z)*180/Math.PI-deg;
      const flecha=d>1?'↑↗→↘↓↙←↖'[(Math.round(angulo/45)+16)%8]:'';
      set('zt',txt+flecha+'|'+(d>1?Math.round(d):0)+'|'+fuera,()=>{$('#brz').innerHTML=`<b class="${z.modo==='cierre'?'cierra':''}">${txt}</b>${d>1&&z.modo!=='antes'?`<span class="${fuera?'fuera':''}">${flecha} ${fuera?'Fuera':'A la zona'} · ${d<1000?d.toFixed(0)+' m':(d/1000).toFixed(1).replace('.',',')+' km'}</span>`:''}`;});
      set('fz',fuera&&p.alive&&!p.fase,v=>$('#hud').classList.toggle('fuera',v));}
    // escuadra
    const q=br.equipos[p.team];if(q&&q.m.length>1){set('esc',q.m.map(e=>e.name+(e.alive?Math.ceil(e.hp)+(e.cae?'c':''):'x')+(e.veh?'v':'')).join('|'),()=>{$('#brq').innerHTML=q.m.map((e,i)=>`<div class="${e===p?'yo ':''}${!e.alive?'muerto':e.cae?'cae':''}"><span>${i+1}</span><b>${esc(e.name)}</b><div class="bar"><i style="transform:scaleX(${e.alive?e.hp/100:0})"></i></div></div>`).join('');});}
    // protecciones e impulso
    const inv=p.inv;set('prot',[p.regreso?1:0,inv.casco?.lv,inv.casco?Math.ceil(inv.casco.dur):0,inv.chaleco?.lv,inv.chaleco?Math.ceil(inv.chaleco.dur):0,inv.mochila,Math.ceil(inv.imp)].join(),()=>{
      const k=(n,o,t)=>o?`<span title="${n}"><b>${n} ${o.lv}</b><i style="--q:${o.dur/PROT[t][o.lv-1][1]}"></i></span>`:'';
      $('#brp').innerHTML=k('Casco',inv.casco,'casco')+k('Chaleco',inv.chaleco,'chaleco')+(inv.mochila?`<span><b>Mochila ${inv.mochila}</b></span>`:'')+(inv.imp>0?`<span class="imp"><b>Impulso</b><i style="--q:${inv.imp/100}"></i></span>`:'')+(p.regreso?'<span class="regreso" title="Si te eliminan, vuelves en paracaídas"><b>Regreso listo</b></span>':'');});
    // avion y altura
    let alt='';if(p.fase==='avion')alt=`<b>${aBordo(g)} a bordo</b>${br.aviso||'Pulsa F para saltar'} · ${mmss(Math.max(0,br.avion.dur-br.avion.t))}`;else if(p.fase==='caida'||p.fase==='para'){const h=p.pos.y-g.w.suelo(p.pos.x,p.pos.y,p.pos.z);alt=`<b>${Math.round(h)} m</b>${Math.round(-p.vel.y*3.6)} km/h${p.fase==='caida'?' · W: picar · mira abajo para caer más rápido':''}`;}else if(p.veh){alt=`<b>${Math.round(Math.abs(p.veh.v)*3.6)} km/h</b>${p.veh.T.n}${!p.veh.T.agua&&p.veh.v>.1?" · D"+p.veh.marcha:""}${p.veh.v<-.1?" · R":p.veh.frenando?" · FRENO":p.veh.in.turbo&&p.veh.in.th>0&&p.veh.gas>0?" · TURBO":""} · vida ${Math.ceil(p.veh.hp/p.veh.T.hp*100)} % · gasolina ${Math.ceil(p.veh.gas)} %`;}
    if(br.caos&&br.t<40&&!br.regla)alt+='<b>Caos absoluto · '+Math.ceil(40-br.t)+' s</b>';
    if(br.regla)alt+='<b>'+reglas[br.regla]+' · '+Math.ceil(br.extra?br.boton.fin-br.t:60-(br.t-40)%60)+' s</b>';
    if(p.veh?.ard>0)alt=`<b style="color:#ff714d">⚠ Explosión en ${Math.ceil(p.veh.ard)} s</b><kbd>F</kbd> Sal y aléjate`;
    set('alt',alt,v=>{$('#bra').innerHTML=v;$('#bra').style.display=v?'':'none';});
    // aviso de la F y barra de progreso
    set('f',this.aviso(g),v=>{$('#brf').innerHTML=v;$('#brf').style.display=v?'':'none';});
    const pr=this.progreso(g);set('pb',pr?pr[0]+'|'+pr[1].toFixed(2):'',v=>{const b=$('#brb');b.hidden=!v;if(!v)return;b.querySelector('span').textContent=pr[0];b.querySelector('i').style.transform=`scaleX(${pr[1]})`;});
    // minimapa
    this.mt=(this.mt||0)+dt;if(this.mt>.05){this.mt=0;this.mini(g);}
    if(!$('#brmapa').hidden){this.mmt=(this.mmt||0)+dt;if(this.mmt>.2){this.mmt=0;this.pintaMapa(g);}}
    if(!$('#brinv').hidden){this.it=(this.it||0)+dt;if(this.it>.25){this.it=0;this.inv(g);}}
    // nombres de la escuadra encima de la cabeza
    this.etiquetas(g);},
  aviso(g){const p=g.p,br=g.br;if(!p.alive||g.state!=='play')return'';
    if(p.fase==='avion')return BR.sobreMapa(g,br.avion.pos)?'<kbd>F</kbd>Saltar':'';
    if(p.fase==='caida')return p.caidaT>1.5?'<kbd>F</kbd>Abrir el paracaídas':'';if(p.fase)return'';
    if(p.veh?.T.aire&&p.asi===0)return '<kbd>T</kbd>'+(br.exterior?'Cabina':'Vista exterior')+' · '+Math.max(0,Math.round(p.veh.pos.y-g.w.h(p.pos.x,p.pos.z)))+' m de altura · <kbd>F</kbd>Saltar';
    if(p.veh&&p.asi===0&&p.veh.T.excava)return Excavadoras.aviso(g,p);
    if(p.veh&&p.asi===0&&!p.veh.T.tanque)return '<kbd>H</kbd>'+(p.veh.t==='policia'?'Sirena':'Claxon')+' · <kbd>F</kbd>Bajar'+(p.veh.pinchazos?' · Pinchazos '+p.veh.pinchazos:'');
    if(p.veh)return Tanques.aviso(g,p)||'<kbd>F</kbd>Bajar';
    {const l=Locuras.aviso(g,p);if(l!=null)return l;}
    {const t=Ovni.aviso(g,p)??Estampida.aviso(g,p)??Canones.aviso(g,p)??Faro.aviso(g,p)??Tren.aviso(g,p)??Tren.avisoSubir(g,p);if(t!=null)return t;}// el tren (brtren.js)// globos y ruletas (brlocuras.js)
    if(p.tiro)return '<kbd>Espacio</kbd>Soltarte';
    if(br.entrada)return '<kbd>F</kbd>Abrir el búnker';
    if(br.bunker?.abierto&&br.bunker.puerta&&Math.hypot(p.pos.x-br.bunker.x,p.pos.z-br.bunker.z)<9)return 'Abriendo el búnker…';
    if(juntoBoton(g,p))return br.boton.fin>br.t?'Recargando · '+Math.ceil(br.boton.fin-br.t)+' s':'<kbd>F</kbd>Pulsar el botón rojo';
    if(br.montado)return '<kbd>F</kbd>Bajar · '+br.montado.n;
    if(br.atraccion)return '<kbd>F</kbd>Subir · '+br.atraccion.n;
    if(br.consola)return br.consola.id===5?'<kbd>F</kbd>Activar mutación':'<kbd>F</kbd>Desfibrilador · reanimar o curarte';
    if(br.grua)return '<kbd>F</kbd>Elevar la carga';
    if(br.mando)return '<kbd>F</kbd>Abrir todas las celdas';
    if(br.acceso)return '<kbd>F</kbd>Mantén para cruzar el túnel · '+esc(br.acceso);
    if(p.cae)return'Última oportunidad · pistola sin recarga';
    const c=BR.compaCaido(g,p);if(c)return`Mantén <kbd>F</kbd> para levantar a ${esc(c.name)}`;
    const t=BR.torreCerca(g,p);if(t)return activa(t,br.zona)?(br.torreQ?'':'Mantén <kbd>F</kbd> para activar la torre de radio'):t.usada?'Torre de radio ya usada':'Las torres de radio están apagadas';
    const fu=BR.fuerteCerca(g,p);if(fu&&!fu.abierta)return br.fuerteQ?'':'Mantén <kbd>F</kbd> para forzar la caja fuerte · suena una alarma';
    const ti=BR.tiroCerca(g,p);if(ti)return`<kbd>F</kbd>${ti.T.tipo==='cuerda'?(ti.dir>0?'Subir por la cuerda':'Bajar por la cuerda'):'Engancharte a la tirolina'}`;
    const caja=BR.cajaCerca(g);
    if(caja)return `<kbd>F</kbd>Mejorar equipo · <kbd>Tab</kbd> Revisar`;
    const o=BR.mirado(g),v=BR.vehiculoCerca(g,p),pu=Puertas.mirada(g);
    if(pu&&!v&&(!o||pu.dm<Math.hypot(o.x-p.pos.x,o.z-p.pos.z)))return`<kbd>F</kbd>${pu.ab?'Cerrar':'Abrir'} la puerta`;
    if(v&&(!o||Math.hypot(o.x-p.pos.x,o.z-p.pos.z)>1.4))return`<kbd>F</kbd>Subir · ${v.T.n}`;
    if(o)return`<kbd>F</kbd>${esc(textoObjeto(o))}`;if(v)return`<kbd>F</kbd>Subir · ${v.T.n}`;return'';},
  progreso(g){const p=g.p,br=g.br;{const t=Tren.progreso(g)||Faro.progreso(g);if(t)return t;}if(br.viaje)return['Túnel · '+br.acceso,br.viaje/4];if(br.fuerteQ)return[`Forzando la caja fuerte · ${Math.max(0,FUERTE.abrir-br.fuerteT).toFixed(1).replace('.',',')} s`,clamp(br.fuerteT/FUERTE.abrir,0,1)];if(br.torreQ)return[`Activando la torre de radio · ${Math.max(0,TORRE.activar-br.torreT).toFixed(1).replace('.',',')} s`,clamp(br.torreT/TORRE.activar,0,1)];if(p.cura){const o=OBJ[p.cura.k];return[`${o.n} · ${Math.max(0,p.cura.dur-p.cura.t).toFixed(1).replace('.',',')} s`,clamp(p.cura.t/p.cura.dur,0,1)];}
    if(br.reanima>0)return['Levantando',br.reanima/REANIMA];if(p.cae)return[p.salva?'Te están reanimando':'Te desangras',clamp(p.hp/100,0,1)];return null;},
  etiquetas(g){const p=g.p,br=g.br,W=innerWidth,H=innerHeight;let T=this.tg;if(!T){T=this.tg=new Map();}
    for(const e of br.equipos[p.team]?.m||[]){if(e===p)continue;let b=T.get(e);if(!b){b=document.createElement('b');b.className='brtag';b.textContent=e.name;$('#br').append(b);T.set(e,b);}
      V1.set(e.pos.x,e.pos.y+(e.cae?.9:2.1),e.pos.z).project(g.cam);const on=!br.libre&&e.alive&&!e.fase&&V1.z<1&&Math.abs(V1.x)<1&&Math.abs(V1.y)<1;b.style.display=on?'':'none';if(on){b.classList.toggle('cae',!!e.cae);b.style.transform=`translate(${(V1.x+1)/2*W|0}px,${(1-V1.y)/2*H|0}px) translate(-50%,-100%)`;}}},
  // ---------- minimapa: norte arriba, 440 m de lado ----------
  mini(g){const br=g.br,p=g.p,c=$('#mini canvas'),x=c.getContext('2d'),R=220,k=br.imgK,s=190/(R*2),G=br.G,o=p.alive?p.pos:g.cam.position;
    x.setTransform(1,0,0,1,0,0);x.fillStyle='#1a3a4a';x.fillRect(0,0,190,190);x.imageSmoothingEnabled=true;
    x.drawImage(br.img,(o.x-R+G.half)*k,(o.z-R+G.half)*k,R*2*k,R*2*k,0,0,190,190);
    const P=(X,Z)=>[(X-o.x+R)*s,(Z-o.z+R)*s];this.zonas(g,x,P,s,1.5);
    // escuadra y suministros
    for(const e of br.equipos[p.team]?.m||[])if(e!==p&&e.alive&&!e.fase){const[a,b]=P(e.pos.x,e.pos.z);x.fillStyle=e.cae?'#ff6b57':'#8cbcff';x.beginPath();x.arc(a,b,4,0,7);x.fill();}
    marcaAliada(br,x,P,4);
    if(br.marca){const[a,b]=P(br.marca.x,br.marca.z);x.fillStyle='#f0b45a';x.beginPath();x.moveTo(a,b);x.lineTo(a-4,b-9);x.lineTo(a+4,b-9);x.fill();}
    // a quien dispara cerca se le ve un momento
    for(const e of g.ents)if(e!==p&&e.alive&&g.enemies(p,e)&&g.t-(e.loud??-9)<1.4&&!e.st?.sup){const[a,b]=P(e.pos.x,e.pos.z);if(a<0||b<0||a>190||b>190)continue;x.fillStyle='#ff6b5799';x.beginPath();x.arc(a,b,5,0,7);x.fill();}
    if(p.alive){x.save();x.translate(95,95);x.rotate(-p.yaw);x.fillStyle='#fff';x.beginPath();x.moveTo(0,-8);x.lineTo(5.5,6);x.lineTo(0,3);x.lineTo(-5.5,6);x.fill();x.restore();}
    x.fillStyle='#eef2fa';x.font='700 13px "Saira Condensed",sans-serif';x.textAlign='center';x.fillText('N',95,13);},
  // circulos de la zona, zona roja, suministros y avion
  zonas(g,x,P,s,lw){const br=g.br,z=br.zona;
    // Guerra: las zonas A-E con el color de quien las tiene y las dos bases
    if(br.gue){const yo=g.p.team===1?1:0,r=lw>1.5?11:8;x.save();x.textAlign='center';x.textBaseline='middle';x.font=`bold ${r+2}px sans-serif`;
      br.gue.base.forEach((b,i)=>{const[a,c]=P(b.x,b.z);x.fillStyle=i===yo?'#3d8bff':'#ff4b3a';x.fillRect(a-r,c-r,r*2,r*2);x.fillStyle='#fff';x.fillText('★',a,c+1);});
      for(const q of br.gue.z){const[a,c]=P(q.x,q.z),col=q.dueno<0?'#e8e8e8':q.dueno===yo?'#3d8bff':'#ff4b3a';x.fillStyle='#0a0e14cc';x.strokeStyle=col;x.lineWidth=2.5;x.beginPath();x.arc(a,c,r,0,7);x.fill();x.stroke();x.fillStyle=col;x.fillText(q.n,a,c+1);}
      x.restore();return;}
    for(const sitio of br.G.pueblos){
      if(!['terminal','radar'].includes(sitio.esp))continue;
      const [a,b]=P(sitio.x,sitio.z);
      x.save();x.fillStyle='#ffae372a';x.strokeStyle='#ffce79';x.lineWidth=lw;
      x.beginPath();x.arc(a,b,78*s,0,Math.PI*2);x.fill();x.stroke();
      x.textAlign='center';x.fillStyle='#ffce79';x.font='bold 17px sans-serif';x.fillText('★',a,b+9);x.restore();
    }
    // torres de radio: azules si aun sirven
    for(const t of br.torres||[]){const[a,b]=P(t.x,t.z),on=activa(t,z),r=lw>1.5?9:6;x.save();x.translate(a,b);x.strokeStyle=on?'#67dfff':'#7d8794';x.fillStyle=on?'#0b2a3add':'#1b2028cc';x.lineWidth=1.5;
      x.beginPath();x.arc(0,0,r,0,7);x.fill();x.stroke();x.beginPath();x.moveTo(-r*.42,r*.55);x.lineTo(0,-r*.55);x.lineTo(r*.42,r*.55);x.moveTo(-r*.24,r*.05);x.lineTo(r*.24,r*.05);x.stroke();x.restore();}
    // tirolinas: líneas amarillas; cajas fuertes: doradas si siguen cerradas
    x.save();x.strokeStyle='#f2b21bcc';x.lineWidth=lw>1.5?2:1.4;for(const T of br.tiros||[]){if(T.tipo!=='tiro')continue;const[a,b]=P(T.A.x,T.A.z),[c,d]=P(T.B.x,T.B.z);x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke();}x.restore();
    for(const f of br.fuertes||[]){const[a,b]=P(f.x,f.z),r=lw>1.5?6:4;x.save();x.translate(a,b);x.fillStyle=f.abierta?'#4a4f57':'#e9b949';x.strokeStyle=f.abierta?'#7d8794':'#1d1a12';x.lineWidth=1.2;x.fillRect(-r,-r,r*2,r*2);x.strokeRect(-r,-r,r*2,r*2);
      x.beginPath();x.arc(0,0,r*.45,0,7);x.stroke();x.restore();}
    if(br.boton){const [a,b]=P(br.boton.x,br.boton.z);x.save();x.fillStyle='#ff1616';x.strokeStyle='#ffbb27';x.lineWidth=3;x.beginPath();x.arc(a,b,8,0,7);x.fill();x.stroke();x.restore();}
    for(const puente of br.G.puentes||[])if(puente.roto){
      const [a,b]=P(puente.x,puente.z);x.save();x.fillStyle='#ff5343';x.font='bold 20px sans-serif';x.textAlign='center';x.fillText('×',a,b+6);x.restore();
    }
    Tren.mapa(g,x,P,lw);Excavadoras.mapa(g,x,P,lw);Zombis.mapa(g,x,P,lw);Canones.mapa(g,x,P,lw);Faro.mapa(g,x,P,lw);Estampida.mapa(g,x,P,lw);Volcan.mapa(g,x,P,lw);Ovni.mapa(g,x,P,lw);Locuras.mapa(g,x,P,lw);
    // búnker (verde si está abierto), helicópteros libres, el Loco del RPG y la ruta del avión de carga
    const bk=br.bunker;if(bk){const[a,b]=P(bk.x,bk.z),r=lw>1.5?8:5;x.save();x.translate(a,b);x.fillStyle=bk.abierto?'#3cff6a':'#5a6068';x.strokeStyle='#11161c';x.lineWidth=1.5;x.beginPath();x.moveTo(-r,r*.6);x.lineTo(-r,0);x.arc(0,0,r,Math.PI,0);x.lineTo(r,r*.6);x.closePath();x.fill();x.stroke();x.fillStyle='#11161c';x.fillRect(-r*.3,-r*.1,r*.6,r*.7);x.restore();}
    for(const v of br.veh){if(!v.T.aire||v.roto)continue;const[a,b]=P(v.pos.x,v.pos.z),r=lw>1.5?8:5.5;x.save();x.fillStyle='#1b2433dd';x.strokeStyle='#9fd8ff';x.lineWidth=1.4;x.beginPath();x.arc(a,b,r,0,7);x.fill();x.stroke();x.fillStyle='#9fd8ff';x.font=`bold ${lw>1.5?11:8}px sans-serif`;x.textAlign='center';x.fillText('H',a,b+(lw>1.5?4:3));x.restore();}
    for(const A of br.ev?.aviones||[]){const[a,b]=P(A.x-A.dx*1500,A.z-A.dz*1500),[c,d]=P(A.x+A.dx*1500,A.z+A.dz*1500),[e,f]=P(A.m.position.x,A.m.position.z);x.save();x.strokeStyle='#ffae37cc';x.setLineDash([5,5]);x.lineWidth=lw;x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke();x.setLineDash([]);sentido(x,a,b,c,d,'#ffae37');x.fillStyle='#ffae37';x.beginPath();x.arc(e,f,4,0,7);x.fill();x.restore();}
    const lo=br.ev?.loco;if(lo?.alive){const[a,b]=P(lo.pos.x,lo.pos.z),r=lw>1.5?8:6;x.save();x.fillStyle='#ff3b2f';x.strokeStyle='#fff';x.lineWidth=2;x.beginPath();x.arc(a,b,r,0,7);x.fill();x.stroke();x.fillStyle='#fff';x.font=`bold ${lw>1.5?12:9}px sans-serif`;x.textAlign='center';x.fillText('RPG',a,b-r-4);x.restore();}
    if(z&&z.modo!=='antes'){const[a,b]=P(z.c.x,z.c.z);x.strokeStyle='#4f8dff';x.lineWidth=lw*1.6;x.beginPath();x.arc(a,b,z.c.r*s,0,7);x.stroke();
      // fuera de la zona, en azul (el moveTo separa el circulo del rectangulo: sin el, se unian con una linea desde la esquina
      // y quedaba una cuna sin pintar fuera y el interior del circulo teñido)
      x.save();x.fillStyle='#2a5ad855';x.beginPath();x.rect(-1e4,-1e4,3e4,3e4);x.moveTo(a+z.c.r*s,b);x.arc(a,b,z.c.r*s,0,-Math.PI*2,true);x.closePath();x.fill('evenodd');x.restore();
      if(z.n){const[c,d]=P(z.n.x,z.n.z);x.strokeStyle='#ffffff';x.lineWidth=lw;x.beginPath();x.arc(c,d,z.n.r*s,0,7);x.stroke();}}
    for(const r of z?.rojas||[]){const[a,b]=P(r.x,r.z);x.fillStyle='#ff3b2f40';x.strokeStyle='#ff5b47';x.lineWidth=lw;x.beginPath();x.arc(a,b,r.r*s,0,7);x.fill();x.stroke();}
    // camion blindado: cuadro dorado con $
    {const v=br.blindado?.v;if(v&&!v.roto){x.save();const[a,b]=P(v.pos.x,v.pos.z);x.fillStyle='#d6a93a';x.fillRect(a-7,b-7,14,14);x.strokeStyle='#fff';x.lineWidth=1.5;x.strokeRect(a-7,b-7,14,14);x.fillStyle='#2a1c05';x.font='bold 12px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('$',a,b+1);x.restore();}}
    for(const c of z?.cajas||[]){const[a,b]=P(c.x,c.z);x.fillStyle='#ff5b47';x.fillRect(a-4,b-4,8,8);x.strokeStyle='#fff';x.lineWidth=1;x.strokeRect(a-4,b-4,8,8);}
    const av=br.avion;if(av?.m&&av.t<av.dur){const[a,b]=P(av.A.x,av.A.z),[c,d]=P(av.B.x,av.B.z);x.strokeStyle='#ffffffaa';x.setLineDash([6,6]);x.lineWidth=lw;x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke();x.setLineDash([]);sentido(x,a,b,c,d,'#fff');const[e,f]=P(av.pos.x,av.pos.z);x.fillStyle='#fff';x.beginPath();x.arc(e,f,4,0,7);x.fill();
      if(lw===2){
        x.save();x.font='bold 17px sans-serif';x.textAlign='center';
        const texto=aBordo(g)+' a bordo';
        x.fillStyle='#0b101ede';x.fillRect(e-56,f-36,112,25);
        x.fillStyle='#ffce83';x.fillText(texto,e,f-18);x.restore();
      }
    }},
  // ---------- mapa grande ----------
  mapa(g){const m=$('#brmapa'),abre=m.hidden;this.cierra(g);if(!abre)return;// se abre con el mapa entero (antes se acercaba a tu escuadra); con la rueda se acerca
    g.br.zoom=1;g.br.centro=null;m.hidden=false;g.br.libre='mapa';g.keys={};document.exitPointerLock?.();this.pintaMapa(g);},
  cierra(g){const br=g.br,ab=br.libre;$('#brmapa').hidden=true;$('#brinv').hidden=true;br.libre=null;if(ab){br.cerrado=performance.now();if(g.state==='play')g.ui.app.lock();}},
  pintaMapa(g){const br=g.br,p=g.p,c=$('#brmapa canvas'),x=c.getContext('2d'),L=c.width,G=br.G,Z=br.zoom||1,cen=Z>1?br.centro||{x:p.pos.x,z:p.pos.z}:{x:0,z:0},vis=G.S/Z,s=L/vis;
    const ox=clamp(cen.x-vis/2,-G.half,G.half-vis),oz=clamp(cen.z-vis/2,-G.half,G.half-vis);br.vista={ox,oz,s,lado:vis};
    x.setTransform(1,0,0,1,0,0);x.drawImage(br.img,(ox+G.half)*br.imgK,(oz+G.half)*br.imgK,vis*br.imgK,vis*br.imgK,0,0,L,L);
    // cuadricula de 1 km con letras
    x.strokeStyle='#ffffff22';x.lineWidth=1;x.fillStyle='#ffffff88';x.font='600 14px Saira,sans-serif';for(let i=-G.half;i<=G.half;i+=1000){const u=(i-ox)*s,v=(i-oz)*s;x.beginPath();x.moveTo(u,0);x.lineTo(u,L);x.moveTo(0,v);x.lineTo(L,v);x.stroke();}
    const P=(X,Z)=>[(X-ox)*s,(Z-oz)*s];
    for(const e of br.redTunel||[]){
      const [a,b]=P(e.boca[0],e.boca[2]);
      x.textAlign='center';x.font='bold 13px sans-serif';x.lineWidth=3;x.strokeStyle='#081321';x.fillStyle='#78eaff';
      const n=e.estacion+1,label=e.local==='Estación'?'Ⓣ '+n:'Ⓣ '+n+' '+e.local;
      x.strokeText(label,a,b+17);x.fillText(label,a,b+17);
    }
    // pueblos
    x.textAlign='center';for(const t of G.pueblos){const[a,b]=P(t.x,t.z);if(a<0||b<0||a>L||b>L)continue;x.font=`${t.mil?'700':'600'} ${clamp(12+Z*2,12,20)}px "Saira Condensed",sans-serif`;x.lineWidth=3;x.strokeStyle='#0b101ecc';x.strokeText(t.nombre||t.n||'',a,b-8);x.fillStyle=t.mil?'#ffc878':'#eef2fa';x.fillText(t.nombre||t.n||'',a,b-8);}
    // lugares sueltos (castillo, repetidor, parques eolicos): mas pequeños y en cursiva
    for(const t of G.lugares||[]){const[a,b]=P(t.x,t.z);if(a<0||b<0||a>L||b>L)continue;x.font=`italic 600 ${clamp(10+Z*2,10,17)}px "Saira Condensed",sans-serif`;x.lineWidth=3;x.strokeStyle='#0b101ecc';x.strokeText(t.n,a,b-6);x.fillStyle='#d9e6c8';x.fillText(t.n,a,b-6);x.fillRect(a-1.5,b-1.5,3,3);}
   this.zonas(g,x,P,s,2);
    for(const v of br.veh)if(!v.roto&&!v.T.aire&&!v.T.tanque&&!v.T.excava&&Math.hypot(v.pos.x-p.pos.x,v.pos.z-p.pos.z)<350){const[a,b]=P(v.pos.x,v.pos.z);if(v.t==='policia'||v.t==='monster'){x.fillStyle=v.t==='policia'?'#559aff':'#ff842f';x.font='bold 15px sans-serif';x.textAlign='center';x.fillText(v.t==='policia'?'P':'M',a,b);}else if(v.T.moto){x.fillStyle=v.t==='enduro'?'#ffad52':'#59dfff';x.beginPath();x.arc(a,b,3,0,Math.PI*2);x.fill();}else{x.fillStyle='#c9d2e6';x.fillRect(a-3,b-2,6,4);}}
    marcaAliada(br,x,P,7);
    if(br.marca){const[a,b]=P(br.marca.x,br.marca.z);x.fillStyle='#f0b45a';x.beginPath();x.moveTo(a,b);x.lineTo(a-7,b-15);x.lineTo(a+7,b-15);x.fill();}
    x.font='700 16px Saira,sans-serif';x.lineWidth=4;x.strokeStyle='#09121e';
    const etiquetas=[];
    for(const e of companeros(br,p)){
      const [u,v]=P(e.pos.x,e.pos.z);if(u<0||u>L||v<0||v>L)continue;
      x.fillStyle=e.cae?'#ff6b57':'#8cbcff';x.beginPath();x.arc(u,v,8,0,7);x.stroke();x.fill();
      const a=clamp(u,95,L-95),dir=v<L/2?1:-1;
      let b=v+(dir>0?30:-17);
      while(etiquetas.some(([x,y])=>Math.abs(x-a)<185&&Math.abs(y-b)<20))b+=dir*21;
      etiquetas.push([a,b]);x.strokeText(e.name,a,b,180);x.fillText(e.name,a,b,180);
    }
    const q=p.alive&&p.fase!=='avion'?p.pos:p.fase==='avion'?br.avion.pos:g.cam.position;const[a,b]=P(q.x,q.z);x.save();x.translate(a,b);x.rotate(p.fase==='avion'?Math.atan2(br.avion.dir.x,-br.avion.dir.z):-p.yaw);x.fillStyle='#fff';x.strokeStyle='#0b101e';x.lineWidth=2;x.beginPath();x.moveTo(0,-11);x.lineTo(7.5,8);x.lineTo(0,4);x.lineTo(-7.5,8);x.closePath();x.stroke();x.fill();x.restore();},
  marca(g,e){const br=g.br,c=e.target,r=c.getBoundingClientRect(),v=br.vista;if(!v)return;const X=v.ox+(e.clientX-r.left)/r.width*c.width/v.s,Z=v.oz+(e.clientY-r.top)/r.height*c.height/v.s;
    if(br.marca&&Math.hypot(br.marca.x-X,br.marca.z-Z)<60/Math.max(1,br.zoom))br.marca=null;else br.marca={x:X,y:g.w.suelo(X,2000,Z),z:Z};sfx.ui(1);this.pintaMapa(g);},
  // ---------- inventario ----------
  inventario(g){const m=$('#brinv'),abre=m.hidden;this.cierra(g);if(!abre||!g.p.alive||g.p.fase==='avion')return;m.hidden=false;g.br.libre='inv';g.keys={};document.exitPointerLock?.();this.inv(g,true);},
  inv(g,ya){const m=$('#brinv');if(!m||m.hidden&&!ya)return;if(m.hidden)return;const p=g.p,inv=p.inv,caja=BR.cajaCerca(g);
    const cerca=BR.objetos(g);
    // con el boton pulsado no se redibuja solo (se perderia lo que estas pulsando)
    if(this.pulsa&&!ya)return;
    const firma=JSON.stringify([inv,caja?.ids,p.slot,cerca.map(o=>o.id+':'+o.n)]);if(firma===this.firma&&!ya)return;this.firma=firma;
    const label=n=>`title="${esc(n)}" aria-label="${esc(n)}"`;
    const boton=(q,v,n,contenido=icono(q))=>`<button data-q="${q}" data-v="${v}" ${label(n)}>${contenido}</button>`;
    const ficha=(k,n,nombre=nombreObjeto({k}))=>{
      const tipo=tipoMunicion(k);
      const etiqueta=tipo?`<strong>${esc(WEAPONS[k].name)}</strong><span class="calibre" style="--tinte:${MUN[CALIBRE[k]]?.c||'#efbd76'}">${tipo}</span>`:`<strong>${esc(nombre)}</strong>`;
      return icono(k)+etiqueta+(n>1?`<small>×${n}</small>`:'');
    };
    const armas=[[0,inv.armas[0]],[1,inv.armas[1]],[6,inv.pistola]];
    const equipo=armas.map(([i,a],j)=>{
      if(!a)return `<div class="vacio">${icono(i===6?'pistola':'arma')}</div>`;
      const cal=CALIBRE[a.id],n=nombreArma(a.id);
      const acc=Object.entries(a.cfg).filter(([,k])=>ACC[k]).map(([h,k])=>boton('quita',i+':'+h,'Quitar '+accNombre(k),ficha(k))).join('');
      return `<div class="equipada ${p.slot===i?'activa':''}" ${label(n)}><small>${j+1}</small>${ficha(a.id,1,n)}<b>${a.n}${cal?' / '+hay(inv,cal):''}</b>${boton('arma',i,'Soltar '+n,icono('tira'))}<div>${acc}</div></div>`;
    }).join('');
    const proteccion=['casco','chaleco','mochila'].map(k=>{
      const o=inv[k];if(!o)return `<div class="vacio">${icono(k)}<strong>${OBJ[k].n}</strong></div>`;
      const vida=o.dur!=null?`<meter value="${o.dur}" max="${PROT[k][o.lv-1][1]}"></meter>`:'';
      return boton('prot',k,'Soltar '+OBJ[k].n,ficha(k,1,OBJ[k].n)+`<small>${o.lv||o}</small>`+vida);
    }).join('');
    const objetos=Object.keys(inv.b).sort((a,b)=>ORDEN.indexOf(a)-ORDEN.indexOf(b)).map(k=>{
      const n=MUN[k]?.n||(ACC[k]?accNombre(k):OBJ[k]?.n)||k;
      const usar=['cura','impulso','raro'].includes(OBJ[k]?.t)||k==='gasolina';
      const poner=ACC[k]?armas.filter(([,a])=>a&&admite(a.id,k)).map(([i,a])=>boton('pon',k+':'+i,'Poner en '+WEAPONS[a.id].name,icono('pon')+(i===6?3:i+1))).join(''):'';
      const principal=usar?boton('usa',k,'Usar '+n,ficha(k,inv.b[k],n)):`<button ${label(n)}>${ficha(k,inv.b[k],n)}</button>`;
      return `<div class="pieza" data-t="${k}:1">${principal}<div>${poner}${boton('tira',k+':1','Soltar uno')}${inv.b[k]>1?boton('tira',k+':todo','Soltar todo',icono('todo')):''}</div></div>`;
    }).join('');
    const suelo=cerca.map(o=>({o,sube:!!mejora(inv,o)})).sort((a,b)=>b.sube-a.sube).map(({o,sube})=>{
      const estado=comparar(inv,o),nombre=nombreObjeto(o);
      const contenido=ficha(o.a?.id||o.m||o.k,o.n,nombre);
      const clase=sube?'sube':estado.startsWith('↓')?'baja':'neutral';
      return boton('coge',o.id,nombre+' · '+estado,contenido+`<i class="${clase}">${estado}</i>`);
    }).join('');
    const atajo=caja&&!p.cae&&!p.veh&&!p.fase?boton('mejorar','','Recoger mejoras','↑ Mejorar'):'';
    // al redibujar, cada columna se queda donde estaba (antes volvia arriba y la rueda parecia no hacer nada)
    const scroll=[...m.querySelectorAll('section')].map(x=>x.scrollTop);
    const html=`<section class="botin"><header ${label(caja?.n||'Cerca')}>${icono('cerca')}Botín${atajo}</header>
      <div class="rejilla">${suelo||'<div class="vacio">'+icono('cerca')+'</div>'}</div></section>
      <section class="bolsa"><header ${label('Mochila')}>${icono('mochila')}Mochila<meter value="${peso(inv)}" max="${capacidad(inv)}"></meter><small>${Math.ceil(peso(inv))} / ${capacidad(inv)}</small>${boton('cerrar','','Cerrar',icono('quita'))}</header>
      <div class="blindaje">${proteccion}</div><div class="armas">${equipo}</div>
      <div class="rejilla">${objetos||'<div class="vacio">'+icono('mochila')+'</div>'}</div></section>`;
    // si sale igual que lo que ya hay no se toca (cambiarlo borra el raton encima y hace parpadear los botones)
    if(html===this.html&&m.firstChild)return;this.html=html;m.innerHTML=html;m.querySelectorAll('section').forEach((x,k)=>{if(scroll[k])x.scrollTop=scroll[k];});},
  // ---------- municion (sustituye a ui.ammo) ----------
  ammo(ui,p){const g=ui.app.game,a=p.am[p.slot];if(!a||!p.st)return;const id=p.id,cal=CALIBRE[id],inv=p.inv;
    $('#wn').textContent=tipoMunicion(id)?nombreArma(id):p.st.name;
    $('#an b').textContent=p.slot===2?'':a.n;$('#an span').textContent=p.slot===2||!cal?'':'/ '+hay(inv,cal);$('#an').className=p.slot!==2&&a.n<=p.st.mag*.25?'lo':'';
    const tk=(k,n)=>`<span><kbd>${k}</kbd>${n}</span>`,b=inv.b;
    $('#eq').innerHTML=[[0,'1'],[1,'2'],[6,'3']].filter(([i])=>i!==p.slot&&BR.armaEn(g,i)).map(([i,k])=>tk(k,nombreArma(BR.armaEn(g,i).id))).join('')+(p.slot===2?'':tk('4','Cuchillo'))+(b.granada?tk('E',b.granada+' granada'+(b.granada>1?'s':'')):'')+(b.humo?tk('G',b.humo+' humo'):'')+(b.cegadora?tk('X',b.cegadora+' cegadora'+(b.cegadora>1?'s':'')):'')+(b.molotov?tk(b.granada?'5':'E · 5',b.molotov+' cóctel'+(b.molotov>1?'es':'')):'')
      +(b.venda||b.botiquin||b.kit?tk('6',b.bebida||b.analgesico||b.adrenalina?'Curar / beber':'Curar'):b.bebida||b.analgesico||b.adrenalina?tk('6','Beber'):'');},
  // ---------- eliminado ----------
  muerto(g,by){const br=g.br,q=br.equipos[g.p.team],siguen=q?.m.some(e=>e.alive)||g.riv?.alive;$('#dead').style.display='none';this.cierra(g);
    if(siguen)this.toastFin(g,`Eliminado por ${by&&by!==g.p?esc(by.name):'la zona'}`);},
  // eliminado con un regreso guardado: en unos segundos vuelve a caer del cielo
  regreso(g,by){$('#dead').style.display='none';this.cierra(g);const e=$('#brfin');e.hidden=false;e.className='mini';e.innerHTML=`<p>Eliminado por ${by&&by!==g.p?esc(by.name):'la zona'}</p><p class="note">La torre de radio te devuelve a la partida en unos segundos</p>`;},
  vuelve(g){const e=$('#brfin');if(e){e.hidden=true;e.innerHTML='';}$('#dead').style.display='none';},
  toastFin(g,t){const e=$('#brfin');e.hidden=false;e.className='mini';e.innerHTML=`<p>${t}</p><p class="note"><kbd>Espacio</kbd> cambiar de compañero · <kbd>T</kbd> primera o tercera persona · <kbd>Esc</kbd> salir</p>`;},
  siguiente(g){const br=g.br,p=g.p,L=g.ents.filter(e=>e.alive&&e.team===p.team&&e!==p);if(!L.length)return;const i=L.indexOf(br.mira);br.mira=L[(i+1)%L.length];},
  // resumen de la partida: al ganar, al caer tu escuadra o al acabar
  resumen(g,win,bonus){const br=g.br,p=g.p,puesto=win?1:br.puesto||BR.puestoDe(g,p.team),eqs=br.equipos.filter(q=>q.m.length).length,c=(n,v)=>`<div><dt>${n}</dt><dd>${v}</dd></div>`,t=br.t;
    const km=x=>x<1000?Math.round(x)+' m':(x/1000).toFixed(1).replace('.',',')+' km';
    // Guerra: quien gana, refuerzos que quedan y el bando ordenado por bajas
    if(br.gue){const G=br.gue,yo=p.team===1?1:0,mias=G.z.filter(z=>z.dueno===yo).length;
      const tabla=`<dl class="nm">${G.fr?c('Bajas del bando',`${GUERRA.fr.bajas-G.p[1-yo]} contra ${GUERRA.fr.bajas-G.p[yo]}`):c('Refuerzos',`${G.p[yo]} contra ${G.p[1-yo]}`)+c('Zonas tuyas',mias+' de '+G.z.length)}${c('Bajas',p.k)}${c('Muertes',p.d|0)}${c('Daño',Math.round(br.dano))}${c('Duración',mmss(t))}</dl>`+
        `<table class="tb2"><thead><tr><th>Tu bando</th><th>Bajas</th><th>Muertes</th></tr></thead><tbody>${[...br.equipos[yo].m].sort((a,b)=>b.k-a.k).slice(0,10).map(e=>`<tr class="${e===p?'me':''}"><td>${esc(e.name)}</td><td>${e.k}</td><td>${e.d|0}</td></tr>`).join('')}</tbody></table>`;
      const acts=g.net?(net.host?`<button class="p" data-a="dmas" data-v="${net.op.map}">Otra partida</button><button data-a="dsala">Cambiar reglas</button>`:''):'<button class="p" data-a="repite">Otra partida</button>';
      g.ui.fin({win:win?1:-1,t:win?'¡Victoria!':'Derrota',p:(G.fr?(win?'Tu bando ha llegado antes a '+GUERRA.fr.bajas+' bajas':'El enemigo ha llegado antes a '+GUERRA.fr.bajas+' bajas'):win?'El enemigo se ha quedado sin refuerzos':'Tu bando se ha quedado sin refuerzos')+(bonus!=null?` · Premio: <b class="gold">+${bonus}</b>`:''),tabla,pie:g.net&&!net.host?'Esperando a que el anfitrión elija…':'',acts});return;}
    const tit=win?'¡Último equipo en pie!':`Puesto #${puesto}`;
    const tabla=`<dl class="nm">${c('Puesto',`#${puesto} de ${eqs}`)}${c('Bajas',p.k)}${c('Daño',Math.round(br.dano))}${c('Sobrevivido',mmss(br.tVivo??t))}${c('A pie',km(br.dist.pie))}${c('En vehículo',km(br.dist.veh))}</dl>`+
      (br.tam>1?`<table class="tb2"><thead><tr><th>Escuadra</th><th>Bajas</th><th>Daño</th></tr></thead><tbody>${br.equipos[p.team].m.map(e=>`<tr class="${e===p?'me':''}"><td>${esc(e.name)}</td><td>${e.k}</td><td>${e===p?Math.round(br.dano):'—'}</td></tr>`).join('')}</tbody></table>`:'');
    const acts=g.net?(net.host?`<button class="p" data-a="dmas" data-v="${net.op.map}">Otra partida</button><button data-a="dsala">Cambiar reglas</button>`:''):'<button class="p" data-a="repite">Otra partida</button>';
    g.ui.fin({win:win?1:-1,t:tit,p:bonus!=null?`Premio: <b class="gold">+${bonus}</b>`:'Tu escuadra ha caído.',tabla,pie:g.net&&!net.host?'Esperando a que el anfitrión elija…':'',acts});},
  fin(g,{win,bonus}){const br=g.br;br.tVivo=br.tVivo??br.t;setTimeout(()=>{if(g.br===br)this.resumen(g,win,bonus);},win?2600:1600);}
};
