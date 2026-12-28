// Modos fiesta: Escalada de armas, Infección y Una bala.
// La partida normal llama aquí al empezar, al nacer, al recibir daño y al morir; lo demás (bots, disparos, rachas) se reutiliza.
import {THREE} from './util.js';
import {WEAPONS,stats,makeWeapon} from './weapons.js';
import {glowTex} from './textures.js';
import {sfx} from './audio.js';

export const FIESTA=['escalada','infeccion','unabala'];
export const esFiesta=m=>FIESTA.includes(m);
// cada baja te pasa a la siguiente; la última hay que ganarla a cuchillo
export const ESCALA=['m4a1','ak47','scar','orion','niebla','vibora','px90','susurro','trueno','trituradora','m250','halcon','llanero','awp','cobra','matador','cuchillo'];
// infectados: más vida y más rápidos, y matan de un tajo
export const INFECTADO={vida:1.3,corre:1.05,vuelve:3};
export const UNA={arma:'cobra',vidas:3};
export const GENTE_FIESTA={escalada:7,infeccion:9,unabala:6};

const melee=s=>s?.name==='Cuchillo';
const vivosDe=(g,f)=>g.ents.filter(f);

// arma que lleva cada uno según el modo
export function armaFiesta(g,e){
  const m=g.fi.m;
  if(m==='escalada')return ESCALA[Math.min(e.nivel,ESCALA.length-1)];
  if(m==='unabala')return UNA.arma;
  if(m==='infeccion'&&e.infectado)return 'cuchillo';
  return null;
}

export const F={
  start(g,az=Math.random){
    g.fi=null;
    // lo de la partida anterior no se arrastra: los bots y tú sois los mismos objetos de una partida a otra
    for(const e of g.ents)Object.assign(e,{nivel:0,vidas:UNA.vidas,fuera:false,fueraN:0,infectado:false,aura:null,fiArma:null});
    if(!esFiesta(g.mode))return;
    g.fi={m:g.mode,eq:null,fin:null,fuera:0,caza:0,N:ESCALA.length,sinRecarga:g.mode==='unabala'};
    g.limit=Infinity;
    if(g.mode==='infeccion'){
      for(const e of g.ents)e.team=0;
      const bots=g.ents.filter(e=>!e.player&&!e.rem);
      this.infecta(g,bots[az()*bots.length|0],true);
    }
    this.armaJugador(g);
    for(const e of g.ents)if(e.aj)this.armaBot(g,e);
  },
  // las armas del jugador: eq() devuelve esta lista mientras dure la partida
  armaJugador(g){
    const p=g.p,id=armaFiesta(g,p);
    // siempre dos huecos, como la partida normal; el segundo no se puede sacar
    g.fi.eq=id?[id,id]:null;
  },
  // munición al nacer o al cambiar de arma; sin especiales ni Bastión
  municion(g){
    const p=g.p;p.principal=0;p.secundaria=1;p.especial=p.especial2=null;
    while(p.am.length<4)p.am.push({n:1});
    if(g.fi.m==='unabala'&&p.am[0])p.am[0].n=1;
  },
  // solo se puede cambiar a lo que da el modo: el cuchillo siempre, y nada más si te toca ir a cuchillo
  cambia(g,i){
    if(!g.fi.eq)return true;
    const solo=armaFiesta(g,g.p)==='cuchillo';
    if(solo)return i===2;
    return i===0||i===2;
  },
  nace(g,e){
    const f=g.fi;if(!f)return;
    if(f.m==='infeccion'&&e.infectado){e.hp=e.max=Math.round(e.max*INFECTADO.vida);}
    if(e.player){
      e.nades=0;for(const k in e.tac)e.tac[k]=0;
      // los supervivientes de Infección llevan lo suyo; en lo demás manda el modo
      this.armaJugador(g);
      if(g.fi.eq){g.ammo();e.slot=armaFiesta(g,e)==='cuchillo'?2:0;g.equip();}
    }else this.armaBot(g,e);
  },
  armaBot(g,e){
    const id=armaFiesta(g,e)||e.wid;
    if(e.fiArma!==id){e.fiArma=id;e.st=stats(id,{},g.val);e.ch?.setGun(makeWeapon(id,{},true));}
    e.cuerpo=id==='cuchillo';e.reload=0;e.burst=0;
    e.ammo=e.cuerpo?0:g.fi.m==='unabala'?1:e.st.mag;
  },
  // en Una bala cualquier impacto mata
  dano(g,e,q,by,s){
    if(g.fi.m==='unabala'&&by&&by!==e&&(s?.id===UNA.arma||melee(s)))return e.hp+e.max+999;
    return q;
  },
  // se llama con cada baja, antes de sumar el marcador
  muere(g,e,by,s){
    const f=g.fi;if(!f)return;const p=g.p,otro=by&&by!==e;
    if(f.m==='escalada'){
      if(!otro||melee(s)){const antes=e.nivel;e.nivel=Math.max(0,e.nivel-1);if(e.player&&antes>e.nivel)g.ui.toast(otro?'Humillado · bajas a '+this.nombre(e):'Te has eliminado · bajas a '+this.nombre(e));}
      if(otro){
        by.nivel++;
        if(by.nivel>=ESCALA.length){f.fin=by;return;}
        if(by.alive)this.sube(g,by);
        if(!by.player&&by.nivel===ESCALA.length-1&&!f.avisoCuchillo){f.avisoCuchillo=1;g.ui.toast(by.name+' ya va a cuchillo: un tajo y gana');}
      }
    }
    if(f.m==='infeccion'&&!e.infectado){
      this.infecta(g,e);if(e.aj)this.armaBot(g,e);
      e.resp=INFECTADO.vuelve;
      const quedan=vivosDe(g,x=>!x.infectado).length;
      if(e.player)g.ui.banda('Te han infectado','Ahora vas a cuchillo: caza a los supervivientes');
      else if(quedan&&!p.infectado)g.ui.toast(quedan===1?'Eres el último superviviente':'Quedan '+quedan+' supervivientes');
      if(!quedan)f.fin='infectados';
    }
    if(f.m==='unabala'){
      e.vidas=Math.max(0,e.vidas-1);
      if(!e.vidas){e.fuera=true;e.fueraN=++f.fuera;if(e.player)g.ui.banda('Sin vidas','Quedas en el puesto '+(vivosDe(g,x=>!x.fuera).length+1));else g.ui.toast(e.name+' se queda sin vidas');}
      else if(e.player)g.ui.toast(e.vidas===1?'Te queda 1 vida':'Te quedan '+e.vidas+' vidas');
      if(otro&&by.alive){
        if(by.player){const a=by.am[0];if(a)a.n=Math.min(stats(UNA.arma,{},g.val).mag,(a.n||0)+1);g.ui.ammo(by);g.ui.toast('+1 bala');}
        else if(!by.rem){by.ammo=Math.min(by.st.mag,(by.ammo||0)+1);by.cuerpo=false;}
      }
      const quedan=vivosDe(g,x=>!x.fuera);
      if(quedan.length<=1||p.fuera&&(!g.net||g.riv.fuera))f.fin=quedan.length===1?quedan[0]:'tiempo';
    }
  },
  nombre(e){return(WEAPONS[ESCALA[e.nivel]]?.name||'Cuchillo');},
  // sube de arma al momento, sin esperar a reaparecer
  sube(g,e){
    if(e.player){
      this.armaJugador(g);const id=armaFiesta(g,e);g.p.slot=id==='cuchillo'?2:0;g.equip(true);
      sfx.ui?.(3);
      g.ui.toast(id==='cuchillo'?'¡Último nivel! Gana con una baja a cuchillo':'Nivel '+(e.nivel+1)+' de '+ESCALA.length+' · '+this.nombre(e));
    }else if(!e.rem)this.armaBot(g,e);
  },
  infecta(g,e,alfa){
    e.infectado=true;e.team=1;
    if(e.ch&&!e.aura){
      const s=e.aura=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:'#7dff6a',transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}));
      s.scale.set(1.7,2.3,1);s.position.y=1.05;e.ch.root.add(s);
    }
    for(const o of g.ents)if(!o.player&&!o.z&&o.ch)o.ch.enemigo(g.enemies(g.p,o));
    if(alfa)g.fi.alfa=e;
  },
  update(g,dt){
    const f=g.fi;if(!f)return;
    if(g.ajeno)return;
    if(f.fin&&g.state==='play'){g.finish();return;}
    // los que van a cuchillo persiguen al enemigo más cercano aunque no lo vean
    f.caza-=dt;if(f.caza>0)return;f.caza=.8;
    for(const e of g.ents){
      if(e.player||e.rem||!e.alive)continue;
      if(f.m==='unabala')e.cuerpo=e.ammo<=0;
      if(!e.cuerpo||e.see)continue;
      let best=null,bd=1e9;for(const o of g.ents)if(o.alive&&g.enemies(e,o)&&!(o.prot>0)){const d=o.pos.distanceToSquared(e.pos);if(d<bd){bd=d;best=o;}}
      if(best&&e.caza!==best){e.caza=best;e.path=null;}
      if(best)e.cazaT=g.t+4;
    }
  },
  // cada uno vuelve a nacer salvo que se haya quedado sin vidas
  vuelve(g,e){return!(g.fi&&e.fuera);},
  orden(g){
    const m=g.fi.m;
    if(m==='escalada')return(a,b)=>b.nivel-a.nivel||b.k-a.k||a.d-b.d;
    if(m==='unabala')return(a,b)=>(a.fuera-b.fuera)||(b.fueraN-a.fueraN)||(b.vidas-a.vidas)||b.k-a.k;
    return(a,b)=>(a.infectado-b.infectado)||b.k-a.k||a.d-b.d;
  },
  gana(g,rank){
    const f=g.fi,p=g.p;
    if(f.m==='infeccion')return!p.infectado?1:rank.find(e=>e.infectado)===p&&f.fin==='infectados'?1:-1;
    return rank[0]===p?1:-1;
  },
  // marcador de arriba: lo tuyo y lo del rival que va primero
  marcador(g){
    const f=g.fi,p=g.p,N=ESCALA.length;
    if(f.m==='escalada'){let top=null;for(const e of g.ents)if(e!==p&&(!top||e.nivel>top.nivel||e.nivel===top.nivel&&e.k>top.k))top=e;return[[(p.nivel+1)+'/'+N,'Tú'],[(top.nivel+1)+'/'+N,top.name]];}
    if(f.m==='infeccion'){const s=vivosDe(g,e=>!e.infectado).length;return[[s,'Supervivientes'],[g.ents.length-s,'Infectados']];}
    return[[p.vidas,p.vidas===1?'Vida':'Vidas'],[vivosDe(g,e=>!e.fuera).length,'En pie']];
  },
  titulo(g,win){
    const f=g.fi,p=g.p;
    if(f.m==='infeccion')return!p.infectado?'Has sobrevivido':f.fin==='infectados'?'Todos infectados':'Infectado';
    if(f.m==='unabala')return win>0?'Último en pie':p.fuera?'Sin vidas':'';
    if(f.m==='escalada'&&f.fin&&f.fin!==p)return f.fin.name+' gana a cuchillo';
    return '';
  },
  meta(g){
    const m=g.fi.m;
    return m==='escalada'?ESCALA.length+' niveles · el último, a cuchillo':m==='infeccion'?'Sobrevive hasta el final':UNA.vidas+' vidas · 1 bala';
  },
  papel(g){
    const m=g.fi.m;
    return m==='escalada'?'¡Cada baja, un arma nueva!':m==='infeccion'?'¡Sobrevive! '+g.fi.alfa.name+' está infectado':'¡Una bala! Cada baja te da otra';
  }
};
