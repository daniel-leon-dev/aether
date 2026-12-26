// Barricadas: cinco tablones en cada puerta de la calle. Los zombis tienen que arrancarlos para entrar; los jugadores
// se cuelan entre ellos y los vuelven a poner manteniendo la F. Manda el anfitrion; reponer lo avisa quien repone.
import {THREE,rand} from './util.js';
import {net} from './duelo.js';
import {sfx} from './audio.js';
import {pbr} from './textures.js';
const N=5,PAGA=10,TOPE=150,M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),P=new THREE.Vector3(),S=new THREE.Vector3(),NADA=new THREE.Matrix4().makeScale(0,0,0);
const aa=(b,q)=>b.nx?q.z-b.z:q.x-b.x,bb=(b,q)=>b.nx?q.x-b.x:q.z-b.z;// a lo largo del muro y a traves de la puerta
export const Ba={
  empieza(g){const L=g.barr=(g.w.doors||[]).filter(d=>Math.abs(d.y)<.12&&d.w<2.6).map(d=>({x:d.x,y:d.y,z:d.z,w:d.w,nx:d.nx,n:3}));g.z.tabO=0;
    const m=this.m=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({map:pbr('madera').map,color:'#ffe6c4',roughness:.85}),Math.max(1,L.length*N));m.castShadow=false;m.receiveShadow=true;m.frustumCulled=false;L.forEach((b,i)=>this.pinta(i,b));g.w.scene.add(m);},
  pinta(i,b){for(let k=0;k<N;k++){const j=i*N+k,r=Math.sin(i*7.3+k*2.9);if(k>=b.n){this.m.setMatrixAt(j,NADA);continue;}
      // primero los de abajo y los de arriba, y al final el del medio
      const h=[.45,1.75,1.05,2.1,1.4][k],f=(k%2?1:-1)*.2;E.set(0,b.nx?Math.PI/2:0,r*.1,'YXZ');this.m.setMatrixAt(j,M.compose(P.set(b.x+(b.nx?f:0),b.y+h,b.z+(b.nx?0:f)),Q.setFromEuler(E),S.set(b.w+.45,.2+r*.025,.05)));}this.m.instanceMatrix.needsUpdate=true;},
  pon(g,i,n,avisa){const b=g.barr?.[i];n=Math.max(0,Math.min(N,n|0));if(!b||b.n===n)return;const roto=n<b.n;b.n=n;this.pinta(i,b);P.set(b.x,b.y+1.2,b.z);sfx.click(roto?240:520,roto?1:.8,P);
    if(roto){sfx.click(130,1,P);for(let k=0;k<7;k++)g.fx.trozo(1,[b.x+rand(-.5,.5),b.y+rand(.6,1.8),b.z+rand(-.5,.5)],[rand(-2,2),rand(1,3),rand(-2,2)],rand(.05,.13),rand(.8,1.4),k%2?'#a57a50':'#7c5836',b.y);}
    if(avisa&&g.net)net.manda({t:'zx',i,n});},
  // zombi contra tablones: se para y los arranca. Devuelve true si no puede pasar
  frena(g,e,mx,mz,dt){e.taT=(e.taT||0)-dt;for(let i=0;i<g.barr.length;i++){const b=g.barr[i];if(!b.n||Math.abs(e.pos.y-b.y)>1)continue;const a=aa(b,e.pos),c=bb(b,e.pos),v=b.nx?mx:mz;if(Math.abs(a)>b.w/2+.25||Math.abs(c)>.85||c*v>=0)continue;
      if(e.jefe){this.pon(g,i,0,true);return false;}
      if(e.taT<=0){if(e.taP===i){this.pon(g,i,b.n-1,true);}e.taP=i;e.taT=rand(.9,1.4);e.at=1;e.dio=1;sfx.zombi(e.pos,1);}return true;}
    return false;},
  // los empujones de los demas no lo pasan al otro lado
  sujeta(g,e){if(e.jefe)return;for(const b of g.barr){if(!b.n||Math.abs(e.pos.y-b.y)>1||Math.abs(aa(b,e.pos))>b.w/2+.1)continue;const c=bb(b,e.pos);if(Math.abs(c)<.5){const s=e.taL?.b===b?e.taL.s:Math.sign(c)||1;e.taL={b,s};if(b.nx)e.pos.x=b.x+s*.5;else e.pos.z=b.z+s*.5;return;}}e.taL=null;},
  cerca(g){const p=g.p.pos;let r=null,m=1.7;g.barr.forEach((b,i)=>{const d=Math.hypot(b.x-p.x,b.z-p.z);if(b.n<N&&d<m&&Math.abs(p.y-b.y)<1){m=d;r={t:'tab',i,p:0};}});return r;},
  texto(g){return[`Mantén F para poner un tablón${g.z.tabO<TOPE?` · +${PAGA} de oro`:''}`,0];},
  paso(g,dt){const z=g.z,b=z.cerca;if(g.state!=='play'||!g.p.alive||g.p.caido||b?.t!=='tab'||!g.keys.KeyF){z.tabT=0;return;}z.tabT=(z.tabT||0)+dt;if(z.tabT<.65)return;z.tabT=0;this.pon(g,b.i,g.barr[b.i].n+1,true);if(z.tabO<TOPE){z.tabO+=PAGA;z.oro+=PAGA;z.tot+=PAGA;}},
  ronda(g){g.z.tabO=0;},
  todas(g){g.barr.forEach((b,i)=>this.pon(g,i,N,false));}
};
