import {marca} from './impacto.js';
const iconosEquipo={
  granadas:'M11 10V6H21L27 15M15 6V3H20V6M10 10H20L24 16V23L20 28H10L6 23V16ZM7 17H23M7 22H23M13 11V27M17 11V27',
  granadas4:'M4 13L23 3L28 12L9 23ZM9 11L14 20M15 8L20 17M6 19L4 25L10 28L27 19L26 14',
  chaleco:'M10 4L5 6L7 13L4 16V27H28V16L25 13L27 6L22 4L16 11ZM16 11V27M8 17H12V22H8ZM20 17H24V22H20Z',
  botas:'M6 5H17V15L22 19L28 20V27H5V19ZM5 23H28M13 10H17M13 14H17M6 17L11 19V23',
  botiquin:'M19 4L28 13M21 6L16 11M26 11L21 16M12 9L23 20M14 11L5 20V23L9 27H12L21 18M7 25L3 29M11 15L14 18M8 18L11 21',
  manos:'M3 9H12M2 15H9M4 21H8M20 3L10 18H17L14 29L29 12H21L25 3Z'
};
import {panelClases,naceClase,estadoClase} from './clases.js';
import {especiales,equipaEspecial,huecoEspecial} from './especiales.js';
const alternativas={bastion:{id:'bastion',name:'Bastión',tipo:'Escudo antidisturbios',uso:'Golpea con el botón izquierdo. Mantén el derecho para cubrir la cabeza y agáchate para proteger las piernas.'},...especiales};
const huecoDe=id=>id==='bastion'?1:huecoEspecial(id);
const extraDe=hueco=>{const id=hueco===1?S.principalExtra:S.secundariaExtra;return alternativas[id]&&huecoDe(id)===hueco?id:null;};
const equipadas=eq=>[extraDe(1)||eq[0],extraDe(2)||eq[1]];
import {Ta,TACTICAS} from './tacticas.js';
import {Astral} from './astral.js';
import {DOMINIO} from './dominio.js';
import {visor} from './miras.js';
import {THREE,clamp} from './util.js';
import {S,save,cfg,mio,aspecto,codigoCuenta,juntaCuenta,usaCuenta,CUENTA} from './save.js';
import {PASE,TEMPORADAS,temporada,retos as retosPase,datos as pase,nivel as nivelPase,nombrePremio,alSubir,tienePase} from './pase.js';
import {CAMOS,camoCss} from './camos.js';
import {EFECTOS} from './fx.js';
import {WEAPONS,SKINS,OPTICS,PARTS,CHARMS,GEAR,ESP,precio,stats,vidaBase,canAttach} from './weapons.js';
import {CUCHILLOS} from './cuchillos.js';
import {DIFF} from './game.js';
import {ARENAS,ARMAS,RONDAS,uno} from './duelobot.js';
import {PRUEBAS,OP,ops,recs,C as CT} from './campo.js';
import {MAPS,ZOM,TIRO,BRM} from './maps.js';
import {BRH} from './brhud.js';
import {sfx,setVol} from './audio.js';
import {MEJ,POT} from './zombis.js';
import {Ra,RACHAS,HUECOS_PERRO,ordenaRachas} from './rachas.js';
import {PERRO} from './perro.js';
const rachasOrden=()=>{ordenaRachas();return Object.values(RACHAS).map(r=>`<kbd>${r.tecla}</kbd> ${r.n} (${r.bajas})`).join(' · ');};
import {ESTILO,emblema} from './rachas-fx.js';
import {net,FUERA,MODOS,mapasDe,EQ,tengo} from './duelo.js';
import {atraviesa} from './materiales.js';
import {foto} from './mapas.js';
import {TIPOS,mapasPara,mapaPara,porEquipos,conObjetivo,RONDAS_SD} from './modos.js';
import {O,PUESTA} from './objetivos.js';
import {F as Fi,esFiesta} from './fiesta.js';
import {CON_UNA,GRUPOS,armasDe,modoUna,elegida} from './unarma.js';
import {perfil} from './perfiles.js';
import avatar from '../recursos/avatar.webp';
import retratoPol from '../recursos/soldado.webp';
import retratoRob from '../recursos/robot.webp';
const retrato=()=>aspecto()==='nomad'?avatar:aspecto()==='polaco'?retratoPol:retratoRob;
const $=q=>document.querySelector(q),nf=n=>n.toLocaleString('es-ES'),ORO='<i class="oro" role="img" aria-label="de oro"></i>',$$=n=>nf(n)+ORO,mmss=t=>{t=Math.max(0,Math.ceil(t));return (t/60|0)+':'+String(t%60).padStart(2,'0');};
const esc=s=>String(s).replace(/[<&]/g,c=>c==='<'?'&lt;':'&amp;');
// las pantallas se vuelven a pintar enteras: esto recuerda que boton tenia el foco y devuelve como ponerlo otra vez
const foco=caja=>{const f=document.activeElement,d=f?.closest?.(caja)&&f.dataset.a?{...f.dataset}:null;return()=>{if(d)[...document.querySelectorAll(caja+' [data-a]')].find(b=>b.dataset.a===d.a&&b.dataset.k===d.k&&b.dataset.v===d.v)?.focus({preventScroll:true});};};
function catalogo(clase){
  const q=CLASES[clase];
  return Object.entries(WEAPONS).filter(([id,w])=>id!=='cuchillo'&&w.slot===q.slot&&q.cls.includes(w.cls))
    .sort(([a,x],[b,y])=>tengo(b)-tengo(a)||x.price-y.price);
}
const coma=n=>String(n).replace('.',',');
function rendimiento(s){
  const d=s.v?s.v.d[0][2]*s.k.d:s.dmg;
  return [
    ['Daño',d*(s.pel||1),160],['Cadencia',s.rof,950,' rpm'],['Cargador',s.mag,60],
    ['Control',100*(1.12-(s.v?s.v.up*s.k.rec*.1:s.rec*.27)),100,'',true],
    ['Movilidad',100*(s.v?(s.v.run*s.k.mv-.66)/.24:(s.mv-.75)/.32),100,'',true],
    ['Recarga',s.rel,4,' s']
  ].map(([n,v,max,u='',indice])=>({n,v:indice?clamp(Math.round(v),0,100):+v.toFixed(u===' s'?2:0),max,u}));
}
// clases de la armeria, en dos huecos
const CLASES={fusiles:{n:'Fusiles',slot:1,cls:['firma','asalto']},subfusiles:{n:'Subfusiles',slot:1,cls:['subfusiles']},escopetas:{n:'Escopetas',slot:1,cls:['escopetas']},precision:{n:'Precisión',slot:1,cls:['precisión']},pesadas:{n:'Pesadas',slot:1,cls:['ligeras','lanzadores','fuego']},pistolas:{n:'Secundarias',slot:2,cls:['firma','pistolas']}};
// un grupo de botones de los que solo hay uno elegido
const grupo=(a,n,k,L,v,c='')=>`<div class="op"><span id="o-${k}">${n}</span><div class="sg ${c}" role="group" aria-labelledby="o-${k}">${L.map(([x,t])=>{const on=String(+v)===String(+x)&&!isNaN(+x)||String(v)===String(x);return`<button data-a="${a}" data-k="${k}" data-v="${x}" class="${on?'on':''}" aria-pressed="${on}">${t}</button>`;}).join('')}</div></div>`;
const ficha=(m,n=m.name)=>`<img src="${foto(m)}" alt=""><b>${n}</b>`;
const TEC=t=>t.split(' ').map(x=>/^[/+]$/.test(x)?`<i>${x}</i>`:`<kbd>${x.replace('_',' ')}</kbd>`).join('');
const modeN={...Object.fromEntries(Object.entries(TIPOS).map(([k,x])=>[k,x.n])),zom:'Zombis',duelo:'1 contra 1',campo:'Práctica',uno:'Duelo por rondas',br:'Batalla real'};
const AYUDA='<p class="ayuda"><span><kbd>↑</kbd><kbd>↓</kbd> Elegir</span><span><kbd>Intro</kbd> Aceptar</span><span class="esc"><kbd>Esc</kbd> Volver</span></p>';
export class UI{
  constructor(app){this.app=app;alSubir((n,t)=>{this.toast(`¡Nivel ${n} del pase! ${t}`);sfx.charge?.();},(t,xp)=>{this.toast(`¡Reto completado! ${t}: +${xp} de experiencia`);sfx.coin?.();},n=>{this.toast(`¡Empieza la ${n}!`);sfx.horn?.(true);});this.sel='aether';this.tab='armas';this.map=MAPS[S.map]&&S.map<ZOM?S.map:0;this.modo=S.modo||'partida';this.vista='titulo';this.tono='partida';this.aj='control';$('#av').src=retrato();this.hmT=0;this.sp=0;this.c={};for(const k of['menu','arm','pau','end'])$('#'+k).addEventListener('click',e=>this.click(e));document.addEventListener('mouseover',e=>{if(e.target.closest?.('[data-a]')&&e.target!==this.lh){this.lh=e.target;sfx.ui(0);}});$('#menu').addEventListener('mouseover',e=>this.mira(e.target.closest('nav button')));$('#menu').addEventListener('focusin',e=>this.mira(e.target.closest('nav button')));$('#pau').addEventListener('input',e=>this.input(e));}
  show(id){for(const k of['menu','arm','pau','end'])$('#'+k).hidden=k!==(id==='duelo'?'pau':id);$('#hud').hidden=id!==null;this.cur=id;if(id!==null)this.replay(null);}
  // ---------- 1 contra 1 ----------
  duelo(){
    // la pantalla se vuelve a pintar entera cada vez que cambia algo: se guarda el foco, lo que se esta escribiendo y el desplazamiento
    const f=document.activeElement,foc=f?.id==='nom'?{val:f.value,sel:[f.selectionStart,f.selectionEnd]}:null,vuelve=foco('#pau'),top=$('#pau .sala')?.scrollTop||0;
    if(this.vista==='titulo')this.vista='raiz';this.show('duelo');
    const o=net.op,r=net.rival,host=net.host,en=net.estado!=='off',win=/Windows/.test(navigator.userAgent);
    const AV=r&&net.errorCarga?esc(net.errorCarga):{ido:'La partida se ha cortado: el otro jugador se ha ido.',lleno:'Ya hay alguien jugando con el anfitrión.',cerrada:'El anfitrión ha cerrado la partida.',corte:'No hay conexión con el anfitrión.',vieja:'La otra persona tiene abierto el juego de antes de actualizar. Dile que recargue la página (F5, o Cmd+R en Mac) y vuelva a entrar.',distinta:host?'Tenéis versiones distintas del juego. Ciérralo del todo, ábrelo otra vez y que la otra persona recargue la página.':'Tenéis versiones distintas del juego. Dile al anfitrión que lo cierre del todo y lo vuelva a abrir. Después, recarga esta página.',sinred:'Este ordenador no está conectado a ninguna red.'}[net.motivo]||'';
    const falla=host&&!net.ok&&net.int>8,lista=host&&net.dir&&!r&&net.ok&&net.motivo!=='sinred';
    const est=host
      ?falla?`No se ha podido preparar la conexión. Cierra el juego y ábrelo con <b>${win?'Jugar.bat':'Jugar.command'}</b>.`:r&&net.vieja?'':r?'Ya estáis los dos. Elige las reglas y empieza.':lista||AV?'':'Preparando la conexión…'
      :!en?'Escribe tu nombre y pulsa Entrar.':r&&net.vieja?'':r?`Estás dentro. Esperando a que <b>${esc(r.nom)}</b> empiece la partida…`:AV?'':'Conectando…';
    const hueco=r?esc(r.nom):host?lista?'Esperando…':'Nadie todavía':en&&!AV?'Conectando…':'Sin conexión';

    const M=mapasDe(o.modo),rondas=o.modo==='uno',duo=rondas||o.modo==='duelo',zom=o.modo==='zom',obj=conObjetivo(o.modo)||esFiesta(o.modo),mapas=M.map(([i,m])=>[i,ficha(m,m.id==='ruinas2'?'Ruinas (equipos)':m.name)]),
      gana=[[0,'Más bajas'],...(porEquipos(o.modo)?[30,50,75]:o.modo==='ffa'?[10,20,30]:[5,10,15,20]).map(v=>[v,'A '+v])],dif=DIFF.map((d,i)=>[i,d.n]);
    const gr=(n,k,L,c='')=>grupo('dop',n,k,L,k==='modo'?o[k]:+o[k],c);
    const dato=(n,v)=>`<div><dt>${n}</dt><dd>${v}</dd></div>`,cual=(L,v)=>L.find(([x])=>x===+v)?.[1]??'',que=`<p class="note">${{zom:'Vais juntos. Cada uno gana y gasta su oro, pero las zonas que se abren y los premios valen para los dos. Si uno cae, el otro lo levanta manteniendo F a su lado; si no, vuelve al acabar la ronda.',tdm:TIPOS.tdm.d,dom:TIPOS.dom.d,sd:TIPOS.sd.d+' Gana el primero a 4 rondas.',ctf:TIPOS.ctf.d,ffa:'Cada uno por su cuenta: vosotros dos y los bots, todos contra todos.',duelo:'Los dos solos, uno contra otro.',uno:'Una vida por ronda. Cambiáis de lado al terminar cada ronda.',br:'Saltáis con 98 bots sobre Isla Ceniza. Gana el último equipo en pie.'}[o.modo]??TIPOS[o.modo].d}${o.modo==='br'?net.sep?' Cada uno con su escuadra de bots.':' Vais en la misma escuadra; los huecos los llenan bots.':''}${porEquipos(o.modo)?net.sep?' Cada uno va en un equipo, y los bots completan los dos.':' Vais en el mismo equipo, con bots de compañeros y de rivales.':''}</p>`;
    // el anfitrion elige; el invitado solo lee lo elegido
    const reglas=!en||!(host||r)?'':host
      ?`<section class="reglas">${gr('Modo','modo',Object.entries(MODOS),'modosRed')}${porEquipos(o.modo)||o.modo==='br'?gr('Vosotros dos','sep',[[0,'En la misma escuadra'],[1,'Uno contra otro']]):''}${que}${o.modo==='br'?gr('Juego','gue',[[0,'Batalla real'],[1,'Guerra · 20 contra 20'],[2,'Francotiradores · 12 contra 12']])+(o.gue&&o.km!==2?gr('Campo de batalla','gt',[[2,'Pequeño · 2 × 2 km'],[0,'Toda la isla']]):'')+(o.gue?'':gr('Escuadras','tam',[[1,'Solos'],[2,'Dúos'],[3,'Tríos'],[4,'De 4']]))+gr('Isla','km',o.gue?[[2,'2 × 2 km'],[4,'4 × 4 km'],[8,'8 × 8 km']]:[[8,'8 × 8 km'],[4,'4 × 4 km'],[2,'2 × 2 km · rápida']])+gr('Bots','diff',dif)+(o.gue?'':gr('Variante','caos',[[0,'Clásica'],[1,'Caos absoluto']])+gr('Armas','rpg',[[0,'Normales'],[1,'Todos con RPG']])):zom?gr('Dificultad','diff',dif):`${gr('Mapa','map',mapas,'mapas')}${duo?'':gr('Bots','diff',dif)}${rondas?gr('Gana','meta',RONDAS.map(v=>[v,v+' rondas'])):obj?'':gr('Gana','lim',gana)}${rondas||o.lim||o.modo==='sd'?'':gr('Duración','min',[3,5,8,10].map(v=>[v,v+' min']))}`}</section>`
      :`<section class="reglas"><h3>Reglas de la partida</h3><dl>${dato('Modo',MODOS[o.modo])}${porEquipos(o.modo)||o.modo==='br'?dato('Vosotros dos',net.sep?'Uno contra otro':'En el mismo equipo'):''}${o.modo==='br'&&o.gue?dato('Juego',o.gue===2?'Francotiradores · 12 contra 12':'Guerra · 20 contra 20')+(o.km===2?'':dato('Campo de batalla',o.gt===2?'Pequeño · 2 × 2 km':'Toda la isla'))+dato('Isla',o.km===2?'2 × 2 km':o.km===4?'4 × 4 km':'8 × 8 km'):o.modo==='br'?dato('Escuadras',['','Solos','Dúos','Tríos','De 4'][o.tam||4])+dato('Isla',o.km===2?'2 × 2 km · rápida':o.km===4?'4 × 4 km':'8 × 8 km')+dato('Variante',o.caos?'Caos absoluto':'Clásica')+dato('Armas',o.rpg?'Todos con RPG':'Normales'):''}${duo?'':dato('Dificultad',cual(dif,o.diff))}${zom||o.modo==='br'?'':dato('Mapa',M.find(([i])=>i===o.map)?.[1].name??'')}${rondas?dato('Gana','Primero a '+o.meta+' rondas'):zom||o.modo==='sd'||o.modo==='br'?'':obj?dato('Duración',o.min+' min'):dato('Gana',o.lim?`Quien llegue antes a ${o.lim} bajas`:`Quien haga más bajas en ${o.min} min`)}</dl>${que}</section>`;

    $('#pau').innerHTML=`<div class="box sala"><h2>Jugar con otra persona</h2>
      <div class="vs"><label for="nom"><span>Tu nombre</span><input id="nom" maxlength="14" autocomplete="off" spellcheck="false" placeholder="${host?'Anfitrión':'Invitado'}" value="${esc(S.nom||'').replace(/"/g,'&quot;')}"></label><div class="riv ${r?'esta':''}"><span>La otra persona</span><b>${hueco}</b></div></div>
      ${lista?`<section class="invita"><p>Pásale esta dirección a quien vaya a jugar contigo. Se abre con Chrome o Edge en un ordenador conectado a <b>tu mismo wifi</b>.</p><div class="dir"><output>${esc(net.dir)}</output><button data-a="dcopia">Copiar</button></div>${win?'<p class="note">Si Windows pregunta por <b>Node.js</b>, pulsa Permitir. Si no, la otra persona no podrá entrar.</p>':''}</section>`:''}
      ${AV?`<p class="avi" role="alert">${AV}</p>`:''}${est?`<p class="est ${falla?'avi':''}" role="status">${est}</p>`:''}
      ${reglas}
      <div class="acts">${host?`<button class="p" data-a="dgo" ${r&&!net.vieja?'':'disabled'}>${r?'Empezar partida':'Falta la otra persona'}</button>`:r?'':`<button class="p" data-a="dentra">${net.motivo?'Volver a intentarlo':'Entrar'}</button>`}${en&&(host||r)?'<button data-a="arm">Armería</button>':''}<button class="sal" data-a="dsal">${host?'Cerrar sala':'Jugar por mi cuenta'}</button></div></div>`;

    $('#pau .sala').scrollTop=top;
    if(foc){const n=$('#nom');n.value=foc.val;n.focus({preventScroll:true});n.setSelectionRange(...foc.sel);}else vuelve();
  }
  async copiaDir(b){
    let ok=true;
    try{await navigator.clipboard.writeText(net.dir);}catch{const s=getSelection(),q=document.createRange();q.selectNodeContents($('#pau .dir output'));s.removeAllRanges();s.addRange(q);ok=document.execCommand('copy');}
    // si el navegador no deja copiar, la direccion se queda seleccionada
    b.textContent=ok?'Copiada':'Cópiala a mano';setTimeout(()=>{b.textContent='Copiar';},2000);
  }
  espera(){this.show('pau');$('#pau').innerHTML=`<div class="box aviso"><img src="${foto(this.app.def)}" alt=""><h2>${['duelo','uno'].includes(net.op.modo)?'Tú contra '+esc(net.rival?.nom||'Rival'):MODOS[net.op.modo]+(net.sep?' contra ':' con ')+esc(net.rival?.nom||'tu compañero')}</h2><p class="note">${this.app.def.name} · ${net.op.modo==='zom'?'aguantad juntos todas las rondas que podáis':net.op.modo==='br'?'gana el último equipo en pie'+(net.op.caos?' · Caos absoluto':''):net.op.modo==='uno'?'Primero a '+net.op.meta+' rondas':conObjetivo(net.op.modo)||esFiesta(net.op.modo)?TIPOS[net.op.modo].d:net.op.lim?`gana quien llegue antes a ${net.op.lim} bajas`:`gana quien haga más bajas en ${net.op.min} minutos`}</p><div class="acts"><button class="p" data-a="listo">${'Estoy listo'}</button></div></div>`;}
  // ---------- campo de tiro ----------
  campo(){this.show('pau');const vuelve=foco('#pau'),c=this.app.game.campo,o=ops(),R=recs(),x=c.res,d=(v,n=1)=>v.toFixed(n).replace('.',','),marca=(k,r)=>PRUEBAS[k].crono?mmss(r.t)+','+Math.floor(r.t*10%10):r.k+' de '+PRUEBAS[k].tot,cel=(n,v)=>`<div><dt>${n}</dt><dd>${v}</dd></div>`,n=x?x.r:CT.nums(c);
    $('#pau').innerHTML=`<div class="box campo"><h2>${x?PRUEBAS[x.m].n+': '+marca(x.m,x.r):'Campo de tiro'}</h2>${x?`<p class="${x.nuevo?'ok':'note'}">${x.nuevo?x.antes?'¡Nuevo récord! Antes: '+marca(x.m,x.antes):'Tu primera marca. A ver si la mejoras.':'Tu récord: '+marca(x.m,R[x.m].r)}</p>`:''}
    ${n.k||n.pre?`<dl class="nm">${cel('Bajas a la cabeza',n.cab+' %')}${cel('Tiros que dan',n.pre+' %')}${cel('Media por baja',d(n.med,2)+' s')}</dl>`:''}
    <h3>Pruebas</h3><div class="pr">${Object.entries(PRUEBAS).map(([k,p])=>{const q=R[k];return`<button data-a="prueba" data-v="${k}"><b>${p.n}</b><small>${p.d}</small><span>${q?`Récord ${marca(k,q.r)}<small>${q.r.cab} % a la cabeza</small>`:'<small>Sin marca</small>'}</span></button>`;}).join('')}</div>
    <h3>Práctica libre</h3>${Object.entries(OP).map(([k,[t,L]])=>grupo('top',t,k,L,o[k])).join('')}
    <div class="acts"><button class="p" data-a="prueba" data-v="libre">Practicar</button>${x?'':'<button data-a="resume">Seguir</button>'}<button data-a="arm">Armería</button><button data-a="set">Ajustes</button><button class="sal" data-a="quit">Salir al menú</button></div></div>`;vuelve();}
  hudCampo(g,set){const c=g.campo,P=c.P,n=CT.nums(c),u=c.gol&&g.t-c.gol.t<1.6?c.gol:null;set('gol',u?`${{head:'Cabeza',leg:'Pierna'}[u.p]||'Cuerpo'} −${Math.round(u.q)}<small>${u.v?'le quedan '+u.v:'eliminado'}</small>`:'',v=>{$('#dan').innerHTML=v;$('#dan').className=u?.p==='head'?'h':'';});set('a',c.k+(P?'/'+P.tot:''),v=>$('#s0').innerHTML=v+'<small>Bajas</small>');set('t',mmss(c.t),v=>$('#tm b').textContent=v);set('l',P?P.n:'Práctica libre',v=>$('#tm small').textContent=v);set('b',n.cab,v=>$('#s1').innerHTML=v+' %<small>A la cabeza</small>');set('cc',c.fase==='cuenta'?Math.ceil(c.cd):0,v=>$('#cd').innerHTML=v>0?`${P.n}<small>${P.d}</small><b>${v}</b>`:'');}
  // ---------- duelo contra un bot ----------
  duelobot(){this.modo='uno';this.vista='reglas';this.menu();}
  // ---------- menu ----------
  // tres vistas: titulo (pulsa cualquier tecla), raiz (lista de modos) y reglas (lo del modo elegido y el boton de empezar)
  // modo un arma: las tuyas, una que eliges o una al azar (de un tipo o de cualquiera)
  menuUna(){
    const m=modoUna(),g=(k,n,L,v,c='')=>grupo('una',n,k,L,v,c);
    let h=g('unModo','Armas',[['','Las tuyas'],['elige','Una para todos'],['azar','Una al azar']],m);
    if(m==='elige')h+=Object.entries(GRUPOS).map(([k,[n]])=>g('unArma',n,armasDe(k).map(id=>[id,WEAPONS[id].name]),elegida(),'tres')).join('');
    if(m==='azar')h+=g('unGrupo','De',[['','Cualquiera'],...Object.entries(GRUPOS).map(([k,[n]])=>[k,n])],GRUPOS[S.set.unGrupo]?S.set.unGrupo:'','tres');
    return h+(m?'<p class="note">Tú y los bots lleváis la misma arma toda la partida, más el cuchillo y las granadas.</p>':'');
  }
  menu(){
    this.app.miniaturas(equipadas(S.eq));
    const vuelve=foco('#menu'),el=$('#menu'),clave=this.vista+this.modo,igual=this.pin===clave&&!el.hidden,top=igual?el.querySelector('.ops')?.scrollTop||0:0;this.show('menu');
    const o=uno(),R=recs(),dif=DIFF.map((d,i)=>[i,d.n]),nivel=()=>grupo('diff','Dificultad','diff',dif,S.set.diff),num=(n,a,b)=>n+' '+(n===1?a:b);
    const M={
      partida:()=>{this.map=mapaPara(S.tipo,this.map);const m=MAPS[this.map],k=S.tipo,obj=conObjetivo(k);return{m,t:'Partida',r:`${TIPOS[k].n} · ${m.name}${CON_UNA.includes(k)&&modoUna()?' · '+(modoUna()==='elige'?'Solo '+WEAPONS[elegida()].name:'Un arma al azar'):''}`,p:m.desc,d:TIPOS[k].d,a:'play',b:'Jugar',g:grupo('map','Mapa','map',mapasPara(k).map(([i,q])=>[i,ficha(q)]),this.map,'mapas'),
        h:grupo('tipo','Modo','tipo',Object.entries(TIPOS).map(([q,x])=>[q,x.n]),k,'modos')+nivel()+(CON_UNA.includes(k)?this.menuUna():'')
          +(obj||esFiesta(k)?'':grupo('opt','Termina','gana',[[0,'Por tiempo'],[1,'Por bajas']],S.set.gana))+(k==='sd'?grupo('opt','Gana','rondas',RONDAS_SD.map(v=>[v,v+' rondas']),S.set.rondas||4):grupo('opt','Duración','min',[3,5,8,10,15].map(v=>[v,v+' min']),S.set.min))
          +grupo('opt','Perro de ataque (racha)','perro',HUECOS_PERRO.map(v=>[v,v+' bajas']),S.set.perro??4)
          +`<p class="note">Rachas: ${rachasOrden()}. El perro corre al enemigo más cercano y le muerde durante ${PERRO.dura} s.</p>`};},
      uno:()=>{const m=ARENAS[o.map],q=o.r[S.set.diff],oe=m.id==='oeste';return{m,t:oe?'Duelo del oeste':'Duelo por rondas',r:`Contra un bot · ${m.name}`,p:m.desc,d:oe?'Cada uno en una punta de la calle, con el revólver. Cuenta atrás y, al «¡Ya!», el primero que acierta gana la ronda. No se puede andar.':'Tú contra un bot. Quien muere pierde la ronda.',a:'ugo',b:'Empezar duelo',g:grupo('uop','Arena','map',ARENAS.map((q,i)=>[i,ficha(q)]),o.map,'mapas'),
        h:nivel()+grupo('uop','Gana el primero a','meta',RONDAS.map(n=>[n,n+' rondas']),o.meta)+(oe?'<p class="note">Los dos con el Matador .454. Un impacto basta. Cuanto más difícil, antes desenfunda el bot. Para jugar contra otra persona: Dos jugadores > Duelo por rondas > arena Calle del Oeste.</p>':grupo('uop','Arma del bot','arma',Object.entries(ARMAS),o.arma,'tres'))
          +`<p class="note">${q?`En ${DIFF[S.set.diff].n} llevas ${num(q.g,'duelo ganado','duelos ganados')} y ${num(q.p,'perdido','perdidos')}.`:`Aún no has jugado ningún duelo en ${DIFF[S.set.diff].n}.`}</p>`};},
      duelo:()=>({m:MAPS[0],t:'Dos jugadores',d:'Todos los modos de Partida, Zombis y duelos, cada uno en su ordenador.',a:'duelo',b:'Abrir la sala',
        h:'<ol class="pasos"><li>Abre la sala. Te dará una dirección.</li><li>La otra persona la escribe en Chrome o Edge, conectado a tu mismo wifi. No tiene que instalar nada.</li><li>Eliges modo y reglas, y a jugar.</li></ol>'}),
      zom:()=>({m:MAPS[ZOM],t:'Zombis',d:'Aguanta todas las rondas que puedas en la ciudad de noche.',a:'zom',b:'Entrar',
        h:nivel()+Astral.menu()+`<p class="note">Empiezas con una pistola. Mata para ganar oro y gástalo en armas, mejoras y zonas nuevas.</p><p class="note">${S.st.rz?`Tu récord es la ronda ${S.st.rz}.`:'Aún no tienes récord.'}</p>`}),
      br:()=>({m:MAPS[BRM],t:'Batalla real',r:`${['','Solos','Dúos','Tríos','Escuadras'][S.set.brTam||4]} · Isla Ceniza${S.set.brCaos?' · Caos absoluto':''}${S.set.brRpg?' · Todos con RPG':''}`,p:(S.set.brKm===2?'Partida rápida: isla de 2 × 2 km y 40 jugadores':S.set.brKm===4?'Isla pequeña de 4 × 4 km':'Isla de 8 × 8 km')+' · pueblos, base militar, río y carreteras',d:'100 jugadores saltan sobre una isla. Busca armas y protección, aguanta dentro de la zona y sé el último equipo en pie.',a:'br',b:'Saltar del avión',
        h:grupo('opt','Escuadras','brTam',[[1,'Solos'],[2,'Dúos'],[3,'Tríos'],[4,'De 4']],S.set.brTam||4)+grupo('opt','Isla','brKm',[[8,'8 × 8 km'],[4,'4 × 4 km'],[2,'2 × 2 km · rápida']],S.set.brKm||8)+grupo('opt','Bots','brDif',dif,S.set.brDif??1)+grupo('opt','Variante','brCaos',[[0,'Clásica'],[1,'Caos absoluto']],S.set.brCaos|0)+grupo('opt','Armas','brRpg',[[0,'Normales'],[1,'Todos con RPG']],S.set.brRpg|0)
          +`<p class="note">Los huecos de tu escuadra los llenan bots.${S.st.br?` Llevas ${S.st.br} ${S.st.br===1?'victoria':'victorias'} en Batalla real.`:''}</p>`
          +`<dl class="teclas"><div><dt><kbd>F</kbd></dt><dd>Saltar, coger, subir y levantar</dd></div><div><dt><kbd>Tab</kbd></dt><dd>Inventario</dd></div><div><dt><kbd>M</kbd></dt><dd>Mapa</dd></div><div><dt><kbd>7</kbd><kbd>8</kbd><kbd>9</kbd><kbd>0</kbd></dt><dd>Curas</dd></div></dl>`
          +'<p class="note">Las torres de radio (antena azul en el mapa) te dan una segunda oportunidad: mantén <kbd>F</kbd> en su consola y vuelven tus compañeros caídos o te guardas un regreso.</p>'}),
      guerra:()=>({m:MAPS[BRM],t:'Guerra',r:`20 contra 20 · Isla Ceniza`,p:((S.set.grKm||2)===2?'Isla de 2 × 2 km':((S.set.grTam??2)===2?'Campo de batalla de 2 × 2 km':'Toda la isla')+' · '+(S.set.grKm===8?'isla de 8 × 8 km':'isla de 4 × 4 km'))+' · cinco zonas entre las dos bases',d:'Dos ejércitos de 20 en la isla. Conquista las zonas y deja al enemigo sin refuerzos.',a:'guerra',b:'Ir a la guerra',
        h:grupo('opt','Isla','grKm',[[2,'2 × 2 km'],[4,'4 × 4 km'],[8,'8 × 8 km']],S.set.grKm||2)+((S.set.grKm||2)===2?'':grupo('opt','Campo de batalla','grTam',[[2,'Pequeño · 2 × 2 km'],[0,'Toda la isla']],S.set.grTam??2))+grupo('opt','Bots','brDif',dif,S.set.brDif??1)
          +'<p class="note">Cada bando empieza en su base con fusil, otra arma, pistola, granadas y protecciones, y tiene 300 refuerzos. Cada baja gasta uno, y el bando que tiene menos zonas va perdiendo más poco a poco. Pierde quien se quede sin refuerzos.</p>'
          +'<p class="note">Para conquistar una zona (A-E) quédate dentro con más gente que el enemigo. Si te eliminan, reapareces a los 8 segundos: en la zona tuya más cercana al frente, o donde elijas con <kbd>1</kbd>-<kbd>6</kbd>. En cada base hay todoterrenos, un buggy, un tanque y un helicóptero.</p>'}),
      franco:()=>({m:MAPS[BRM],t:'Francotiradores',r:'12 contra 12 · Isla Ceniza',p:((S.set.grKm||2)===2?'Isla de 2 × 2 km':S.set.grKm===8?'Isla de 8 × 8 km':'Isla de 4 × 4 km')+' · niebla y lluvia todo el rato',d:'Dos bandos de 12 solo con rifles de precisión. Gana el primero que llegue a 30 bajas, o el que lleve más a los 10 minutos.',a:'franco',b:'A las colinas',
        h:grupo('opt','Isla','grKm',[[2,'2 × 2 km'],[4,'4 × 4 km'],[8,'8 × 8 km']],S.set.grKm||2)+grupo('opt','Bots','brDif',dif,S.set.brDif??1)
          +'<p class="note">Cada uno lleva un rifle de precisión al azar (Kar98k, M24, Halcón, AWP o Intervention) con mira, una pistola, curas, humo y protecciones. La niebla y la lluvia no se van: se ve a unos 300 m. Si te eliminan, reapareces a los 8 segundos en tu base o en una de tus tres colinas (eliges con <kbd>1</kbd>-<kbd>4</kbd>).</p>'}),
      tiro:()=>({m:MAPS[TIRO],t:'Campo de tiro',d:'Aquí puedes probar todas las armas antes de comprarlas.',a:'tiro',b:'Entrar',
        h:`<dl class="marcas">${Object.entries(PRUEBAS).map(([k,p])=>{const r=R[k]?.r;return`<div><dt>${p.n}<small>${p.d}</small></dt><dd>${r?p.crono?mmss(r.t):r.k+' de '+p.tot:'Sin marca'}</dd></div>`;}).join('')}</dl>`})
    };
    if(!M[this.modo])this.modo='partida';this.pin=clave;
    el.className='scr '+(this.vista==='modos'?'raiz modos':this.vista)+(igual?'':' entra');
    if(this.vista==='titulo'){el.innerHTML='<h1 class="oculto">Aether</h1><button class="tecla" data-a="entrar">Pulsa cualquier tecla</button>';return;}
    if(this.vista==='reglas'){
      const x=M[this.modo]();this.tono=this.modo;
      el.innerHTML=`<header><button class="volver" data-a="umenu"><svg viewBox="0 0 8 12" aria-hidden="true"><path d="M6.500 1l-5 5 5 5"/></svg>Modos</button><h1>${x.t}</h1><p>${x.d}</p></header>
        <div class="ops">${x.h}</div>
        <section class="mapa"><figure data-m="${x.m.id}"><img src="${foto(x.m)}" alt="">${this.modo==='duelo'?'':`<figcaption><h2>${x.m.name}</h2><p>${x.p||x.m.desc||''}</p></figcaption>`}</figure>${x.g||''}</section>
        <footer>${AYUDA}<button class="p jugar" data-a="${x.a}">${x.b}</button></footer>`;
      el.querySelector('.ops').scrollTop=top;vuelve();if(!igual)el.querySelector('.jugar').focus({preventScroll:true});return;
    }
    // «Jugar ya» repite lo ultimo que se preparo; la sala por wifi no, porque hace falta la otra persona
    const ult=this.modo==='duelo'?'partida':this.modo,y=M[ult](),modos=this.vista==='modos',L=modos?[
      ['modo','partida','Partida','Todos contra todos, equipos, Dominio, Buscar y destruir y Capturar la bandera.'],
      ['modo','zom','Zombis',S.st.rz?`Aguanta las rondas en la ciudad de noche. Tu récord es la ronda ${S.st.rz}.`:'Aguanta todas las rondas que puedas en la ciudad de noche.'],
      ['modo','br','Batalla real','100 jugadores en una isla de 8 km: salta, equípate y sé el último equipo en pie.'],
      ['modo','guerra','Guerra','Dos bandos de 20 en la isla: conquista las zonas y deja al enemigo sin refuerzos.'],
      ['modo','franco','Francotiradores','Solo rifles de precisión en la isla, con niebla y lluvia. Gana el primer bando en llegar a 30 bajas.'],
      ['modo','uno','Duelos','Tú contra un bot: por rondas en una arena pequeña, o el duelo del oeste a revólver (arena Calle del Oeste).'],
      ['modo','duelo','Dos jugadores','Juega con otra persona en tu mismo wifi, cada uno en su ordenador.'],
      ['modo','tiro','Campo de tiro','Prueba todas las armas y mejora tus marcas.'],
      ['umenu','','Volver','Vuelve al menú principal.']]:[
      // el menú principal se queda en cinco: los modos van todos en su propia pantalla
      [y.a,'','Jugar ya',`Empieza con lo último que elegiste: ${y.r||y.t}.`,ult],
      ['modos','','Modos','Partida, Zombis, Batalla real, Guerra, Francotiradores, duelos, dos jugadores y campo de tiro.'],
      ['pase','','Pase de temporada',`${temporada().nombre}: nivel ${nivelPase()} de ${PASE.niveles}. Sube jugando, completa los retos del día y gana oro, efectos y camuflajes que solo salen aquí.`],
      ['arm','','Armería','Compra armas, accesorios y camuflajes, y elige lo que llevas.'],
      ['set','','Ajustes','Sensibilidad, imagen, sonido y controles.']];
    el.innerHTML=`<div class="lista"><h1>${modos?'Modos':'Aether'}</h1><nav aria-label="${modos?'Modos':'Menú principal'}">${L.map(([a,v,n,d,to],i)=>`<button data-a="${a}" data-v="${v}" data-t="${to||v||'partida'}" data-d="${esc(d).replace(/"/g,'&quot;')}" class="${modos?i===L.length-1?'corte':'':i?'':'ya'}">${n}${i||modos?'':`<small>${y.r||y.t}</small>`}</button>`).join('')}</nav></div>
      <dl class="perfil">${CUENTA===2?'<div><dt>Cuenta</dt><dd>Secundaria</dd></div>':''}<div><dt>Oro</dt><dd class="gold">${$$(S.gold)}</dd></div><div><dt>Bajas</dt><dd>${nf(S.st.k)}</dd></div><div><dt>Victorias</dt><dd>${nf(S.st.win)}</dd></div></dl>
      <button class="llevas" data-a="arm" aria-label="Abrir la armería"><span>${equipadas(S.eq).map(id=>`<img src="${this.app.thumbs[id]}" alt="">`).join('')}</span><b>${equipadas(S.eq).map(id=>WEAPONS[id].name).join(' y ')}</b></button>
      <footer>${AYUDA}<p id="que"></p></footer>`;
    vuelve();const B=[...el.querySelectorAll('nav button')];
    if(!B.includes(document.activeElement))(B[modos?this.sitioM:this.sitio]||B[0]).focus({preventScroll:true});
    this.mira(document.activeElement);
  }
  // el boton que se esta mirando, con raton o con teclado: su explicacion y el color del cielo
  mira(b){if(!b||(this.vista!=='raiz'&&this.vista!=='modos')||this.cur!=='menu'||!b.dataset.d)return;const B=[...$('#menu').querySelectorAll('nav button')];if(this.vista==='modos')this.sitioM=B.indexOf(b);else this.sitio=B.indexOf(b);if(document.activeElement!==b)b.focus({preventScroll:true});B.forEach(x=>x.classList.toggle('on',x===b));this.tono=b.dataset.t;$('#que').textContent=b.dataset.d;}
  raiz(){this.vista='raiz';this.menu();}
  modos(){this.vista='modos';this.menu();}
  entrar(){this.app.initAudio();sfx.ui(3);this.raiz();}
  // teclado en los menus de fuera de la partida
  tecla(e){
    if(!$('#load').classList.contains('off')){e.preventDefault();return;}
    const esc=e.code==='Escape';
    if(this.cur==='pau'){if(esc&&this.back==='menu'&&$('#pau [data-a=back]'))this.menu();return;}
    if(this.cur!=='menu'||e.ctrlKey||e.metaKey||e.altKey)return;
    if(this.vista==='titulo'){if(/^(F\d+|Shift|Control|Alt|Meta|CapsLock|Tab|Audio.*)$/.test(e.key))return;e.preventDefault();return this.entrar();}
    if(esc){if(this.vista==='reglas'&&!e.repeat){sfx.ui(1);this.modos();}else if(this.vista==='modos'&&!e.repeat){sfx.ui(1);this.raiz();}return;}
    const d={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.code];if(!d)return;
    e.preventDefault();
    const lista=this.vista==='raiz'||this.vista==='modos',B=[...$('#menu').querySelectorAll(lista?'nav button':'button,summary')],f=document.activeElement;
    let n;
    if(lista)n=d[1]?B[(B.indexOf(f)+d[1]+B.length)%B.length]:null;
    else if(!B.includes(f))n=B.find(b=>b.classList.contains('on'))||B[0];
    else{
      // el mas cercano en esa direccion; apartarse de la linea cuenta el triple
      const r=f.getBoundingClientRect();let mejor=1e9;
      for(const b of B){if(b===f)continue;const q=b.getBoundingClientRect(),hu=(a0,a1,b0,b1)=>Math.max(0,b0-a1,a0-b1);
        const av=d[0]?(d[0]>0?q.left-r.right:r.left-q.right):(d[1]>0?q.top-r.bottom:r.top-q.bottom);if(av<-2)continue;
        const c=av+3*(d[0]?hu(r.top,r.bottom,q.top,q.bottom):hu(r.left,r.right,q.left,q.right))+.01*Math.abs(d[0]?q.top-r.top:q.left-r.left);if(c<mejor){mejor=c;n=b;}}
    }
    if(n){sfx.ui(0);n.focus();}
  }
  armory(){
    // el cuchillo no esta en la lista de armas: tiene su pestana, solo con el aspecto
    if(this.tab==='cuchillo')this.sel='cuchillo';else if(this.sel==='cuchillo')this.sel=EQ()[0];
    const vuelve=foco('#arm');this.show('arm');const el=$('#arm'),id=this.sel,w=WEAPONS[id],own=S.w.includes(id)||id==='cuchillo',eqs=equipadas(EQ()),c=cfg(id),pr=this.pr,ve=pr&&pr.k?{...c,[pr.k]:pr.v}:c,val=net.sala?net.val:S.set.tiro,s=stats(id,ve,val),keep=[...el.querySelectorAll('.li,.cu')].map(x=>x.scrollTop);
    // tres pestañas: Armas (con las especiales y el cuchillo dentro), Clases y equipo, y Efectos de baja
    const enArmas=['armas','especial','cuchillo'].includes(this.tab),enEquipo=this.tab==='roles'||this.tab==='gear';
    const sub=L=>`<nav class="cls subt" aria-label="Apartado">${L.map(([v,n])=>`<button data-a="tab" data-v="${v}" class="${this.tab===v?'on':''}" aria-pressed="${this.tab===v}">${n}</button>`).join('')}</nav>`;
    const subArmas=sub([['armas','Armas'],['especial','Especiales'],['cuchillo','Cuchillo']]);
    const head=`<header><h2>Armería</h2><button class="tb ${enArmas?'on':''}" data-a="tab" data-v="armas">Armas</button><button class="tb ${enEquipo?'on':''}" data-a="tab" data-v="roles">Clases y equipo</button><button class="tb ${this.tab==='efectos'?'on':''}" data-a="tab" data-v="efectos">Efectos de baja</button>${enEquipo?sub([['roles','Clases'],['gear','Equipamiento']]).replace('cls subt','cls subt enc'):''}<span class="gold">${$$(S.gold)}</span><button class="x" data-a="close" title="Cerrar (B o Esc)" aria-label="Cerrar armería">Esc ×</button></header>`;
    // solo se ven las armas de un hueco y de una clase: la del arma elegida, o la que se pulse arriba
    const hueco=w.slot-1,clases=Object.entries(CLASES).filter(([,q])=>q.slot===w.slot),clase=this.clase||clases.find(([,q])=>q.cls.includes(w.cls))?.[0];
    const armas=clase?catalogo(clase):[];
    this.app.miniaturas([...eqs,...(this.tab==='especial'?Object.keys(alternativas):armas.map(([i])=>i))]);
    const foto=i=>`<img src="${this.app.thumbs[i]||''}" alt="">`;
    const list=this.tab==='cuchillo'?`<div class="li">${subArmas}<h3 class="sub">Cuchillo</h3><p class="note">Lo llevas siempre, en todas las partidas. Sácalo con el 3 o da un tajo rápido con la V.</p><p class="note">Sus camuflajes se desbloquean con bajas a cuchillo. Llevas ${nf(mio('cuchillo').k)}.</p></div>`:this.tab!=='armas'?'':`<div class="li">${subArmas}
      <div class="eqp">${['Principal','Secundaria'].map((n,i)=>`<button data-a="hueco" data-v="${i}" class="${i===hueco?'on':''}" aria-pressed="${i===hueco}"><small>${n}</small>${foto(eqs[i])}<b>${WEAPONS[eqs[i]].name}</b></button>`).join('')}</div>
      ${clases.length>1?`<nav class="cls" aria-label="Clase de arma">${clases.map(([k,q])=>`<button data-a="clase" data-v="${k}" class="${k===clase?'on':''}" aria-pressed="${k===clase}">${q.n}</button>`).join('')}</nav>`:''}
      ${armas.map(([i,x])=>{
        const puesta=eqs.includes(i),disponible=tengo(i);
        return `<div class="fila">
          <button class="wp ${i===id?'on':''} ${disponible?'':'cerrada'}" data-a="sel" data-v="${i}" aria-pressed="${i===id}" title="Ver ${x.name}">${foto(i)}<b>${x.name}</b>${puesta?'<small class="eqd">Equipada</small>':disponible?'':`<small class="pr">${$$(x.price)}</small>`}</button>
          ${disponible&&!puesta?`<button class="rapido" data-a="equip" data-v="${i}" aria-label="Equipar ${x.name} y cerrar" title="Equipar y cerrar">Equipar</button>`:''}
        </div>`;
      }).join('')}
    </div>`;
    if(this.tab==='roles')el.innerHTML=head+panelClases();
    else if(this.tab==='especial'){
      const puestas=[extraDe(1),extraDe(2)],x=alternativas[this.verEspecial]||alternativas[puestas[0]||puestas[1]]||alternativas.bastion,h=huecoDe(x.id),sel=puestas[h-1]===x.id;
      const grupoEsp=(n,k)=>`<h3 class="sub">${n}</h3>${Object.values(alternativas).filter(q=>huecoDe(q.id)===k).map(q=>`<button class="wp extra ${q===x?'on':''}" data-a="verEspecial" data-v="${q.id}" aria-pressed="${q===x}">${foto(q.id)}<b>${q.name}<small>${q.tipo}</small></b><small>${puestas.includes(q.id)?'✓':''}</small></button>`).join('')}`;
      el.innerHTML=head+`<div class="li">${subArmas}${grupoEsp('Principales · 1',1)}${grupoEsp('Secundarias · 2',2)}</div>
        <div class="ce"><h1>${x.name}</h1><p>${x.tipo} · ${h===1?'Principal':'Secundaria'}</p><div class="visor"></div><div class="giro">Arrastra para girar <button data-a="perfil">Vista lateral</button></div>
        <div class="ft"><button class="pri" data-a="especial" data-v="${x.id}" ${sel?'disabled':''}>${sel?'Equipada · '+h:'Equipar como '+(h===1?'principal':'secundaria')}</button></div></div>
        <div class="cu"><h2>Manejo</h2><p>${x.uso}</p><p class="note">${h===1?'Sustituye a tu arma principal (1). Usa 2 para la secundaria':'Sustituye a tu secundaria (2). Usa 1 para la principal'} o gira la rueda para alternar. Puedes llevar a la vez una especial principal y una secundaria. ${x.mag?x.mag+(x.id==='katana'?' embestidas':' cargas')+' por vida.':''} Fuera de Zombis.</p></div>`;
      this.app.preview(x.id,{});
      if(['claymore','duales','c4','balistico'].includes(x.id))this.app.studio().yaw=-.72;
    }else if(this.tab==='gear'){el.innerHTML=head+list+`<div class="gear catalogo equipo"><div class="coleccion"><h2>Aspecto</h2><p>Cómo te ven los demás, tus brazos y tu retrato. Gratis.</p><div class="gr">${[['robot','Robot','Armadura negra de placas y casco con visor. Modelo detallado'],['nomad','Nómada Astral','Abrigo azul noche con oro y guantelete'],['polaco','Soldado','Camuflaje, casco, chaleco y máscara de gas. Modelo detallado']].map(([k,n,d])=>{const o=aspecto()===k;return`<button class="it ${o?'on':''}" data-a="aspecto" data-v="${k}" aria-pressed="${o}"><img class="retrato" src="${k==='nomad'?avatar:k==='polaco'?retratoPol:retratoRob}" alt=""><strong>${n}</strong><small>${d}</small>${o?'<span class="marca" aria-label="Puesto">✓</span>':''}</button>`;}).join('')}</div></div><div class="coleccion"><h2>Equipamiento</h2><p>Una sola compra para todas las partidas.</p><div class="gr">${Object.entries(GEAR).map(([k,g])=>{const o=S.gear.includes(k);return`<button class="it ${o?'on':''} ${pr&&pr.a==='gear'&&pr.v===k?'pv':''} ${!o&&S.gold<g.price?'no':''}" data-a="gear" data-v="${k}"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="${iconosEquipo[k]}"/></svg><strong>${g.name}</strong><small>${g.note}</small>${o?'<span class="marca" aria-label="Activo">✓</span>':`<span class="pr">${$$(g.price)}</span>`}</button>`;}).join('')}</div>${pr?this.compra():''}</div></div>`;}
    else if(this.tab==='efectos'){el.innerHTML=head+list+`<div class="gear"><h2>Efectos de baja</h2><p class="note">Lo que le pasa a un rival, o a un zombi, cuando lo eliminas tú.</p>${(()=>{const delPase=new Set(TEMPORADAS.flatMap(t=>t.premios).filter(q=>q?.k==='efecto').map(q=>q.id)),bt=([k,g])=>{const o=S.efs.includes(k),on=S.ef===k;return`<button class="it ${on?'on':''} ${pr&&pr.a==='efecto'&&pr.v===k?'pv':''} ${!o&&S.gold<g.price?'no':''}" data-a="efecto" data-v="${k}"><i style="background:${g.css}"></i>${g.name}<small>${g.note}</small>${on?'<span class="ok">Puesto</span>':o?'<span>Tuyo</span>':`<span class="pr">${$$(g.price)}</span>`}</button>`;},E=Object.entries(EFECTOS);
        return`<div class="gr">${E.filter(([k])=>!delPase.has(k)).map(bt).join('')}</div><h2 class="sub">Efectos del pase</h2><p class="note">Se ganan subiendo el pase de batalla (también se pueden comprar con oro).</p><div class="gr">${E.filter(([k])=>delPase.has(k)).map(bt).join('')}</div>`;})()}${pr?this.compra():''}</div>`;}
    else{
      const M=mio(id),px=x=>({...x,price:precio(id,x)}),skin=c.skin||'fabrica',mira=c.optic||w.optic||'hierro';
      const it=(a,k,x,on,has,sw,falta)=>`<button class="it ${on?'on':''} ${pr&&pr.a===a&&pr.v===k?'pv':''} ${!has&&S.gold<x.price?'no':''}" data-a="${a}" data-v="${k}" aria-pressed="${on}">${sw?`<i class="${a==='camo'?'an':''}" style="background:${sw}"></i>`:''}${x.name}${x.note?`<small>${x.note}</small>`:''}${on?'<small class="ok">Puesto</small>':has?'':falta?`<small>${falta}</small>`:`<small class="pr">${$$(x.price)}</small>`}</button>`;
      const camos=Object.entries(CAMOS).filter(([k,x])=>(k!=='brecha'||S.brecha)&&(!x.only||x.only===id)&&!x.pase&&!x.zom).sort((a,b)=>(b[1].only?1:0)-(a[1].only?1:0)),sig=camos.filter(([k,x])=>!M.s.includes(k)&&x.baj>M.k).sort(([,a],[,b])=>a.baj-b.baj)[0]?.[1];
      // cada hueco del arma: que lleva puesto y, al abrirlo, que se le puede poner
      const parte=(k,n)=>({k,n,pon:PARTS[k][c[k]]?.name,L:Object.entries(PARTS[k]).map(([q,x])=>it('part-'+k,q,px(x),c[k]===q,M.p.includes(q)))});
      const partes=[
        {k:'optic',n:'Mira',pon:OPTICS[mira]?.name,L:Object.entries(OPTICS).filter(([k,o])=>(!o.only||o.only.includes(w.cls))&&(k!=='x4'||w.slot===1)).map(([k,x])=>it('optic',k,px(x),mira===k,!x.price||M.p.includes(k)||w.optic===k))},
        // en una sala con armas igualadas solo cuenta la mira
        ...(net.justo?[]:[parte('boca','Cañón'),parte('bajo','Empuñadura'),parte('carg','Cargador')])
      ].filter(q=>id!=='cuchillo'&&canAttach(id,q.k));
      if(!net.justo&&ESP[id])partes.push({k:'esp',n:'Pieza especial',pon:ESP[id][c.esp]?.name,
        nota:'Elige una pieza. Las dos de dominio se ganan gratis con las bajas de esta arma.',
        L:Object.entries(ESP[id]).map(([k,x])=>it('esp',k,px(x),c.esp===k,
          x.baj?M.k>=x.baj:M.p.includes(k),null,x.baj?nf(M.k)+' / '+x.baj+' bajas · Gratis':''))
      });
      const aspecto=[
        ...(id==='cuchillo'?[{k:'forma',n:'Forma',pon:CUCHILLOS[c.forma||'recto'].name,nota:'Gratis. Todas hacen el mismo daño: solo cambia cómo se ve.',L:Object.entries(CUCHILLOS).map(([k,x])=>it('forma',k,x,(c.forma||'recto')===k,true))}]:[]),
        {k:'pintura',n:'Pintura',pon:SKINS[skin]?.name,L:Object.entries(SKINS).filter(([,x])=>!x.solo||x.solo===id).map(([k,x])=>it('skin',k,x,skin===k,!x.price||M.s.includes(k),x.css))},
        {k:'camo',n:'Camuflaje animado',pon:CAMOS[skin]&&!CAMOS[skin].pase?CAMOS[skin].name:'',nota:sig?`Se desbloquean con bajas de esta arma. Llevas ${nf(M.k)}; el siguiente es ${sig.name}, con ${nf(sig.baj)}.`:'',L:camos.map(([k,x])=>it('camo',k,x,skin===k,M.s.includes(k),camoCss(k),M.k<x.baj?`${nf(M.k)} / ${nf(x.baj)} bajas`:''))},
        // las del pase de batalla, aparte: se ponen como cualquier camuflaje, pero se ganan subiendo el pase
        (()=>{const P=Object.entries(CAMOS).filter(([,x])=>x.pase&&(!x.only||x.only===id)),n=P.filter(([k])=>tienePase(k)).length;
          return{k:'pase',n:'Pieles del pase',pon:CAMOS[skin]?.pase?CAMOS[skin].name:n+' de '+P.length,nota:'Se ganan subiendo de nivel el pase de batalla. Las que tienes se ponen como cualquier camuflaje.',
            L:P.map(([k,x])=>tienePase(k)?it('camo',k,x,skin===k,true,camoCss(k)):`<button class="it no" disabled><i class="an" style="background:${camoCss(k)};filter:grayscale(1) brightness(.5)"></i>${x.name}<small>En el pase de batalla</small></button>`)};})(),
        ...(id==='cuchillo'?[]:[(()=>{const L=Astral.tiene(id),nom=k=>k==='astral'?'Astral (forjada)':CAMOS[k]?.name||k;
          return{k:'zombis',n:'Pieles de Zombis',pon:L.length?L.length+' de '+Astral.coleccion.length:'Ninguna',
            nota:'Tu colección: salen en Zombis al darle un elemento astral al arma o forjarla. Solo se llevan en Zombis; en las partidas normales va la pintura que elijas arriba.',
            L:Astral.coleccion.map(k=>`<button class="it ${L.includes(k)?'':'no'}" disabled><i class="an" style="background:${k==='astral'?'linear-gradient(135deg,#07041a,#6b5bff 60%,#cfc4ff)':camoCss(k)};${L.includes(k)?'':'filter:grayscale(1) brightness(.5)'}"></i>${nom(k)}<small class="${L.includes(k)?'ok':''}">${L.includes(k)?'Conseguida':'Sin conseguir'}</small></button>`)};})()]),
        {k:'charm',n:'Amuleto',pon:CHARMS[c.charm]?.name,L:Object.entries(CHARMS).map(([k,x])=>it('charm',k,x,c.charm===k,!x.price||M.c.includes(k)))}
      ];
      const lado=this.lado==='aspecto'||!partes.length?'aspecto':'partes',H=lado==='aspecto'?aspecto:partes,ab=this.abre===''?'':H.some(q=>q.k===this.abre)?this.abre:H[0].k;
      const ref=id==='cuchillo'||pr||alternativas[eqs[hueco]]?id:eqs[hueco],base=rendimiento(stats(ref,cfg(ref),val));
      const bars=rendimiento(s).map(({n,v,max,u},i)=>{
        const delta=+(v-base[i].v).toFixed(2),mejor=n==='Recarga'?delta<0:delta>0;
        return `<div><span>${n}</span><b>${coma(v)}${u}</b>${delta?`<small class="${mejor?'ok':'peor'}">${delta>0?'+':'−'}${coma(Math.abs(delta))}</small>`:''}
          <div class="bar"><i style="transform:scaleX(${clamp(v/max,0,1)})"></i></div></div>`;
      }).join('');
      const boton=pr?this.compra():id==='cuchillo'?'<p class="note">Siempre lo llevas: sácalo con el 3 o da un tajo rápido con la V.</p>':eqs.includes(id)?`<button class="big" disabled>Equipada como ${hueco?'secundaria':'principal'}</button>`:tengo(id)?`<button class="big" data-a="equip" data-v="${id}">Equipar y cerrar</button>`:`<button class="big buy" data-a="buy" ${S.gold<w.price?'disabled':''}>${S.gold<w.price?`Te faltan ${$$(w.price-S.gold)}`:`Comprar y equipar · ${$$(w.price)}`}</button>`;
      el.innerHTML=head+list+`<div class="ce">
        <h1>${w.name}</h1><p>${w.type}${!own&&tengo(id)?' · Prestada':''}</p>
        ${own?`<button class="dominio" data-a="progreso">${nf(M.k)} bajas${sig?' · '+sig.name+' '+nf(M.k)+'/'+nf(sig.baj):''} ›</button>`:''}
        <div class="visor"></div>
        <div class="giro">Arrastra para girar <button data-a="perfil">Vista lateral</button></div>
        <div class="datos">
          ${pr||id!==ref?`<small>Comparación con ${WEAPONS[ref].name}${pr?' sin cambios':' equipada'}</small>`:''}
          <div class="medidas">${bars}</div><p>${s.v?matar(s)+'<br>':''}Atraviesa: ${atraviesa(s).toLowerCase()}</p>
        </div>
        <div class="ft">${boton}</div></div>
      <div class="cu"><nav class="lados">${[['partes','Accesorios'],['aspecto','Aspecto']].filter(([k])=>k==='aspecto'||partes.length).map(([k,n])=>`<button data-a="lado" data-v="${k}" class="${k===lado?'on':''}" aria-pressed="${k===lado}">${n}</button>`).join('')}</nav>
      ${lado==='partes'?`<p class="note"><b>De serie</b> · ${DOMINIO[id].nota}</p>`:''}
      ${H.map(q=>`<section class="hue"><button data-a="abre" data-v="${q.k}" aria-expanded="${q.k===ab}"><span>${q.n}</span><b>${q.pon||'Sin poner'}</b><svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.500l5 5 5-5"/></svg></button>${q.k===ab?`${q.nota?`<p class="note">${q.nota}</p>`:''}<div class="gr b">${q.L.join('')}</div>`:''}</section>`).join('')}
      <p class="note">${net.justo&&lado==='partes'?'En esta sala las armas van igualadas: solo puedes cambiar la mira.':'Pulsa algo para probarlo en el arma. No gastas oro hasta que le das a Comprar.'}</p></div>`;
      this.abierto=ab;this.app.preview(id,ve);}
    [...el.querySelectorAll('.li,.cu')].forEach((x,i)=>x.scrollTop=keep[i]||0);vuelve();}
  settings(back){const vuelve=foco('#pau');this.back=back;this.show('pau');const s=S.set,r=(k,n,a,b,st,f)=>`<label class="op"><span>${n}</span><div class="des"><input type="range" data-k="${k}" min="${a}" max="${b}" step="${st}" value="${s[k]}"><output>${f(s[k])}</output></div></label>`,sg=(k,n,L)=>grupo('opt',n,k,L,s[k]);
    const T={control:['Control',()=>`<label class="op"><span>Sensibilidad</span><input id="sv" data-k="sv" inputmode="decimal" autocomplete="off" maxlength="6" value="${String(s.sv).replace('.',',')}"></label><p class="note">Usa la escala habitual de los shooters tácticos: puedes copiar tu número de otros juegos.</p>${r('apunta','Al apuntar',.3,2,.05,F.apunta)}${r('lupa','Con mira telescópica',.3,2,.05,F.lupa)}<p class="note">Más bajo, más lento y preciso. 100 % es lo normal para cada mira.</p>
        ${sg('invy','Ratón arriba y abajo',[[0,'Normal'],[1,'Invertido']])}${sg('invx','Ratón a los lados',[[0,'Normal'],[1,'Invertido']])}${sg('cruz','Mira',[[0,'Fija'],[1,'Dinámica']])}`],
      imagen:['Imagen y sonido',()=>`${r('vol','Volumen',0,1,.05,F.vol)}${r('mus','Música del menú',0,1,.05,F.mus)}${sg('q','Calidad',[[0,'Baja'],[1,'Media'],[2,'Alta']])}${sg('res','Resolución',[[0,'Automática'],[.75,'75 %'],[1,'100 %']])}<p class="note">Gráfica: ${window.AETHER?.gpu||"desconocida"}${/intel|uhd|iris/i.test(window.AETHER?.gpu)&&!/nvidia|geforce|radeon/i.test(window.AETHER?.gpu)?' · es la integrada (la floja): cierra el juego y ábrelo con Jugar.bat para usar la potente':''}</p>${sg('borde','Borde de enemigos',[[1,'Rojo'],[2,'Amarillo'],[3,'Morado'],[0,'Sin borde']])}${r('fov','Campo de visión',65,105,1,F.fov)}<p class="note">Tarjeta gráfica: ${esc(this.app.gpu)}</p>`]};
    T.cuenta=['Tu cuenta',()=>`<p class="note cu">Aquí tienes dos cuentas separadas, cada una con sus armas, skins, oro y bajas. Cambiar de una a otra no borra nada.</p><div class="acts">${[[1,'Principal'],[2,'Secundaria']].map(([n,t])=>`<button data-a="cuUsa" data-v="${n}" class="${CUENTA===n?'on p':''}" aria-pressed="${CUENTA===n}">${t}${CUENTA===n?' · en uso':''}</button>`).join('')}</div><p class="note cu">Para traer aquí la cuenta del enlace del otro ordenador: ábrelo, ve a Ajustes > Tu cuenta y pulsa <b>Copiar mi cuenta</b>. Luego, en este juego, elige la cuenta Secundaria, pégala abajo y pulsa <b>Juntar</b>. Para llevar de vuelta lo que ganes, haz lo mismo al revés. Al juntar se suma lo de las dos y no se pierde nada.</p><div class="acts"><button data-a="cuCopia">Copiar mi cuenta</button></div><textarea id="cuTxt" class="cuenta" rows="4" spellcheck="false" placeholder="Pega aquí la cuenta del otro juego (Ctrl+V)"></textarea><div class="acts"><button class="p" data-a="cuPega">Juntar con esta cuenta</button></div>`];
    // creditos de lo que no hemos hecho nosotros (la licencia CC BY obliga a citar al autor)
    T.creditos=['Créditos',()=>`<p class="note">Aether lo hacen Dani y Carlos.</p><p class="note">Árboles y rocas del Battle Royale: <b>Stylized Nature MegaKit</b> de <b>Quaternius</b> (<a href="https://quaternius.com/packs/stylizednaturemegakit.html" target="_blank" rel="noopener">quaternius.com</a>, CC0) y <b>Nature Kit</b> de <b>Kenney</b> (<a href="https://kenney.nl/assets/nature-kit" target="_blank" rel="noopener">kenney.nl</a>, CC0).</p><p class="note">Muebles del banco, el hospital, el laboratorio y el centro comercial: <b>Furniture Kit</b> de <b>Kenney</b> (<a href="https://kenney.nl/assets/furniture-kit" target="_blank" rel="noopener">kenney.nl</a>, CC0).</p><p class="note">Casas de madera del Battle Royale: <b>Retro Modular House Pack</b> de <b>ElegantCrow</b> (<a href="https://elegantcrow.itch.io/retro-modular-house-pack" target="_blank" rel="noopener">elegantcrow.itch.io</a>), dominio público (CC0). Texturas de AmbientCG.</p><p class="note">Edificios de ciudad, aparatos de aire y letreros: <b>Ultimate Buildings Pack</b> de <b>Quaternius</b> (<a href="https://quaternius.com" target="_blank" rel="noopener">quaternius.com</a>), dominio público (CC0).</p><p class="note">Aspecto «Robot»: <b>"SciFi Robot"</b> de <b>wei66655544</b> (<a href="https://skfb.ly/6trKT" target="_blank" rel="noopener">skfb.ly/6trKT</a>), con licencia <a href="http://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">Creative Commons Atribución 4.0</a>. Adaptado: con esqueleto para moverse y texturas más pequeñas.</p><p class="note">Aspecto «Soldado»: <b>"Polish soldier"</b> de <b>buh</b> (<a href="https://skfb.ly/oHxtJ" target="_blank" rel="noopener">skfb.ly/oHxtJ</a>), con licencia <a href="http://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">Creative Commons Atribución 4.0</a>. Adaptado para el juego: sin su fusil, con menos polígonos y texturas más pequeñas.</p><p class="note">Soldados de las partidas: <b>"Polish soldier"</b> y <b>"Forest soldier (outdated)"</b> (<a href="https://skfb.ly/oRSxq" target="_blank" rel="noopener">skfb.ly/oRSxq</a>), los dos de <b>buh</b>, con licencia <a href="http://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">Creative Commons Atribución 4.0</a>, adaptados de la misma forma.</p><p class="note">La Caldera (zombis): <b>"Steam Punk Revolver"</b> de <b>A18K</b> (<a href="https://skfb.ly/6XvTq" target="_blank" rel="noopener">skfb.ly/6XvTq</a>), con licencia <a href="http://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">Creative Commons Atribución 4.0</a>.</p><p class="note">Pintura «Llanero estelar»: <b>"SciFi Lever Action Rifle"</b> de <b>Pippa</b> (<a href="https://skfb.ly/oEWYs" target="_blank" rel="noopener">skfb.ly/oEWYs</a>), con licencia <a href="http://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">Creative Commons Atribución 4.0</a>.</p>`];
    if(!T[this.aj])this.aj='control';
    $('#pau').innerHTML=`<div class="box ajustes"><h2>Ajustes</h2><nav class="lados" aria-label="Apartados">${Object.entries(T).map(([k,[n]])=>`<button data-a="aj" data-v="${k}" class="${k===this.aj?'on':''}" aria-pressed="${k===this.aj}">${n}</button>`).join('')}<button data-a="ctl">Controles</button></nav><div class="cuerpo">${T[this.aj][1]()}</div><div class="acts"><button class="p" data-a="back">Listo</button></div></div>`;vuelve();}
  // ---------- pase de temporada: las temporadas, tu nivel, la barra de experiencia, los 30 premios y los retos del día ----------
  pase(back){this.back=back;this.show('pau');const d=pase(),ya=Math.min(d.t,TEMPORADAS.length-1),ver=this.paseT??ya,T=TEMPORADAS[ver],n=nivelPase(),max=n>=PASE.niveles,en=d.xp-n*PASE.xp;
    const hecho=i=>ver<ya||ver===ya&&i<=d.n,caja=(p,i)=>{const css=p.k==='camo'?camoCss(p.id):p.k==='efecto'?EFECTOS[p.id]?.css:'';
      return `<li class="${hecho(i)?'hecho':''}${ver===ya&&i===n+1?' sig':''}${ver>ya?' cerrado':''}"><b>${i}</b><i${css?` style="background:${css}"`:''} class="${p.k}"></i><span>${nombrePremio(p)}</span></li>`;};
    const barra=ver<ya?`<div class="barra"><b>Nivel ${PASE.niveles}</b><div><i style="width:100%"></i></div><small>¡Temporada completada!</small></div>`
      :ver>ya?`<p class="note cerrada">Se abre cuando acabes la ${TEMPORADAS[ver-1].nombre}. Lo que ganes de más al final pasa a esta.</p>`
      :`<div class="barra"><b>Nivel ${n}</b><div><i style="width:${max?100:Math.round(en/PASE.xp*100)}%"></i></div><small>${max?'¡Pase completo!':`${nf(en)} / ${nf(PASE.xp)} para el nivel ${n+1}`}</small></div>`;
    const R=retosPase().map(r=>`<li class="${r.ok?'hecho':''}"><span>${r.txt}</span><div><i style="width:${Math.round(r.v/r.n*100)}%"></i></div><small>${r.ok?'¡Hecho!':`${r.v} / ${r.n}`}</small><b>+${nf(r.xp)}</b></li>`).join('');
    $('#pau').innerHTML=`<div class="box pase"><h2>Pase de temporada</h2><nav class="temps" aria-label="Temporadas">${TEMPORADAS.map((x,i)=>`<button data-a="paseT" data-v="${i}" class="${i===ver?'on':''}" aria-pressed="${i===ver}">${x.nombre}${i<ya?' ✓':i>ya?' 🔒':''}</button>`).join('')}</nav>
      <p class="note">Subes jugando en cualquier modo: ${PASE.baja} por baja (+${PASE.cabeza} a la cabeza), ${PASE.partida} por partida y ${PASE.victoria} más si ganas. Cada nivel son ${nf(PASE.xp)}. Los premios se cobran solos al subir.</p>
      ${barra}<ol class="premios">${T.premios.map((p,i)=>p?caja(p,i):'').join('')}</ol>
      <h3>Retos de hoy <small>se renuevan a medianoche</small></h3><ul class="retos">${R}</ul><div class="acts"><button class="p" data-a="back">Listo</button></div></div>`;
    $('#pau .premios .sig')?.scrollIntoView({block:'nearest',inline:'center'});}
  controls(back){this.back=back;this.show('pau');
    const G=[['Moverte',[['W A S D','Andar'],['Mayús + W','Correr'],['Espacio','Saltar'],['C','Agacharte'],['Mayús + C','Deslizarte al correr']]],
      ['Disparar',[['Clic_izq.','Disparar'],['Clic_der.','Apuntar'],['R','Recargar'],['Y','Mirar el arma'],['E','Granada'],['G','Granada de humo'],['X','Granada cegadora'],['V','Cuchillada rápida'],['Q','Sobrecargar el núcleo']]],
      ['Armas',[['1 / 2','Principal y secundaria'],['Rueda','Cambiar de arma'],['3','Cuchillo: corres más'],['Clic_rueda','Marcar en Batalla real y cooperativo'],['Mayús + Clic_rueda','Habilidad de clase'],['B','Armería']]],
      ['Rachas y partida',[...Object.values(RACHAS).map(r=>[String(r.tecla),`${r.n}, con ${r.bajas} bajas o asistencias sin morir`]),['F','Bomba (mantener), comprar en zombis o elegir prueba'],['G','Iconos de los puestos en zombis'],['Z','Radio trampa en zombis'],['T','Ver a tu personaje'],['Tab','Clasificación'],['Esc','Pausa']]]];
    $('#pau').innerHTML=`<div class="box controles"><h2>Controles</h2><div class="ks">${G.map(([t,L])=>`<section><h3>${t}</h3><dl>${L.map(([k,n])=>`<div><dt>${TEC(k)}</dt><dd>${n}</dd></div>`).join('')}</dl></section>`).join('')}</div><p class="note">Las balas atraviesan paredes finas según el arma: un subfusil cruza una caja de madera; un fusil de precisión, casi cualquier muro. Al otro lado llegan con menos daño.</p><div class="acts"><button class="p" data-a="back">Listo</button></div></div>`;}
  pause(){this.show('pau');const g=this.app.game;$('#pau').innerHTML=`<div class="box pausa"><h2>Pausa</h2><p class="note">${this.app.def.name}, ${modeN[g.mode].toLowerCase()}.${g.net?' La partida sigue en marcha.':''}</p><div class="acts"><button class="p" data-a="resume">Seguir jugando</button>${g.campo?'<button data-a="campo">Elegir prueba</button>':''}${g.z?'':'<button data-a="arm">Armería</button>'}<button data-a="set">Ajustes</button><button data-a="ctl">Controles</button><button class="sal" data-a="quit">Salir al menú</button></div></div>`;}
  // de que va cada cosa que se puede pulsar en la armeria: hueco, lista de lo comprado, precio y si ya es tuya
  pieza(a,v){const id=this.sel,M=mio(id),q=(k,L,x,p,has)=>({a,v,k,L,x,p,has:has||L.includes(v)||!p});if(a==='gear')return q('',S.gear,GEAR[v],GEAR[v].price);if(a==='efecto')return q('',S.efs,EFECTOS[v],EFECTOS[v].price);
    if(a==='skin')return q('skin',M.s,SKINS[v],SKINS[v].price);if(a==='camo')return{...q('skin',M.s,CAMOS[v],CAMOS[v].price),faltan:Math.max(0,CAMOS[v].baj-M.k)};if(a==='charm')return q('charm',M.c,CHARMS[v],CHARMS[v].price);if(a==='esp'){
      const x=ESP[id][v],item=q('esp',M.p,x,precio(id,x));
      if(x.baj){item.faltan=Math.max(0,x.baj-M.k);item.has=!item.faltan;}
      return item;
    }
    if(a==='optic')return q('optic',M.p,OPTICS[v],OPTICS[v].price?precio(id,OPTICS[v]):0,(WEAPONS[id].optic||'hierro')===v);if(a.startsWith('part-')){const k=a.slice(5);return q(k,M.p,PARTS[k][v],precio(id,PARTS[k][v]));}return null;}
  // lo que estas viendo sin haberlo comprado, con su boton
  compra(){const q=this.pieza(this.pr.a,this.pr.v),own=!q.k||S.w.includes(this.sel)||this.sel==='cuchillo',no=!own?'Antes compra el arma':q.has?'':q.faltan?`Te faltan ${nf(q.faltan)} bajas`:S.gold<q.p?`Te faltan ${$$(q.p-S.gold)}`:'';
    return`<div class="cmp"><small>${q.k?'Lo estás viendo, aún no es tuyo':'Aún no es tuyo'}</small><b>${q.x.name}</b><div><button class="big buy" data-a="prok" ${no?'disabled':''}>${no||`Comprar · ${$$(q.p)}`}</button><button class="nop" data-a="prno">Dejarlo</button></div></div>`;}
  buyThen(L,k,price){if(L.includes(k)||!price)return true;if(S.gold<price){sfx.ui(2);return false;}S.gold-=price;L.push(k);sfx.buy();save();return true;}
  click(e){const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a,v=b.dataset.v,A=this.app;sfx.ui(1);const c=cfg(this.sel),own=S.w.includes(this.sel)||this.sel==='cuchillo';
    if(a==='duelo'&&!net.sala&&net.host)net.op.diff=S.set.diff;if(a==='duelo')net.abre(),this.duelo();if(a==='dentra'){net.motivo='';net.abre();this.duelo();}if(a==='dsal'){net.sal();net.motivo='';this.menu();}if(a==='dgo')net.empieza();if(a==='dcopia')this.copiaDir(b);if(a==='dop'&&net.host){const q=b.dataset.k;net.op[q]=q==='modo'?v:+v;if(q==='diff'){S.set.diff=+v;save();}if(q==='modo'){net.op.map=mapasDe(v)[0][0];net.op.lim=0;}net.opciones();this.duelo();}
    if(a==='dmas')net.empieza(+v);if(a==='dsala'){net.manda({t:'sala'});A.aSala();}if(a==='listo'){A.completa?.();A.lock();$('#pau').innerHTML=`<div class="box aviso"><h2>Listo</h2><p class="note">Esperando a ${esc(net.rival?.nom||'tu rival')}…</p></div>`;net.yoListo();}
    if(a==='uno'){if(A.running)A.quit();this.duelobot();}if(a==='oeste'){if(A.running)A.quit();uno().map=ARENAS.findIndex(m=>m.id==='oeste');save();this.duelobot();}if(a==='ugo')A.uno();if(a==='umenu'){if(this.vista==='reglas')this.modos();else this.raiz();}if(a==='modos')this.modos();if(a==='entrar')this.entrar();if(a==='uarm'){A.openArmory();A.from='uno';}if(a==='uop'){const k=b.dataset.k;if(k==='diff')S.set.diff=+v;else uno()[k]=k==='arma'?v:+v;save();this.duelobot();}if(a==='modo'){this.modo=S.modo=v;this.vista='reglas';save();this.menu();}if(a==='cuUsa'){if(+v!==CUENTA)usaCuenta(+v);return;}if(a==='cuCopia'){const c=codigoCuenta(),t=$('#cuTxt');t.value=c;t.focus();t.select();let ok=false;try{ok=document.execCommand('copy');}catch{}navigator.clipboard?.writeText?.(c).catch(()=>{});this.toast(ok||navigator.clipboard?'Cuenta copiada: pégala en el otro juego, en Ajustes > Tu cuenta':'Cópiala con Ctrl+C');}if(a==='cuPega'){const n=juntaCuenta($('#cuTxt').value);if(n==null){this.toast('Ese texto no es una cuenta de Aether');return;}this.toast(n?'Cuenta juntada: '+n+' cosas nuevas':'Cuenta juntada');setTimeout(()=>location.reload(),1200);}if(a==='aj'){this.aj=v;this.settings(this.back);}
    if(a==='poder'){Astral.cambia();this.menu();return;}if(a==='play')A.play(this.map);if(a==='zom')A.play(ZOM);if(a==='br')A.br();if(a==='guerra')A.guerra();if(a==='franco')A.franco();if(a==='tiro')A.tiro();if(a==='campo')this.campo();if(a==='pase'){this.paseT=null;this.pase(A.running?'pause':'menu');}if(a==='paseT'){this.paseT=+v;this.pase(this.back);}if(a==='prueba')A.prueba(v);if(a==='top'){ops()[b.dataset.k]=+v;save();this.campo();}if(a==='arm')A.openArmory();if(a==='set')this.settings(A.running?'pause':'menu');if(a==='ctl')this.controls(A.running?'pause':'menu');if(a==='back')this.back==='pause'?A.game.campo?this.campo():this.pause():this.menu();if(a==='resume')A.resume();if(a==='quit')A.quit();if(a==='map'){this.map=S.map=+v;save();this.menu();}if(a==='tipo'){S.tipo=v;this.map=S.map=mapaPara(v,this.map);save();this.menu();}if(a==='diff'){S.set.diff=+v;save();this.menu();}if(a==='close'){this.pr=null;A.closeArmory();}if(a==='next')A.next();if(a==='repite')A.repite();
    if(a==='una'){S.set[b.dataset.k]=v;save();this.menu();return;}
    if(a==='opt'){S.set[b.dataset.k]=+v;save();A.applySettings();this.cur==='menu'?this.menu():this.settings(this.back);}
    if(a==='rol'){
      S.rol=v;save();if(A.running&&A.game.campo)naceClase(A.game);
      return this.armory();
    }
    if(a==='verEspecial'){this.verEspecial=v;return this.armory();}
    if(a==='especial'&&alternativas[v])return this.equip(v);
    if(a==='tab'){this.pr=null;this.tab=v;this.armory();}if(a==='perfil')return A.profile();
    if(a==='progreso'){this.pr=null;this.lado='aspecto';this.abre='camo';this.armory();$('#arm .cu').scrollTop=0;return;}
    if(a==='clase'){
      const lista=catalogo(v);
      this.sel=lista.find(([i])=>EQ().includes(i))?.[0]||lista[0][0];
      this.pr=null;this.clase=v;this.armory();$('#arm .li').scrollTop=0;}if(a==='hueco'){this.pr=null;this.clase=null;this.sel=EQ()[v];this.armory();$('#arm .li').scrollTop=0;}if(a==='lado'){this.pr=null;this.lado=v;this.abre=undefined;this.armory();}if(a==='abre'){this.pr=null;this.abre=v===this.abierto?'':v;this.armory();}if(a==='sel'){this.pr=null;this.sel=v;this.tab='armas';this.armory();}
    if(a==='buy'&&this.buyThen(S.w,this.sel,WEAPONS[this.sel].price)){return this.equip(this.sel,false);}if(a==='equip'&&tengo(v))return this.equip(v);
    // lo que no es tuyo solo se enseña; se compra con su boton
    if(a==='prno'){this.pr=null;this.armory();}
    if(a==='prok'&&this.pr){const q=this.pieza(this.pr.a,this.pr.v);if(q.k&&!own||q.faltan||!this.buyThen(q.L,q.v,q.p))return;this.pr=null;if(q.k){c[q.k]=q.v;return this.ch();}if(q.a==='gear')A.game.p.max=vidaBase(A.game.val)+(A.game.gear('chaleco')?25:0);else S.ef=q.v;save();return this.armory();}
    const q=this.cur==='arm'&&this.pieza(a,v);if(q&&!(q.has&&(own||!q.k))){const ya=this.pr&&this.pr.a===a&&this.pr.v===v;this.pr=ya?null:{a,v,k:q.k};return this.armory();}if(q)this.pr=null;
    if(a==='aspecto'){A.aspecto(v);$('#av').src=retrato();return this.armory();}
    if(a==='gear')this.armory();if(a==='efecto'){S.ef=v;save();this.armory();}
    if(!own)return;const M=mio(this.sel);if(a==='forma'&&CUCHILLOS[v]){c.forma=v;this.ch();}if(a==='skin'&&this.buyThen(M.s,v,SKINS[v].price)){c.skin=v;this.ch();}
    if(a==='camo'&&(M.s.includes(v)||M.k>=CAMOS[v].baj)&&this.buyThen(M.s,v,CAMOS[v].price)){c.skin=v;this.ch();}
    if(a==='esp'){if(M.k<(ESP[this.sel][v].baj||0))return;if(c.esp===v){delete c.esp;this.ch();}else if(this.buyThen(M.p,v,precio(this.sel,ESP[this.sel][v]))){c.esp=v;this.ch();}}
    if(a==='optic'){const d=WEAPONS[this.sel].optic||'hierro';if(d===v||this.buyThen(M.p,v,precio(this.sel,OPTICS[v]))){c.optic=v;this.ch();}}
    if(a.startsWith('part-')){const k=a.slice(5);if(c[k]===v){delete c[k];this.ch();}else if(this.buyThen(M.p,v,precio(this.sel,PARTS[k][v]))){c[k]=v;this.ch();}}
    if(a==='charm'){if(c.charm===v){delete c.charm;this.ch();}else if(this.buyThen(M.c,v,CHARMS[v].price)){c.charm=v;this.ch();}}}
  ch(){save();this.armory();this.app.dirty=true;}
  // cerrar=false: tras comprar se equipa pero te quedas en la armeria para seguir mirando
  equip(id,cerrar=true){
    const g=this.app.game,extra=alternativas[id],hueco=extra?huecoDe(id):WEAPONS[id].slot;
    if(!extra)EQ()[hueco-1]=id;
    S[hueco===1?'principalExtra':'secundariaExtra']=extra?id:null;
    if(this.app.running&&!g.z){
      equipaEspecial(g,extra?id:null,hueco);
      g.p.slot=hueco===1?g.p.principal:g.p.secundaria;
      g.p.ant=hueco-1;
    }
    save();this.pr=null;this.app.dirty=true;sfx.click(1800,.7);if(cerrar)this.app.closeArmory();else this.armory();}
  input(e){if(e.target.id==='nom'){S.nom=e.target.value.trim().slice(0,14);save();net.saluda();return;}const k=e.target.dataset.k;if(!k)return;if(k==='sv'){const n=parseFloat(e.target.value.replace(',','.'));if(n>=.01&&n<=20){S.set.sv=n;save();}return;}S.set[k]=+e.target.value;e.target.nextElementSibling.textContent=F[k](S.set[k]);if(k==='vol')setVol(S.set.vol);save();}
  // ---------- HUD ----------
  newMatch(g){
    g.marca=g.marcaAliada=null;
    $('#pinPropio')?.remove();$('#pinEquipo')?.remove();
    $('#hud').insertAdjacentHTML('beforeend','<div id="pinPropio" class="brpin" hidden></div><div id="pinEquipo" class="brpin" hidden></div>');
    $('#zn')?.remove();if(!g.br)BRH.limpia();$('#historiaZ')?.remove();$('#poderZ')?.remove();if(g.z)$('#hud').insertAdjacentHTML('beforeend','<div id="poderZ" style="position:absolute;bottom:138px;left:20px;white-space:pre-line;background:#0b101ec4;color:#bceaff;padding:4px 9px;border-left:2px solid #78caff"></div>');this.g=g;this.show(null);$('#kf').innerHTML='';$('#pop').innerHTML='';$('#dead').style.display='none';$('#tags').innerHTML='';$('#marcas').innerHTML='';this.mk={};this.banda('');$('#obj').hidden=$('#acc').hidden=true;this.tg=[];if(!g.br)for(const e of g.ents)if(!e.player&&e.team===0){const b=document.createElement('b');b.textContent=e.name;$('#tags').append(b);this.tg.push([e,b]);}this.c={};for(const k of['zp','zb'])$('#'+k).style.display='none';$('#zx').innerHTML='';if(!g.br)this.miniMap();this.weapon(g.p);}
  countdown(c){if(this.g.o){$('#cd').innerHTML=c>1&&!this.g.esp?`${O.titulo(this.g)||modeN[this.g.mode]}<small>${O.papel(this.g)}</small><b>${Math.ceil(c-1)}</b>`:'';return;}$('#cd').innerHTML=c>1&&!this.g.esp?`${this.g.def.name}<small>${this.g.br?'Batalla real · '+['','solos','dúos','tríos','escuadras de 4'][this.g.br.tam]:this.g.z?'Aguanta todas las rondas que puedas':this.g.uno?`Ronda ${this.g.uno.n} · ${this.g.scores.join(' a ')}`:modeN[this.g.mode]+(this.g.fi?' · '+Fi.meta(this.g):this.g.limit===Infinity?' · gana quien más bajas haga':' · primero en llegar a '+this.g.limit)}</small><b>${Math.ceil(c-1)}</b>`:'';}
  go(){$('#cd').innerHTML='';if(this.g.o)this.toast(O.papel(this.g));else if(this.g.fi)this.toast(Fi.papel(this.g));else if(this.g.br)this.toast(this.g.br.gue?.fr?'¡Francotiradores! Primer bando en llegar a 30 bajas':this.g.br.gue?'¡A la guerra! Conquista las zonas A-E':'Pulsa F para saltar cuando quieras');else if(!this.g.z&&!this.g.uno)this.toast(this.g.mode==='duelo'?'¡A por '+this.g.riv.name+'!':this.g.mode==='tdm'?'¡A por el otro equipo!':'¡Todos contra todos!');if(this.g.una)this.toast('Esta partida, todos con '+WEAPONS[this.g.una].name);}
  spawned(){$('#dead').style.display='none';this.ammo(this.g?.p||this.app.game.p);}
  weapon(p){$('#wn').textContent=p.st.name;const s=$('#scope');s.className=p.st.op.scope===2?'n':'';if(p.st.op.scope)s.innerHTML=visor(p.st.op);this.ammo(p);}
  ammo(p){if(this.app.game?.br)return BRH.ammo(this,p);const a=p.am[p.slot];if(!a||!p.st)return;$('#an b').textContent=p.id==='duales'?(a.manos||[12,12]).join(' · '):p.slot===2||p.slot===3?'':p.over>0?'∞':a.n;$('#an span').textContent=p.slot>=2?'':'/ '+(p.st.rocket?Math.max(0,p.cohetes-a.n):this.app.game.z?a.r:p.st.mag);$('#an').className=p.slot<2&&a.n<=p.st.mag*.25&&!(p.over>0)?'lo':'';const G=this.app.game,q=G.z?G.eq():G.fi?.eq?[G.fi.eq[0]].filter(x=>x!=='cuchillo'):equipadas(G.eq());const tk=(k,n)=>`<span><kbd>${k}</kbd>${n}</span>`;$('#eq').innerHTML=[0,1].filter(i=>i!==(p.slot>=3?0:p.slot)&&q[i]).map(i=>tk(i+1,WEAPONS[q[i]].name)).join('')+(p.slot===2||this.app.game.z?'':tk(3,'Cuchillo'))+(p.slot===3?tk('M2','Cubrir')+tk('M1','Golpear'):tk('V','Cuchillada'))+(G.fi?'':tk('E',p.nades===1?'1 granada':p.nades+' granadas'))+(G.z||!p.tac||G.fi?'':Object.entries(TACTICAS).map(([k,q])=>tk(q.tecla,p.tac[k]+' '+q.n.toLowerCase())).join(''))+(this.app.game.z&&p.sen?tk('Z',p.sen===1?'1 radio':p.sen+' radios'):'');}
  shot(){this.sp=Math.min(26,this.sp+5);}
  hit(h,k,muro=false){
    const clase=marca(this,h,k,muro);
    if(clase===null)return;
    const e=$('#hm');
    e.className=clase;
    this.pulso?.cancel();
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      this.pulso=e.animate([{transform:'scale(1.38)'},{transform:'scale(.89)',offset:.6},{transform:'scale(1)'}],{duration:k?170:105,easing:'ease-out'});
  }
  hurt(from){this.dm=1;const d=document.createElement('div');d.className='di';$('#hud').append(d);const f={x:from.x,z:from.z},t0=performance.now();const s=()=>{const k=(performance.now()-t0)/1100;if(k>=1)return d.remove();const p=this.app.game.p,a=Math.atan2(-(f.x-p.pos.x),-(f.z-p.pos.z));d.style.transform=`rotate(${p.yaw-a}rad)`;d.style.opacity=1-k;requestAnimationFrame(s);};s();}
  killed(e,h,g,by,med=[]){const P=$('#pop');if(med.length){const m=document.createElement('div');m.className='m';m.textContent=med.join(' · ');P.append(m);setTimeout(()=>m.remove(),1900);}if(by.multi>1||by.streak===5||by.streak===10){const m=document.createElement('div');m.className='m';m.textContent=by.streak===10?'¡Leyenda!':by.streak===5?'Racha de 5':['','','Doble baja','Triple baja','Cuádruple baja'][by.multi]||'¡Imparable!';P.append(m);setTimeout(()=>m.remove(),1900);}const d=document.createElement('div');d.innerHTML=`${h?'Tiro a la cabeza':'Eliminado'} · ${esc(e.name)}<b>+${g}${ORO}</b>`;P.append(d);while(P.children.length>4)P.firstChild.remove();setTimeout(()=>d.remove(),1900);}
  died(by,s,h){const d=$('#dead');d.style.display='block';d.querySelector('small').textContent=by&&by!==this.g.p?'Te ha eliminado':'Te has eliminado tú';d.querySelector('b').textContent=by&&by!==this.g.p?by.name:'Tu propia explosión';d.querySelector('em').textContent=(by&&!by.player&&!by.rem&&by.perfil?perfil(by).n+' · ':'')+(s.name||'')+(h?' · en la cabeza':'');}
  feed(by,e,s,h){const c=x=>x.team<0?'':'t'+x.team,d=document.createElement('div');if(by?.player||e.player)d.className='me';d.innerHTML=`<span class="${by?c(by):''}">${by&&by!==e?esc(by.name):''}</span><em>${esc(s.name||'')}${h?' <i class="cab" role="img" aria-label="a la cabeza"></i>':''}</em><span class="${c(e)}">${esc(e.name)}</span>`;const k=$('#kf');k.append(d);while(k.children.length>6)k.firstChild.remove();setTimeout(()=>d.remove(),5500);}
  // fogonazo a pantalla completa
  destello(){const d=document.createElement('div');d.className='destello';$('#hud').append(d);setTimeout(()=>d.remove(),1600);}
  // premio de un objetivo o de una asistencia, en el mismo sitio que las bajas
  punto(t,n,r,racha=0){const P=$('#pop');if(racha===5||racha===10){const m=document.createElement('div');m.className='m';m.textContent=racha===10?'¡Leyenda!':'Racha de 5';P.append(m);setTimeout(()=>m.remove(),1900);}const d=document.createElement('div');d.innerHTML=`${esc(t)}<b>+${n}${ORO}</b>${r&&this.g?.racha?`<em>+${r} racha</em>`:''}`;P.append(d);while(P.children.length>4)P.firstChild.remove();setTimeout(()=>d.remove(),1900);}
  // resultado de la ronda o descanso
  banda(t,s=''){const e=$('#banda');e.hidden=!t;e.className=/perdida|Derrota/.test(t)?'mal':'';e.innerHTML=t?`${esc(t)}<small>${esc(s)}</small>`:'';}
  // letras y distancias de los objetivos sobre la partida; lo que queda fuera de la vista se pega al borde
  objetivos(g,set){
    const p=g.p,L=O.marcas(g),W=innerWidth,H=innerHeight,ve=g.state==='count'||g.state==='play',vistos=new Set();
    if(ve)for(const m of L){
      if(p.alive&&Math.hypot(m.p.x-p.pos.x,m.p.z-p.pos.z)<2.6&&m.q<=0)continue;
      let e=this.mk[m.id];if(!e){e=this.mk[m.id]={n:document.createElement('div')};e.n.innerHTML='<i></i><span></span>';$('#marcas').append(e.n);}
      vistos.add(m.id);
      V1.set(m.p.x,m.p.y+2.9,m.p.z).project(g.cam);let x=V1.x,y=V1.y;const atras=V1.z>1;if(atras){x=-x;y=-y;}
      const mx=1-70/W*2,my=1-130/H*2,f=Math.max(Math.abs(x)/mx,Math.abs(y)/my),fuera=atras||f>1;if(fuera){const k=1/Math.max(f,.001);x*=k;y*=k;}
      const d=Math.round(Math.hypot(m.p.x-p.pos.x,m.p.z-p.pos.z)),X=(x+1)/2*W|0,Y=(1-y)/2*H|0,cl=(m.due===0?'a':m.due===1?'e':'n')+(m.eq>=0?' q'+m.eq:'')+(fuera?' f':'')+(p.ads>.7&&!fuera?' ap':'');
      const s=`translate(${X}px,${Y}px) translate(-50%,-50%)`;if(e.s!==s)e.n.style.transform=e.s=s;
      if(e.c!==cl)e.n.className=e.c=cl;const q=Math.round(m.q*50)/50;if(e.q!==q){e.q=q;e.n.style.setProperty('--q',q);}
      const t=m.s+'|'+m.t+' · '+d+' m';if(e.t!==t){e.t=t;e.n.firstChild.textContent=m.s;e.n.lastChild.textContent=m.t+' · '+d+' m';}
    }
    for(const k in this.mk)if(!vistos.has(k)){this.mk[k].n.remove();delete this.mk[k];}
    const mira=!p.alive&&g.o.ve&&p.dt>2.4?`Viendo a ${g.o.ve.name} · clic para cambiar`:'';
    set('obj',mira||O.estado(g),v=>{const e=$('#obj');e.textContent=v;e.hidden=!v;});
    const a=O.accion(g);set('acc',a?a.t:'',v=>{$('#acc').hidden=!v;$('#acc span').innerHTML=v.replace('Mantén F','Mantén <kbd>F</kbd>');});if(a)set('acq',Math.round(a.q*100),v=>$('#acc .bar i').style.transform=`scaleX(${v/100})`);
    if(mira)$('#dead').style.display='none';
  }
  toast(t){const e=$('#toast');e.textContent=t;e.style.opacity=1;clearTimeout(this.tt);this.tt=setTimeout(()=>e.style.opacity=0,1900);}
  table(R,tdm){const g=this.g,ob=!!g?.o,esc2=g?.fi?.m==='escalada',as=!!g&&!g.z&&!g.campo&&g.ents.length>2,f=(L,c='')=>`<table class="tb2 ${c}"><thead><tr><th>#</th><th>Jugador</th>${esc2?'<th>Arma</th>':''}<th>Bajas</th>${as?'<th>Asist.</th>':''}<th>Cabeza</th>${as?'<th title="Bajas con granada">Granada</th><th title="Bajas con rachas y armas especiales">Habilidad</th>':''}<th>Muertes</th>${ob?'<th>Obj.</th>':''}<th>Oro</th></tr></thead><tbody>${L.map((e,i)=>`<tr class="${e.player?'me':''}"><td>${i+1}</td><td>${esc(e.name)}${e.perfil&&!e.player&&!e.rem?`<small class="perfil">${perfil(e).n}</small>`:''}</td>${esc2?`<td>${Math.min(e.nivel+1,g.fi.N)}/${g.fi.N}</td>`:''}<td>${e.k}</td>${as?`<td>${e.as||0}</td>`:''}<td>${e.hs}</td>${as?`<td>${e.kg||0}</td><td>${e.kh||0}</td>`:''}<td>${e.d}</td>${ob?`<td>${e.ob||0}</td>`:''}<td class="gold">${nf(e.gold)}</td></tr>`).join('')}</tbody></table>`;
    if(!tdm)return f(R);const q=[...R].sort((a,b)=>b.k-a.k);return`<div class="dos">${[0,1].map(t=>`<section class="t${t}"><h3>${t?'Rivales':'Tu equipo'}</h3>${f(q.filter(e=>e.team===t))}</section>`).join('')}</div>`;}
  // pantalla final comun: resultado, marcador, premio, tabla y botones
  fin({win,t,sc,p,tabla,pie='',acts}){document.exitPointerLock?.();this.show('end');const e=$('#end');e.className='scr '+(win>0?'w':win<0?'l':'');e.innerHTML=`<div class="fin"><h1>${t||(win>0?'Victoria':win<0?'Derrota':'Empate')}</h1>${sc?`<div class="marca"><span>${sc[0]}</span><b>${sc[1]}</b><i></i><b>${sc[2]}</b><span>${sc[3]}</span></div>`:''}<p>${p}</p>${tabla}${pie?`<p>${pie}</p>`:''}<div class="acts">${acts}<button data-a="arm">Armería</button><button class="sal" data-a="quit">Salir al menú</button></div></div>`;}
  end({win,rank,bonus,scores,mode,ya}){const g=this.g,premio=`Premio: <b class="gold">+${$$(bonus)}</b>`,vale=()=>this.app.running&&this.g===g&&g.state==='end';
    if(g.net)return void setTimeout(()=>{if(!vale()||!net.on)return;const eq=porEquipos(mode),M=mapasDe(mode),i=M.findIndex(([q])=>q===net.op.map),n=M[(i+1)%M.length],r=esc(g.riv.name);
      this.fin({win,t:g.fi?esc(Fi.titulo(g,win)):'',sc:g.fi?null:g.uno?['Tú',scores[0],scores[1],r]:eq?['Tu equipo',scores[0],scores[1],'Rivales']:['Tú',g.p.k,g.riv.k,r],p:premio,tabla:this.table(rank,eq),pie:net.host?'':`Esperando a que ${r} elija la siguiente…`,acts:net.host?`<button class="p" data-a="dmas" data-v="${net.op.map}">Revancha</button><button data-a="dmas" data-v="${n[0]}">Siguiente mapa: ${n[1].name}</button><button data-a="dsala">Cambiar reglas</button>`:''});},ya?0:1900);
    if(mode==='uno')return void setTimeout(()=>{if(!vale())return;const q=uno().r[S.set.diff];
      this.fin({win,sc:['Tú',scores[0],scores[1],esc(g.uno.b.name)],p:premio,tabla:this.table(rank),pie:`En ${DIFF[S.set.diff].n} llevas ${q.g} ${q.g===1?'ganado':'ganados'} y ${q.p} ${q.p===1?'perdido':'perdidos'}.`,acts:'<button class="p" data-a="ugo">Revancha</button><button data-a="uno">Cambiar reglas</button>'});},ya?0:1500);
    const n=MAPS[this.app.siguiente()],eq=porEquipos(mode);setTimeout(()=>{if(!vale())return;
      this.fin({win,t:g.fi?Fi.titulo(g,win):'',sc:eq?['Tu equipo',scores[0],scores[1],'Rivales']:null,p:(eq?'':`Has quedado en el puesto <b>${rank.indexOf(g.p)+1}</b> de ${rank.length}. `)+premio,tabla:this.table(rank,eq),pie:`Siguiente mapa: ${n.name}, ${modeN[mode].toLowerCase()}.`,acts:'<button class="p" data-a="next">Siguiente partida</button><button data-a="repite">Repetir mapa</button>'});},ya?0:1900);}
  // ---------- zombis ----------
  ronda(r,j){const c=$('#cd');c.innerHTML=`${j?'Se acerca un jefe':'Ronda'}<b>${r}</b>`;clearTimeout(this.rt);this.rt=setTimeout(()=>{if(this.g?.state!=='count')c.innerHTML='';},2300);}
  endZ(r){setTimeout(()=>{if(!this.app.running||this.g.state!=='end')return;const c=(n,v)=>`<div><dt>${n}</dt><dd>${v}</dd></div>`;
    this.fin({win:r.victoria||r.nuevo?1:-1,t:r.victoria||'Ronda '+r.ronda,p:r.victoria?'Ronda '+r.ronda+(r.victoria==='Brecha sellada'?' · Guardián de la brecha · Camuflaje desbloqueado':''):r.nuevo?'¡Tu mejor marca!':`Tu récord es la ronda <b>${S.st.rz}</b>.`,tabla:`<dl class="nm">${c('Bajas',r.k)}${c('En la cabeza',r.hs)}${c('Tiempo',mmss(r.t))}${c('Oro de la partida',$$(r.oro))}</dl>`,pie:`+${r.xp} PX · A tu cuenta va la décima parte: <b class="gold">+${$$(r.cuenta)}</b>`+(r.riv?`. ${esc(r.riv.name)} ha matado ${r.riv.k} zombis.${net.host?'':' Esperando a que elija si seguís…'}`:''),acts:!r.riv?'<button class="p" data-a="next">Otra vez</button>':net.host?`<button class="p" data-a="dmas" data-v="${net.op.map}">Otra vez</button><button data-a="dsala">Cambiar reglas</button>`:''});},1900);}
  zom(g,set){const z=g.z,p=g.p,n=z.por+(z.vivos?.length||0);set('a',z.ronda,v=>$('#s0').innerHTML=v+'<small>Ronda</small>');set('t',z.pausa>0?'·'+Math.ceil(z.pausa):n,v=>$('#tm b').textContent=String(v).replace('·',''));set('l',z.pausa>0,v=>$('#tm small').textContent=v?'Siguiente ronda en':'Zombis que quedan');set('b',p.k,v=>$('#s1').innerHTML=v+'<small>Bajas</small>');
    set('zp',z.txt&&g.state==='play'&&p.alive?z.txt[0]+'|'+z.txt[1]+'|'+(z.oro>=z.txt[1])+'|'+(z.txt[2]?1:''):'',v=>{const e=$('#zp');e.style.display=v?'block':'none';if(!v)return;const[a,b,c,li]=v.split('|');e.innerHTML=+b?`<kbd>F</kbd>${a}<b class="${c==='true'?'':'no'}">${$$(+b)}</b>`:li?`<kbd>F</kbd>${a}`:a;});
    set('zb',z.jefe?Math.max(0,z.jefe.hp/z.jefe.max).toFixed(3):'',v=>{$('#zb').style.display=v?'block':'none';if(v)$('#zb i').style.transform=`scaleX(${v})`;});
    set('zx',Object.keys(z.per).join()+'/'+Object.entries(z.pot).map(([k,v])=>k+Math.ceil(v)).join(),()=>{$('#zx').innerHTML=Object.entries(z.pot).map(([k,v])=>`<div class="po">${POT[k].n} ${Math.ceil(v)}</div>`).join('')+Object.keys(z.per).map(k=>`<div><i style="background:${MEJ[k].c}"></i>${MEJ[k].n}</div>`).join('');});}
  miniMap(){const g=this.g,w=g.w,s=5,c=document.createElement('canvas'),H=w.half;c.width=H.x*2*s;c.height=H.z*2*s;const x=c.getContext('2d');x.fillStyle='#111a2ecc';x.fillRect(0,0,c.width,c.height);for(const b of [...w.boxes].sort((a,b)=>a.y1-b.y1)){if(b.y1<.6||b.y0>4||b.y1>25)continue;x.fillStyle=b.y0>2?'#ffffff14':b.y1>2.5?'#7f8db0':'#4b5877';x.fillRect((b.x0+H.x)*s,(b.z0+H.z)*s,(b.x1-b.x0)*s,(b.z1-b.z0)*s);}if(g.z){x.fillStyle='#4a48c8a0';for(const[k,a,b]of[['no',0,0],['ne',1,0],['se',1,1],['so',0,1]])if(!g.z.abre.has(k))x.fillRect(a?(H.x+8)*s:0,b?(H.z+8)*s:0,(H.x-8)*s,(H.z-8)*s);}this.mm=c;this.ms=s;}
  replay(clip){
    const hud=$('#hud'),panel=$('#killcam');
    if(panel.hidden===!clip)return;
    hud.classList.toggle('replay',!!clip);
    panel.hidden=!clip;
    if(clip){const m=clip.final&&clip.motivo||'',em=panel.querySelector('em');panel.querySelector('strong').textContent=clip.final?'Jugada de la partida':'Última baja';panel.querySelector('span').textContent=clip.weapon;em.textContent=m;em.hidden=!m;}
    panel.querySelector('small').hidden=!clip?.final;
  }
  frame(dt){const g=this.g;if(!g||this.cur!==null)return;const clip=g.killcam.clip;this.replay(clip);if(clip)return;const p=g.p,C=this.c,set=(k,v,f)=>{if(C[k]!==v){C[k]=v;f(v);}};
    const bomba=g.o?.b?.est===PUESTA;
    set('mecha',bomba,v=>$('#tm').classList.toggle('mecha',v));
    const marcas=g.br||g;
    BRH.pin(g,$('#pinPropio'),marcas.marca,'Tú');
    BRH.pin(g,$('#pinEquipo'),marcas.marcaAliada,'Equipo');
    if(g.br)BRH.update(g,dt);else if(g.z)this.zom(g,set);else if(g.campo)this.hudCampo(g,set);else set('t',mmss(bomba?g.o.b.t:g.uno?g.uno.t:g.time),v=>$('#tm b').textContent=v);
    if(g.z||g.campo||g.br);else if(g.uno){set('a',g.scores[0],v=>$('#s0').innerHTML=v+'<small>Tú</small>');set('b',g.scores[1]+g.uno.b.name,()=>$('#s1').innerHTML=g.scores[1]+'<small>'+esc(g.uno.b.name)+'</small>');}else if(g.fi){const[a,b]=Fi.marcador(g);set('a',a.join('|'),()=>$('#s0').innerHTML=a[0]+'<small>'+esc(a[1])+'</small>');set('b',b.join('|'),()=>$('#s1').innerHTML=b[0]+'<small>'+esc(b[1])+'</small>');}else if(g.eqs){set('a',g.scores[0],v=>$('#s0').innerHTML=v+'<small>Tu equipo</small>');set('b',g.scores[1],v=>$('#s1').innerHTML=v+'<small>Rivales</small>');}else{let top=null;for(const e of g.ents)if(e!==p&&(!top||e.k>top.k))top=e;set('a',p.k,v=>$('#s0').innerHTML=v+'<small>Tú</small>');set('b',top.k+top.name,()=>$('#s1').innerHTML=top.k+'<small>'+esc(top.name)+'</small>');}
    if(!g.z&&!g.campo&&!g.br)set('l',bomba?'Explosión en':g.fi?Fi.meta(g):g.limit,v=>$('#tm small').textContent=bomba||g.fi?v:g.uno?'Primero a '+g.uno.meta:g.o?g.o.m==='sd'?'Primero a '+v+' rondas':g.o.m==='dom'||g.o.m==='rey'?'A '+v+' puntos':'A '+v+' banderas':v===Infinity?'Más bajas gana':'A '+v+' bajas');set('hp',Math.ceil(p.hp),v=>{$('#hpn').textContent=v;const i=$('#hp .bar i');i.style.transform=`scaleX(${v/p.max})`;$('#hp').className=v<p.max*.35?'mal':'';});
    const am=p.am[p.slot],seca=p.alive&&g.state==='play'&&p.slot<2&&am&&!p.reload&&!(p.over>0)&&am.n<=p.st.mag*.25&&(!p.st.rocket||p.cohetes>0);
    set('rec',seca?(g.z||g.br)&&!p.st.rocket&&!(am.r>0)?am.n||g.z?.txt?'':'Sin munición':am.n?'Recarga':'Sin balas':'',v=>{$('#rec').innerHTML=v?(v==='Sin munición'?'':'<kbd>R</kbd>')+v:'';});
    set('rol',estadoClase(g),v=>$('#rol').textContent=v);
    const ra=g.racha;set('radar',!!(ra?.radar>g.t),v=>$('#mini').classList.toggle('barre',v));set('ra',ra?Object.entries(RACHAS).map(([k,r])=>[r.tecla,r.n,ra.tengo[k],Ra.estado(g,k),Ra.parte(g,k).toFixed(2),k].join()).join('|'):'',v=>{$('#ra').innerHTML=v&&v.split('|').map(x=>{const[t,n,si,e,q,k]=x.split(',');return`<div class="${+si?'si':''}" style="--q:${q};--c:${ESTILO[k].c}"><kbd>${t}</kbd>${emblema(k)}${n}<span>${e}</span></div>`;}).join('');});
    set('ch',Math.round(p.over>0?p.over/6*100:p.charge),v=>$('#hp .ov i').style.transform=`scaleX(${v/100})`);set('gd',g.z?g.z.oro:S.gold,v=>$('#gd').innerHTML=$$(v));
    this.dm=Math.max(0,(this.dm||0)-dt*1.6);set('dm',Math.round(Math.max(this.dm*.7,p.alive?(1-p.hp/p.max)*.75-.2:.5)*20)/20,v=>$('#dmg').style.opacity=v);
    set('bru',Math.round((p.alive?Ta.bruma(g):0)*50)/50,v=>$('#bruma').style.opacity=v);set('cie',Math.round(Ta.blanco(p)*50)/50,v=>$('#ciega').style.opacity=v);
    this.hmT=Math.max(0,this.hmT-dt);set('hm',this.hmT>0,v=>$('#hm').style.opacity=v?1:0);
    const reflex=p.alive&&!g.third&&!g.scoped&&p.ads>.88&&g.state!=='end'&&!g.killcam.clip&&g.gun?.userData.a.op;
    set('reflex',reflex||'',v=>$('#reflex').className=v);
    set('sc',!!g.scoped,v=>$('#scope').style.display=v?'block':'none');this.sp*=Math.exp(-9*dt);const asp=g.aimSpread(),show=p.alive&&!reflex&&!g.scoped&&(p.ads<.6||p.st?.hoja||g.third||asp>.007&&!p.st.v)&&g.state!=='end';set('cv',show,v=>$('#ch').style.display=v?'':'none');
    if(show){const hs=Math.hypot(p.vel.x,p.vel.z),r=(p.veh?.T.tanque&&p.asi===0)||(p.st.v&&!S.set.cruz)?5:Math.round((3+asp*innerHeight*.5/Math.tan(g.cam.fov*Math.PI/360)+(p.st.v?0:this.sp*.25))*2)/2;set('cr',r,v=>{const i=$('#ch').children;i[0].style.left=-v-8+'px';i[1].style.left=v+'px';i[2].style.top=-v-8+'px';i[3].style.top=v+'px';});set('ce',!!g.aimE&&g.enemies(p,g.aimE),v=>$('#ch').className=v?'e':'');}
    set('en',g.aimE&&p.alive&&g.enemies(p,g.aimE)?g.aimE.name:'',v=>$('#en').textContent=v);
    if(g.o)this.objetivos(g,set);
    if(g.br);else if(!p.alive&&g.z)$('#dead p').textContent=g.net&&g.riv.alive?'Vuelves cuando tu compañero acabe la ronda':'';else if(!p.alive)set('rs',Math.max(1,Math.ceil(p.resp)),v=>$('#dead p').textContent=p.fuera?'Sin vidas · esperando al final de la partida':g.uno?'Has perdido la ronda':g.o?.m==='sd'?'Sin reaparición hasta la próxima ronda':'Vuelves en '+v);else C.rs=0;
    const W=innerWidth,Hh=innerHeight;for(const[e,b]of this.tg){V1.set(e.pos.x,e.pos.y+e.h+.28,e.pos.z).project(g.cam);const on=e.alive&&e.team===g.p.team&&V1.z<1&&Math.abs(V1.x)<1&&Math.abs(V1.y)<1;b.style.display=on?'':'none';if(on)b.style.transform=`translate(${(V1.x+1)/2*W|0}px,${(1-V1.y)/2*Hh|0}px) translate(-50%,-100%)`;}
    const tb=!g.br&&!!g.keys.Tab;if(tb!==this.tb||(tb&&(this.tq=(this.tq||0)+1)%30===0)){this.tb=tb;$('#tab').style.display=tb?'block':'none';if(tb)$('#tab').innerHTML=this.table([...g.ents].filter(e=>!e.z&&!e.tiro).sort((a,b)=>b.k-a.k||a.d-b.d),g.eqs);}
    this.mt=(this.mt||0)+dt;if(this.mt>.05&&!g.br){this.mt=0;const x=$('#mini canvas').getContext('2d'),s=this.ms,H=g.w.half;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,190,190);x.translate(95,95);x.rotate(p.yaw);x.scale(.8,.8);x.translate(-(p.pos.x+H.x)*s,-(p.pos.z+H.z)*s);x.drawImage(this.mm,0,0);for(const e of g.ents){if(e===p||!e.alive)continue;const al=!g.enemies(p,e);if(!(e.marca>g.t)&&(e.z?e.pos.distanceTo(p.pos)>20&&g.z.por+g.z.vivos.length>4&&!e.jefe:!al&&!(g.racha?.radar>g.t)&&g.t-Math.max(e.loud??-9,e.visto??-9)>1.6))continue;x.fillStyle=e.marca>g.t?'#ffbf43':al?'#86b9ff':'#ff5b47';x.beginPath();x.arc((e.pos.x+H.x)*s,(e.pos.z+H.z)*s,6.5,0,7);x.fill();}for(const o of g.racha?.obj||[])if(o.k==='paquete'){x.fillStyle='#ffcf6b';x.fillRect((o.p.x+H.x)*s-7,(o.p.z+H.z)*s-7,14,14);}if(g.o)for(const q of O.marcas(g)){const X=(q.p.x+H.x)*s,Y=(q.p.z+H.z)*s;x.save();x.translate(X,Y);x.rotate(-p.yaw);x.fillStyle=q.due===0?'#2f78e0':q.due===1?'#d8412d':'#5b6785';x.fillRect(-11,-11,22,22);x.fillStyle='#fff';x.font='700 20px "Saira Condensed",sans-serif';x.textAlign='center';x.fillText(q.s,0,7);x.restore();}if(g.z)for(const q of g.w.puestos){if(!g.z.abre.has(q.zn))continue;if(q.t==='caja'){if(g.z.caja?.q!==q)continue;const X=(q.x+H.x)*s,Y=(q.z+H.z)*s;x.save();x.translate(X,Y);x.rotate(-p.yaw);x.fillStyle='#5aa8ff';x.fillRect(-10,-10,20,20);x.fillStyle='#fff';x.font='700 20px "Saira Condensed",sans-serif';x.textAlign='center';x.fillText('?',0,7);x.restore();continue;}x.fillStyle=q.t==='arma'?'#ffcf6b':q.t==='forja'?'#a98bff':q.t==='mun'?'#8fd16a':q.t==='sen'?'#ff8a6a':MEJ[q.id].c;x.fillRect((q.x+H.x)*s-6,(q.z+H.z)*s-6,12,12);}x.setTransform(1,0,0,1,95,95);x.fillStyle='#fff';x.beginPath();x.moveTo(0,-8);x.lineTo(5.5,6);x.lineTo(0,3);x.lineTo(-5.5,6);x.fill();}
  }
}
const V1=new THREE.Vector3(),F={apunta:v=>Math.round(v*100)+' %',lupa:v=>Math.round(v*100)+' %',sens:v=>v.toFixed(2).replace('.',','),fov:v=>v+'°',vol:v=>Math.round(v*100)+' %',mus:v=>v?Math.round(v*100)+' %':'No'};
// con cuantos disparos cae un rival con toda la vida (150), de cerca y, si cambia, de lejos
function matar(s){const D=s.v.d,n=(d,i)=>Math.ceil(150/(d[i]*s.k.d*(s.pel||1))-1e-6),f=d=>`${n(d,2)} al cuerpo o ${n(d,1)} a la cabeza`,a=f(D[0]),b=f(D[D.length-1]);return'Mata con '+a+(a===b?'':` · a más de ${Math.round(D[D.length-2][0]*s.k.rng)} m, ${b}`);}
