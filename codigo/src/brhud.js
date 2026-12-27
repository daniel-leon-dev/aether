// Pantalla de la Batalla real: brujula, vivos, zona, escuadra, protecciones, avisos de la tecla F,
// minimapa con el norte arriba, mapa grande (M) e inventario (Tab).
import {THREE,clamp} from './util.js';
import {WEAPONS} from './weapons.js';
import {S} from './save.js';
import {net} from './duelo.js';
import {sfx} from './audio.js';
import {plano} from './isla.js';
import {BR,REANIMA} from './br.js';
import {OBJ,MUN,CALIBRE,ACC,NIVEL,PROT,MOCHILA,admite,hay,peso,capacidad,nombreObjeto,textoObjeto,accNombre} from './botin.js';
const $=q=>document.querySelector(q),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const mmss=t=>{t=Math.max(0,Math.ceil(t));return(t/60|0)+':'+String(t%60).padStart(2,'0');};
const RUMBO=['N','NE','E','SE','S','SO','O','NO'];
const HUECO={optic:'Mira',boca:'Boca',bajo:'Empuñadura',carg:'Cargador'};
const ORDEN=['venda','botiquin','kit','bebida','analgesico','adrenalina','granada','humo','cegadora','molotov','gasolina'];
// la tecla de cada cosa de la mochila
const TECLA={venda:'7',botiquin:'8',kit:'9',bebida:'0',analgesico:'0',adrenalina:'0',granada:'E',humo:'G',cegadora:'X',molotov:'5'};
const V1=new THREE.Vector3();
export const BRH={
  start(g){const br=g.br;$('#br')?.remove();$('#hud').classList.add('br');
    $('#hud').insertAdjacentHTML('beforeend',`<div id="br">
      <div id="brc" aria-hidden="true"><div class="cinta"></div><strong hidden></strong><i></i><b></b></div>
      <div id="brv"><span><b>100</b>vivos</span><span><b>0</b>bajas</span></div>
      <div id="brz"></div><div id="brq"></div><div id="brp"></div><div id="bra"></div>
      <div id="brf"></div><div id="brb" hidden><span></span><div class="bar"><i></i></div></div>
      <div id="brmapa" hidden><div class="hoja"><canvas width="900" height="900"></canvas><aside><h2>Isla Ceniza</h2><p class="note">Clic: poner o quitar marca · Rueda: acercar · M o Esc: cerrar</p><ul class="ley"><li><i class="z1"></i>Zona actual</li><li><i class="z2"></i>Siguiente zona</li><li><i class="z3"></i>Zona roja</li><li><i class="z4"></i>Suministro</li><li><i class="z5"></i>Tu marca</li></ul></aside></div></div>
      <div id="brinv" hidden></div><div id="brfin" hidden></div></div>`);
    // la cinta de la brujula: 1080 grados para que nunca se acabe
    let h='';for(let a=0;a<1080;a+=15){const n=a%360;h+=`<span style="left:${a*4}px" class="${n%45?'':'m'}">${n%45?n%90?'':'':RUMBO[n/45]}${n%45?'<i></i>':''}</span>`;}$('#brc .cinta').innerHTML=h;
    br.img=plano(br.G,br.km===4?1024:1536);br.imgK=br.img.width/br.G.S;br.zoom=1;br.centro=null;
    const mapa=$('#brmapa canvas');mapa.addEventListener('click',e=>this.marca(g,e));mapa.addEventListener('wheel',e=>{br.zoom=clamp(br.zoom*(e.deltaY<0?1.25:.8),1,6);if(br.zoom>1&&!br.centro){br.centro={x:g.p.pos.x,z:g.p.pos.z};}if(br.zoom===1)br.centro=null;this.pintaMapa(g);},{passive:true});
    $('#brinv').addEventListener('click',e=>{const b=e.target.closest('[data-q]');if(!b)return;BR.accion(g,b.dataset.q,b.dataset.v);sfx.ui(1);this.inv(g,true);});
    $('#brinv').addEventListener('contextmenu',e=>{e.preventDefault();const b=e.target.closest('[data-t]');if(!b)return;BR.accion(g,'tira',b.dataset.t);sfx.ui(1);this.inv(g,true);});
    $('#brfin').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b)return;if(b.dataset.f==='mira'){$('#brfin').hidden=true;br.mirando=true;}});
    this.c={};},
  limpia(){$('#br')?.remove();$('#hud').classList.remove('br');},
  // ---------- cada fotograma (desde ui.frame) ----------
  update(g,dt){const br=g.br,p=g.p,C=this.c;if(!C)return;const set=(k,v,f)=>{if(C[k]!==v){C[k]=v;f(v);}};
    // brujula
    const deg=((-p.yaw*180/Math.PI)%360+360)%360;$('#brc .cinta').style.transform=`translateX(${-(deg+360)*4}px)`;set('rumbo',Math.round(deg),v=>$('#brc b').textContent=v+'°');
    const pin=$('#brc strong');
    pin.hidden=!br.marca;
    if(br.marca){
      const rumbo=Math.atan2(br.marca.x-p.pos.x,p.pos.z-br.marca.z)*180/Math.PI;
      const delta=(rumbo-deg+900)%360-180;
      const limite=pin.parentNode.clientWidth*.32;
      pin.style.transform=`translateX(${clamp(delta*4,-limite,limite)}px)`;
      pin.textContent=Math.abs(delta*4)<=limite?'▼':delta<0?'◀':'▶';
    }
    // vivos y bajas
    const vivos=g.ents.filter(e=>e.alive&&!e.fuera).length;set('vivos',vivos,v=>$('#brv span b').textContent=v);set('bajas',p.k,v=>$('#brv span:last-child b').textContent=v);
    // zona
    const z=br.zona;if(z){const fuera=!z.dentro(p.pos.x,p.pos.z),d=Math.max(0,Math.hypot(p.pos.x-z.meta().x,p.pos.z-z.meta().z)-z.meta().r);
      const txt=z.modo==='antes'?`Zona en ${mmss(z.t)}`:z.modo==='espera'?`Cierra en ${mmss(z.t)}`:z.modo==='cierre'?`Cerrándose · ${mmss(z.t)}`:'Zona final';
      set('zt',txt+'|'+(d>1?Math.round(d):0)+'|'+fuera,()=>{$('#brz').innerHTML=`<b class="${z.modo==='cierre'?'cierra':''}">${txt}</b>${d>1&&z.modo!=='antes'?`<span class="${fuera?'fuera':''}">${fuera?'Fuera':'A la zona'} · ${d<1000?d.toFixed(0)+' m':(d/1000).toFixed(1).replace('.',',')+' km'}</span>`:''}`;});
      set('fz',fuera&&p.alive&&!p.fase,v=>$('#hud').classList.toggle('fuera',v));}
    // escuadra
    const q=br.equipos[p.team];if(q&&q.m.length>1){set('esc',q.m.map(e=>e.name+(e.alive?Math.ceil(e.hp)+(e.cae?'c':''):'x')+(e.veh?'v':'')).join('|'),()=>{$('#brq').innerHTML=q.m.map((e,i)=>`<div class="${e===p?'yo ':''}${!e.alive?'muerto':e.cae?'cae':''}"><span>${i+1}</span><b>${esc(e.name)}</b><div class="bar"><i style="transform:scaleX(${e.alive?e.hp/100:0})"></i></div></div>`).join('');});}
    // protecciones e impulso
    const inv=p.inv;set('prot',[inv.casco?.lv,inv.casco?Math.ceil(inv.casco.dur):0,inv.chaleco?.lv,inv.chaleco?Math.ceil(inv.chaleco.dur):0,inv.mochila,Math.ceil(inv.imp)].join(),()=>{
      const k=(n,o,t)=>o?`<span title="${n}"><b>${n} ${o.lv}</b><i style="--q:${o.dur/PROT[t][o.lv-1][1]}"></i></span>`:'';
      $('#brp').innerHTML=k('Casco',inv.casco,'casco')+k('Chaleco',inv.chaleco,'chaleco')+(inv.mochila?`<span><b>Mochila ${inv.mochila}</b></span>`:'')+(inv.imp>0?`<span class="imp"><b>Impulso</b><i style="--q:${inv.imp/100}"></i></span>`:'');});
    // avion y altura
    let alt='';if(p.fase==='avion')alt=`<b>En el avión</b>${br.aviso||'Pulsa F para saltar'} · quedan ${mmss(br.avion.dur-br.avion.t)}`;else if(p.fase==='caida'||p.fase==='para'){const h=p.pos.y-g.w.suelo(p.pos.x,p.pos.y,p.pos.z);alt=`<b>${Math.round(h)} m</b>${Math.round(-p.vel.y*3.6)} km/h${p.fase==='caida'?' · W: picar · mira abajo para caer más rápido':''}`;}else if(p.veh){alt=`<b>${Math.round(Math.abs(p.veh.v)*3.6)} km/h</b>${p.veh.T.n} · vida ${Math.ceil(p.veh.hp/p.veh.T.hp*100)} % · gasolina ${Math.ceil(p.veh.gas)} %`;}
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
    if(p.veh)return`<kbd>F</kbd>Bajar${p.asi===0?' · <kbd>Mayús</kbd> turbo · <kbd>Espacio</kbd> freno':''} · <kbd>1</kbd>–<kbd>${p.veh.asientos.length}</kbd> asiento`;
    if(p.cae)return'Derribado · arrástrate hacia tu escuadra';
    const c=BR.compaCaido(g,p);if(c)return`Mantén <kbd>F</kbd> para levantar a ${esc(c.name)}`;
    const o=BR.mirado(g),v=BR.vehiculoCerca(g,p);
    if(v&&(!o||Math.hypot(o.x-p.pos.x,o.z-p.pos.z)>1.4))return`<kbd>F</kbd>Subir · ${v.T.n}`;
    if(o)return`<kbd>F</kbd>${esc(textoObjeto(o))}`;if(v)return`<kbd>F</kbd>Subir · ${v.T.n}`;return'';},
  progreso(g){const p=g.p,br=g.br;if(p.cura){const o=OBJ[p.cura.k];return[`${o.n} · ${Math.max(0,p.cura.dur-p.cura.t).toFixed(1).replace('.',',')} s`,clamp(p.cura.t/p.cura.dur,0,1)];}
    if(br.reanima>0)return['Levantando',br.reanima/REANIMA];if(p.cae)return['Te desangras',clamp(p.hp/100,0,1)];return null;},
  etiquetas(g){const p=g.p,br=g.br,W=innerWidth,H=innerHeight;let T=this.tg;if(!T){T=this.tg=new Map();}
    for(const e of br.equipos[p.team]?.m||[]){if(e===p)continue;let b=T.get(e);if(!b){b=document.createElement('b');b.className='brtag';b.textContent=e.name;$('#br').append(b);T.set(e,b);}
      V1.set(e.pos.x,e.pos.y+(e.cae?.9:2.1),e.pos.z).project(g.cam);const on=e.alive&&!e.fase&&V1.z<1&&Math.abs(V1.x)<1&&Math.abs(V1.y)<1;b.style.display=on?'':'none';if(on){b.classList.toggle('cae',!!e.cae);b.style.transform=`translate(${(V1.x+1)/2*W|0}px,${(1-V1.y)/2*H|0}px) translate(-50%,-100%)`;}}},
  // ---------- minimapa: norte arriba, 440 m de lado ----------
  mini(g){const br=g.br,p=g.p,c=$('#mini canvas'),x=c.getContext('2d'),R=220,k=br.imgK,s=190/(R*2),G=br.G,o=p.alive?p.pos:g.cam.position;
    x.setTransform(1,0,0,1,0,0);x.fillStyle='#1a3a4a';x.fillRect(0,0,190,190);x.imageSmoothingEnabled=true;
    x.drawImage(br.img,(o.x-R+G.half)*k,(o.z-R+G.half)*k,R*2*k,R*2*k,0,0,190,190);
    const P=(X,Z)=>[(X-o.x+R)*s,(Z-o.z+R)*s];this.zonas(g,x,P,s,1.5);
    // escuadra y suministros
    for(const e of br.equipos[p.team]?.m||[])if(e!==p&&e.alive&&!e.fase){const[a,b]=P(e.pos.x,e.pos.z);x.fillStyle=e.cae?'#ff6b57':'#8cbcff';x.beginPath();x.arc(a,b,4,0,7);x.fill();}
    if(br.marca){const[a,b]=P(br.marca.x,br.marca.z);x.fillStyle='#f0b45a';x.beginPath();x.moveTo(a,b);x.lineTo(a-4,b-9);x.lineTo(a+4,b-9);x.fill();}
    // a quien dispara cerca se le ve un momento
    for(const e of g.ents)if(e!==p&&e.alive&&g.enemies(p,e)&&g.t-(e.loud??-9)<1.4&&!e.st?.sup){const[a,b]=P(e.pos.x,e.pos.z);if(a<0||b<0||a>190||b>190)continue;x.fillStyle='#ff6b5799';x.beginPath();x.arc(a,b,5,0,7);x.fill();}
    if(p.alive){x.save();x.translate(95,95);x.rotate(-p.yaw);x.fillStyle='#fff';x.beginPath();x.moveTo(0,-8);x.lineTo(5.5,6);x.lineTo(0,3);x.lineTo(-5.5,6);x.fill();x.restore();}
    x.fillStyle='#eef2fa';x.font='700 13px "Saira Condensed",sans-serif';x.textAlign='center';x.fillText('N',95,13);},
  // circulos de la zona, zona roja, suministros y avion
  zonas(g,x,P,s,lw){const br=g.br,z=br.zona;
    if(z&&z.modo!=='antes'){const[a,b]=P(z.c.x,z.c.z);x.strokeStyle='#4f8dff';x.lineWidth=lw*1.6;x.beginPath();x.arc(a,b,z.c.r*s,0,7);x.stroke();
      // fuera de la zona, en azul
      x.save();x.fillStyle='#2a5ad855';x.beginPath();x.rect(-1e4,-1e4,3e4,3e4);x.arc(a,b,z.c.r*s,0,7,true);x.fill('evenodd');x.restore();
      if(z.n){const[c,d]=P(z.n.x,z.n.z);x.strokeStyle='#ffffff';x.lineWidth=lw;x.beginPath();x.arc(c,d,z.n.r*s,0,7);x.stroke();}}
    for(const r of z?.rojas||[]){const[a,b]=P(r.x,r.z);x.fillStyle='#ff3b2f40';x.strokeStyle='#ff5b47';x.lineWidth=lw;x.beginPath();x.arc(a,b,r.r*s,0,7);x.fill();x.stroke();}
    for(const c of z?.cajas||[]){const[a,b]=P(c.x,c.z);x.fillStyle='#ff5b47';x.fillRect(a-4,b-4,8,8);x.strokeStyle='#fff';x.lineWidth=1;x.strokeRect(a-4,b-4,8,8);}
    const av=br.avion;if(av?.m&&av.t<av.dur){const[a,b]=P(av.A.x,av.A.z),[c,d]=P(av.B.x,av.B.z);x.strokeStyle='#ffffffaa';x.setLineDash([6,6]);x.lineWidth=lw;x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke();x.setLineDash([]);const[e,f]=P(av.pos.x,av.pos.z);x.fillStyle='#fff';x.beginPath();x.arc(e,f,4,0,7);x.fill();}},
  // ---------- mapa grande ----------
  mapa(g){const m=$('#brmapa'),abre=m.hidden;this.cierra(g);if(!abre)return;m.hidden=false;g.br.libre='mapa';g.keys={};document.exitPointerLock?.();this.pintaMapa(g);},
  cierra(g){const br=g.br,ab=br.libre;$('#brmapa').hidden=true;$('#brinv').hidden=true;br.libre=null;if(ab&&g.state==='play')g.ui.app.lock();},
  pintaMapa(g){const br=g.br,p=g.p,c=$('#brmapa canvas'),x=c.getContext('2d'),L=c.width,G=br.G,Z=br.zoom||1,cen=Z>1?br.centro||{x:p.pos.x,z:p.pos.z}:{x:0,z:0},vis=G.S/Z,s=L/vis;
    const ox=clamp(cen.x-vis/2,-G.half,G.half-vis),oz=clamp(cen.z-vis/2,-G.half,G.half-vis);br.vista={ox,oz,s};
    x.setTransform(1,0,0,1,0,0);x.drawImage(br.img,(ox+G.half)*br.imgK,(oz+G.half)*br.imgK,vis*br.imgK,vis*br.imgK,0,0,L,L);
    // cuadricula de 1 km con letras
    x.strokeStyle='#ffffff22';x.lineWidth=1;x.fillStyle='#ffffff88';x.font='600 14px Saira,sans-serif';for(let i=-G.half;i<=G.half;i+=1000){const u=(i-ox)*s,v=(i-oz)*s;x.beginPath();x.moveTo(u,0);x.lineTo(u,L);x.moveTo(0,v);x.lineTo(L,v);x.stroke();}
    const P=(X,Z)=>[(X-ox)*s,(Z-oz)*s];
    // pueblos
    x.textAlign='center';for(const t of G.pueblos){const[a,b]=P(t.x,t.z);if(a<0||b<0||a>L||b>L)continue;x.font=`${t.mil?'700':'600'} ${clamp(12+Z*2,12,20)}px "Saira Condensed",sans-serif`;x.lineWidth=3;x.strokeStyle='#0b101ecc';x.strokeText(t.nombre||t.n||'',a,b-8);x.fillStyle=t.mil?'#ffc878':'#eef2fa';x.fillText(t.nombre||t.n||'',a,b-8);}
    this.zonas(g,x,P,s,2);
    for(const e of br.equipos[p.team]?.m||[])if(e.alive&&!e.fase&&e!==p){const[a,b]=P(e.pos.x,e.pos.z);x.fillStyle=e.cae?'#ff6b57':'#8cbcff';x.beginPath();x.arc(a,b,6,0,7);x.fill();}
    for(const v of br.veh)if(!v.roto&&Math.hypot(v.pos.x-p.pos.x,v.pos.z-p.pos.z)<350){const[a,b]=P(v.pos.x,v.pos.z);x.fillStyle='#c9d2e6';x.fillRect(a-3,b-2,6,4);}
    if(br.marca){const[a,b]=P(br.marca.x,br.marca.z);x.fillStyle='#f0b45a';x.beginPath();x.moveTo(a,b);x.lineTo(a-7,b-15);x.lineTo(a+7,b-15);x.fill();}
    const q=p.alive&&p.fase!=='avion'?p.pos:p.fase==='avion'?br.avion.pos:g.cam.position;const[a,b]=P(q.x,q.z);x.save();x.translate(a,b);x.rotate(-p.yaw);x.fillStyle='#fff';x.strokeStyle='#0b101e';x.lineWidth=2;x.beginPath();x.moveTo(0,-11);x.lineTo(7.5,8);x.lineTo(0,4);x.lineTo(-7.5,8);x.closePath();x.stroke();x.fill();x.restore();},
  marca(g,e){const br=g.br,c=e.target,r=c.getBoundingClientRect(),v=br.vista;if(!v)return;const X=v.ox+(e.clientX-r.left)/r.width*c.width/v.s,Z=v.oz+(e.clientY-r.top)/r.height*c.height/v.s;
    if(br.marca&&Math.hypot(br.marca.x-X,br.marca.z-Z)<60/Math.max(1,br.zoom))br.marca=null;else br.marca={x:X,z:Z};sfx.ui(1);this.pintaMapa(g);},
  // ---------- inventario ----------
  inventario(g){const m=$('#brinv'),abre=m.hidden;this.cierra(g);if(!abre||!g.p.alive||g.p.fase==='avion')return;m.hidden=false;g.br.libre='inv';g.keys={};document.exitPointerLock?.();this.inv(g,true);},
  inv(g,ya){const m=$('#brinv');if(!m||m.hidden&&!ya)return;if(m.hidden)return;const p=g.p,inv=p.inv,cerca=BR.objetos(g);
    const firma=JSON.stringify([inv,cerca.map(o=>o.id+':'+o.n)]);if(firma===this.firma&&!ya)return;this.firma=firma;
    const arma=(a,i,n)=>{if(!a)return`<div class="slot vacio"><small>${n}</small><span>Vacío</span></div>`;const w=WEAPONS[a.id],cal=CALIBRE[a.id];
      const h=Object.keys(HUECO).filter(k=>Object.keys(ACC).some(x=>ACC[x]===k&&admite(a.id,x)));
      return`<div class="slot"><small>${n}</small><b>${w.name}</b><em>${a.n} en el cargador${cal?` · ${hay(inv,cal)} ${MUN[cal].n.toLowerCase()}`:''}</em><div class="acc">${h.map(k=>a.cfg[k]?`<button data-q="quita" data-v="${i}:${k}" title="Quitar">${HUECO[k]}: ${accNombre(a.cfg[k])}</button>`:`<span>${HUECO[k]}</span>`).join('')}</div><button class="tira" data-q="arma" data-v="${i}">Soltar</button></div>`;};
    const pr=(k,o,n)=>o?`<div class="slot"><small>${n}</small><b>${NIVEL[o.lv]}</b>${k!=='mochila'?`<em>${Math.ceil(o.dur)} / ${PROT[k][o.lv-1][1]}</em>`:''}<button class="tira" data-q="prot" data-v="${k}">Soltar</button></div>`:`<div class="slot vacio"><small>${n}</small><span>Nada</span></div>`;
    const lista=Object.keys(inv.b).sort((a,b)=>(ORDEN.indexOf(a)+99*!!MUN[a]+50*!!ACC[a])-(ORDEN.indexOf(b)+99*!!MUN[b]+50*!!ACC[b]));
    const usar=k=>OBJ[k]?.t==='cura'||OBJ[k]?.t==='impulso'||k==='gasolina';
    const pon=k=>ACC[k]?[[0,inv.armas[0]],[1,inv.armas[1]],[6,inv.pistola]].filter(([,a])=>a&&admite(a.id,k)).map(([i,a])=>`<button data-q="pon" data-v="${k}:${i}">Poner en ${WEAPONS[a.id].name}</button>`).join(''):'';
    const cap=capacidad(inv),pe=peso(inv);
    m.innerHTML=`<div class="col suelo"><h2>Cerca</h2>${cerca.length?cerca.map(o=>`<button class="it" data-q="coge" data-v="${o.id}"><b>${esc(nombreObjeto(o))}</b><span>${o.k==='arma'||o.n<=1?'':'×'+o.n}${o.k==='casco'||o.k==='chaleco'?Math.ceil(o.dur):''}</span></button>`).join(''):'<p class="note">No hay nada a tu alrededor.</p>'}</div>
      <div class="col mochila"><h2>Mochila <small>${Math.ceil(pe)} / ${cap}</small></h2><div class="peso"><i style="transform:scaleX(${clamp(pe/cap,0,1)})"></i></div>${lista.length?lista.map(k=>`<div class="it" data-t="${k}:1"><b>${esc(MUN[k]?MUN[k].n:ACC[k]?accNombre(k):OBJ[k]?.n||k)}</b><span>×${inv.b[k]}</span>${TECLA[k]?`<kbd>${TECLA[k]}</kbd>`:''}<div class="ac">${usar(k)?`<button data-q="usa" data-v="${k}">Usar</button>`:''}${pon(k)}<button data-q="tira" data-v="${k}:1">Soltar 1</button>${inv.b[k]>1?`<button data-q="tira" data-v="${k}:todo">Todo</button>`:''}</div></div>`).join(''):'<p class="note">Vacía.</p>'}</div>
      <div class="col equipo"><h2>Equipo</h2>${arma(inv.armas[0],0,'Principal 1 · tecla 1')}${arma(inv.armas[1],1,'Principal 2 · tecla 2')}${arma(inv.pistola,6,'Pistola · tecla 3')}<div class="prot">${pr('casco',inv.casco,'Casco')}${pr('chaleco',inv.chaleco,'Chaleco')}${inv.mochila?`<div class="slot"><small>Mochila</small><b>${NIVEL[inv.mochila]}</b><em>${MOCHILA[inv.mochila]} de capacidad</em><button class="tira" data-q="prot" data-v="mochila">Soltar</button></div>`:'<div class="slot vacio"><small>Mochila</small><span>Nada</span></div>'}</div>
      <p class="note">Clic derecho en algo de la mochila: soltar uno · Tab o Esc: cerrar</p></div>`;},
  // ---------- municion (sustituye a ui.ammo) ----------
  ammo(ui,p){const g=ui.app.game,a=p.am[p.slot];if(!a||!p.st)return;const id=p.id,cal=CALIBRE[id],inv=p.inv;
    $('#an b').textContent=p.slot===2?'':a.n;$('#an span').textContent=p.slot===2||!cal?'':'/ '+hay(inv,cal);$('#an').className=p.slot!==2&&a.n<=p.st.mag*.25?'lo':'';
    const tk=(k,n)=>`<span><kbd>${k}</kbd>${n}</span>`,b=inv.b;
    $('#eq').innerHTML=[[0,'1'],[1,'2'],[6,'3']].filter(([i])=>i!==p.slot&&BR.armaEn(g,i)).map(([i,k])=>tk(k,WEAPONS[BR.armaEn(g,i).id].name)).join('')+(p.slot===2?'':tk('4','Cuchillo'))+(b.granada?tk('E',b.granada+' granada'+(b.granada>1?'s':'')):'')+(b.humo?tk('G',b.humo+' humo'):'')+(b.cegadora?tk('X',b.cegadora+' cegadora'+(b.cegadora>1?'s':'')):'')+(b.molotov?tk('5',b.molotov+' cóctel'+(b.molotov>1?'es':'')):'')
      +(b.venda?tk('7',b.venda+' venda'+(b.venda>1?'s':'')):'')+(b.botiquin?tk('8',b.botiquin+' botiquín'):'')+(b.kit?tk('9','kit médico'):'');},
  // ---------- eliminado ----------
  muerto(g,by){const br=g.br,q=br.equipos[g.p.team],siguen=q?.m.some(e=>e.alive)||g.riv?.alive;$('#dead').style.display='none';this.cierra(g);
    if(siguen)this.toastFin(g,`Eliminado por ${by&&by!==g.p?esc(by.name):'la zona'}`);},
  toastFin(g,t){const e=$('#brfin');e.hidden=false;e.className='mini';e.innerHTML=`<p>${t}</p><p class="note"><kbd>Espacio</kbd> cambiar de compañero · <kbd>Esc</kbd> salir</p>`;},
  siguiente(g){const br=g.br,p=g.p,L=g.ents.filter(e=>e.alive&&e.team===p.team&&e!==p);if(!L.length)return;const i=L.indexOf(br.mira);br.mira=L[(i+1)%L.length];},
  // resumen de la partida: al ganar, al caer tu escuadra o al acabar
  resumen(g,win,bonus){const br=g.br,p=g.p,puesto=win?1:br.puesto||BR.puestoDe(g,p.team),eqs=br.equipos.filter(q=>q.m.length).length,c=(n,v)=>`<div><dt>${n}</dt><dd>${v}</dd></div>`,t=br.t;
    const km=x=>x<1000?Math.round(x)+' m':(x/1000).toFixed(1).replace('.',',')+' km';
    const tit=win?'¡Último equipo en pie!':`Puesto #${puesto}`;
    const tabla=`<dl class="nm">${c('Puesto',`#${puesto} de ${eqs}`)}${c('Bajas',p.k)}${c('Daño',Math.round(br.dano))}${c('Sobrevivido',mmss(br.tVivo??t))}${c('A pie',km(br.dist.pie))}${c('En vehículo',km(br.dist.veh))}</dl>`+
      (br.tam>1?`<table class="tb2"><thead><tr><th>Escuadra</th><th>Bajas</th><th>Daño</th></tr></thead><tbody>${br.equipos[p.team].m.map(e=>`<tr class="${e===p?'me':''}"><td>${esc(e.name)}</td><td>${e.k}</td><td>${e===p?Math.round(br.dano):'—'}</td></tr>`).join('')}</tbody></table>`:'');
    const acts=g.net?(net.host?`<button class="p" data-a="dmas" data-v="${net.op.map}">Otra partida</button><button data-a="dsala">Cambiar reglas</button>`:''):'<button class="p" data-a="repite">Otra partida</button>';
    g.ui.fin({win:win?1:-1,t:tit,p:bonus!=null?`Premio: <b class="gold">+${bonus}</b>`:'Tu escuadra ha caído.',tabla,pie:g.net&&!net.host?'Esperando a que el anfitrión elija…':'',acts});},
  fin(g,{win,bonus}){const br=g.br;br.tVivo=br.tVivo??br.t;setTimeout(()=>{if(g.br===br)this.resumen(g,win,bonus);},win?2600:1600);}
};
