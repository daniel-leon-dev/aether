// Pequeno servidor del 1 contra 1. Lo arranca Jugar.bat y se cierra solo cuando se cierra el juego.
// - Con el juego de este ordenador habla por 127.0.0.1 (nadie de fuera puede entrar por ahi).
// - Al abrir una partida escucha ademas en la direccion del wifi: da el juego al rival y pasa los mensajes entre los dos.
//   Al salir del 1 contra 1 deja de escuchar.
import http from 'http';import fs from 'fs';import os from 'os';import path from 'path';import zlib from 'zlib';import {randomUUID,createHash} from 'crypto';import {createSocket} from 'dgram';import {fileURLToPath} from 'url';
const PUERTO=+process.env.AETHER_PUERTO||8777,RAIZ=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','..');
let casa=null,rival=null,wifi=null,adios=null,abriendo=false,juego=null;
// el rival recibe el mismo juego que ha abierto el anfitrion, aunque index.html se actualice despues
const lee=()=>{try{return zlib.gzipSync(fs.readFileSync(path.join(RAIZ,'index.html')));}catch{return null;}};
const seVa=ms=>{clearTimeout(adios);adios=setTimeout(()=>process.exit(),ms);};
// direccion de este ordenador en la red de casa (no se envia nada: solo se pregunta por que red se saldria)
const direccion=()=>new Promise(r=>{if(process.env.AETHER_IP)return r(process.env.AETHER_IP);const s=createSocket('udp4'),fin=ip=>{try{s.close();}catch{}if(ip&&ip!=='0.0.0.0')return r(ip);for(const[n,l]of Object.entries(os.networkInterfaces()))for(const a of l)if(a.family==='IPv4'&&!a.internal&&/^(192\.168|10|172\.(1[6-9]|2\d|3[01]))\./.test(a.address)&&!/virtual|vmware|vethernet/i.test(n)&&!a.address.startsWith('192.168.56.'))return r(a.address);r(null);};s.on('error',()=>fin());try{s.connect(53,'192.0.2.1',()=>fin(s.address().address));}catch{fin();}});
// ---------- mensajes (WebSocket sin librerias) ----------
function marco(op,b){const n=b.length,h=n<126?Buffer.from([128|op,n]):n<65536?Buffer.from([128|op,126,n>>8,n&255]):(()=>{const q=Buffer.alloc(10);q[0]=128|op;q[1]=127;q.writeBigUInt64BE(BigInt(n),2);return q;})();return Buffer.concat([h,b]);}
const MAX_MENSAJE=1024*1024;
// Solo eventos de conexión, sin direcciones, claves ni contenido de la partida.
function registra(c,motivo){
  const lado=c===casa?'anfitrión':c.clave?'invitado':'entrada';
  const linea=new Date().toISOString()+' '+lado+' '+motivo+' silencio_ms='+ (Date.now()-c.vivo)+'\n';
  fs.appendFile(path.join(os.tmpdir(),'aether-red-'+process.pid+'.log'),linea,{mode:0o600},()=>{});
}
class Canal{
  constructor(so,al,fin){this.so=so;this.vivo=Date.now();let buf=Buffer.alloc(0),mensaje=Buffer.alloc(0),total=0,cerrado=false;so.setNoDelay(true);so.setTimeout(0);
    const ya=(motivo='trama no válida')=>{if(cerrado)return;cerrado=true;registra(this,motivo);clearInterval(this.lat);so.destroy();fin(this);};this.cierra=()=>{try{so.write(marco(8,Buffer.alloc(0)));}catch{}ya('cierre del servidor');};
    so.on('error',e=>ya(e.code||'error TCP'));so.on('close',()=>ya('cierre TCP'));so.on('end',()=>ya('fin TCP'));// Si el wifi se queda mudo, pausa pronto al anfitrión y reserva la plaza.
    // Tras una suspensión del servidor, deja procesar los datos pendientes antes de decidir.
    let ultimo=Date.now(),pausado=false;
    this.lat=setInterval(()=>{
      const ahora=Date.now();
      if(ahora-ultimo>4000)this.vivo=ahora;
      ultimo=ahora;
      if(ahora-this.vivo>30000)return ya('sin respuesta');
      if(this===rival&&!pausado&&ahora-this.vivo>5000){
        pausado=true;
        registra(this,'pausa');
        casa?.envia({s:'pausa'});
        this.envia({s:'pausa'});
      }
      so.write(marco(9,Buffer.alloc(0)));
      // Si falla la subida, los latidos de bajada impedirían que el invitado reconecte.
      if(this.clave&&!pausado)this.envia({s:'latido'});
    },1000);
    so.on('data',d=>{
      this.vivo=Date.now();
      if(pausado&&this===rival){
        pausado=false;
        casa?.envia({s:'reanuda'});
        this.envia({s:'reanuda',clave:this.clave});
      }
      buf=buf.length?Buffer.concat([buf,d]):d;
      for(;;){if(buf.length<2)return;const f=buf[0]&128,op=buf[0]&15;let n=buf[1]&127,p=2;if(!(buf[1]&128))return ya();if(n===126){if(buf.length<4)return;n=buf.readUInt16BE(2);p=4;}else if(n===127){
          if(buf.length<10)return;
          const largo=buf.readBigUInt64BE(2);
          if(largo>BigInt(MAX_MENSAJE))return ya();
          n=Number(largo);p=10;
        }
        if(op>2&&op!==8&&op!==9&&op!==10)return ya();if(op<8&&total+n>MAX_MENSAJE)return ya();
        if(buf.length<p+4+n)return;
        const k=buf.subarray(p,p+4),b=Buffer.from(buf.subarray(p+4,p+4+n));for(let i=0;i<n;i++)b[i]^=k[i&3];buf=buf.subarray(p+4+n);
        if(op===8)return ya('cierre WebSocket '+(n>=2?b.readUInt16BE(0):1005));if(op===9){so.write(marco(10,b));continue;}if(op===10)continue;
        // Acotar por bytes, sin depender de cómo fragmente el navegador.
        if(!total&&f)al(b);
        else{
          if(total+n>mensaje.length){
            const ampliado=Buffer.allocUnsafe(Math.min(MAX_MENSAJE,Math.max(total+n,2*mensaje.length)));
            mensaje.copy(ampliado,0,0,total);
            mensaje=ampliado;
          }
          b.copy(mensaje,total);
          total+=n;
          if(f){
            al(Buffer.from(mensaje.subarray(0,total)));
            total=0;
          }
        }
        if(cerrado)return;}});}
  envia(b){if(this.so.writable)this.so.write(marco(1,Buffer.isBuffer(b)?b:Buffer.from(JSON.stringify(b))));}
}
const saluda=(rq,so)=>so.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+createHash('sha1').update(rq.headers['sec-websocket-key']+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')+'\r\n\r\n');
// ---------- este ordenador ----------
const local=http.createServer((q,r)=>{r.writeHead(404);r.end();});
local.on('upgrade',(rq,so)=>{so.on('error',()=>{});
  // solo el juego abierto desde el disco: una pagina web cualquiera no puede usarlo
  if(rq.url!=='/casa'||!rq.headers['sec-websocket-key']||!['file://','null'].includes(rq.headers.origin))return so.destroy();
  // con el juego abierto dos veces, manda el primero
  if(casa)return so.destroy();clearTimeout(adios);juego=lee();saluda(rq,so);const c=casa=new Canal(so,m=>{if(casa!==c)return;if(m[0]===123){let o;try{o=JSON.parse(m);}catch{return;}if(o.s==='abre')abre();if(o.s==='cierra')cierra();if(o.s==='suelta')suelta();}else if(rival)rival.envia(m);else if(reserva&&reserva.cola.length<128)reserva.cola.push(m);},()=>{if(casa!==c)return;casa=null;cierra();seVa(15000);});});
local.on('error',()=>process.exit());local.listen(PUERTO,'127.0.0.1');seVa(90000);
// ---------- el rival, por el wifi ----------
// La clave solo vive en la pestaña invitada. Otra pestaña no puede ocupar su plaza.
let reserva=null;
function libera(){
  clearTimeout(reserva?.timer);
  reserva=null;
}
function espera(c){
  if(rival!==c)return;
  rival=null;
  casa?.envia({s:'pausa'});
  reserva={clave:c.clave,cola:[],timer:setTimeout(()=>{
    libera();
    casa?.envia({s:'sale'});
  },60000)};
}
function admite(so,clave,recarga){
  const c=new Canal(so,m=>{
    if(rival!==c)return;
    if(m[0]===91)casa?.envia(m);
    else if(m.toString()==='{"s":"salir"}'){
      rival=null;
      casa?.envia({s:'sale'});
      c.cierra();
    }
  },()=>espera(c));
  const anterior=rival||reserva;
  // Una pestaña nueva solo puede recuperar una reserva, nunca sustituir al jugador activo.
  if(recarga&&rival){
    c.envia({s:'lleno'});
    return setTimeout(()=>c.cierra(),300);
  }
  if(recarga&&!reserva)clave=null;
  if(!casa || (anterior ? clave!==anterior.clave : clave)){
    c.envia({s:clave?'sale':'lleno'});
    return setTimeout(()=>c.cierra(),300);
  }
  const viejo=rival;
  rival=c;
  viejo?.cierra();
  c.clave=clave||randomUUID();
  const s=clave?(recarga?'recarga':'reanuda'):'entra';
  registra(c,s);
  c.envia({s,clave:c.clave});
  if(!recarga)for(const m of reserva?.cola||[])c.envia(m);
  libera();
  casa.envia({s});
}
async function abre(){if(abriendo)return;abriendo=true;try{if(!wifi){const ip=await direccion();if(!ip)return casa?.envia({s:'sinred'});
    const w=http.createServer((q,r)=>{if(q.method!=='GET'||!/^\/(\?|$)/.test(q.url)){r.writeHead(404);return r.end();}juego=juego||lee();if(!juego){r.writeHead(500);return r.end();}r.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Encoding':'gzip','Cache-Control':'no-store'});r.end(juego);});
    w.on('upgrade',(rq,so)=>{so.on('error',()=>{});const ruta=/^\/rival(?:\?(clave|recarga)=([a-f0-9-]{36}))?$/.exec(rq.url);if(!ruta||!rq.headers['sec-websocket-key']||rq.headers.host!==ip+':'+PUERTO||rq.headers.origin!=='http://'+ip+':'+PUERTO)return so.destroy();saluda(rq,so);
      admite(so,ruta[2],ruta[1]==='recarga');});
    await new Promise((ok,mal)=>{w.once('error',mal);w.listen(PUERTO,ip,ok);});wifi={w,ip};}
  casa?.envia({s:'dir',v:'http://'+wifi.ip+':'+PUERTO});if(rival){casa?.envia({s:'entra'});}if(!casa)cierra();}catch{casa?.envia({s:'sinred'});}finally{abriendo=false;}}
// saca al rival sin guardarle el sitio, para que pueda volver a entrar al recargar
function suelta(){libera();const r=rival;rival=null;r?.envia({s:'sale'});if(r)setTimeout(()=>r.cierra(),300);casa?.envia({s:'sale'});}
function cierra(){libera();if(rival){const r=rival;rival=null;r.envia({s:'sale'});setTimeout(()=>r.cierra(),300);}if(wifi){wifi.w.close();wifi.w.closeAllConnections?.();wifi=null;}}
