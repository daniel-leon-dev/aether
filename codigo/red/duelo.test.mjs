import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {WebSocket} from 'ws';
import {networkInterfaces} from 'node:os';

test('un corte reserva la plaza y conserva la partida', {timeout:65000}, async t=>{
  const ip=Object.values(networkInterfaces()).flat().find(a=>a.family==='IPv4'&&!a.internal)?.address;
  if(!ip)return t.skip('Se necesita una interfaz de red');
  const port=30000+Math.floor(Math.random()*20000);
  const server=spawn(process.execPath,['red/servidor.mjs'],{
    env:{...process.env,AETHER_IP:ip,AETHER_PUERTO:String(port)}
  });
  t.after(()=>server.kill());
  function conecta(local,query='',autoPong=true){
    const host=local?'127.0.0.1':ip;
    const ws=new WebSocket(`ws://${host}:${port}/${local?'casa':'rival'+query}`,
      {autoPong,origin:local?'null':`http://${host}:${port}`});
    t.after(()=>ws.terminate());
    const cola=[];
    ws.on('message',data=>{
      const m=JSON.parse(data);
      if(m.s==='latido')ws.latidos=(ws.latidos||0)+1;else cola.push(m);
    });
    ws.recibe=async s=>{
      while(!cola.length){
        assert.ok(ws.readyState<2,'Conexión cerrada antes de recibir el mensaje');
        await delay(10);
      }
      const m=cola.shift();
      assert.equal(m.s,s);
      return m;
    };
    return ws;
  }
  let casa;
  for(let i=0;i<50;i++){
    casa=conecta(true);
    try{await once(casa,'open');break;}catch{await delay(30);}
  }
  casa.send('{"s":"abre"}');
  await casa.recibe('dir');
  const rival=conecta(false,'',false);
  const {clave}=await rival.recibe('entra');
  await casa.recibe('entra');
  // Un corte sin cierre TCP pausa ambos juegos y se recupera en el mismo canal.
  await casa.recibe('pausa');
  await rival.recibe('pausa');
  const latidos=rival.latidos;
  await delay(1200);
  assert.equal(rival.latidos,latidos,'la bajada no debe ocultar la pérdida de subida');
  rival.send('{"s":"eco"}');
  await casa.recibe('reanuda');
  assert.equal((await rival.recibe('reanuda')).clave,clave);
  // Un lote grande debe llegar sin cerrar la sala.
  const lote=[{t:'prueba',datos:'a'.repeat(70000)}];
  casa.send(JSON.stringify(lote));
  assert.deepEqual(await rival.recibe(),lote);
  const texto=JSON.stringify(lote);
  for(let i=0;i<texto.length;i+=512){
    rival.send(texto.slice(i,i+512),{fin:i+512>=texto.length});
  }
  assert.deepEqual(await casa.recibe(),lote);
  // Superar el umbral de 30 s sin pong automático, con tráfico real en ambos sentidos.
  for(let i=0;i<(process.env.AETHER_PRUEBA_LARGA?36:1);i++){
    const estado=[{t:'p',i}];
    casa.send(JSON.stringify(estado));
    rival.send(JSON.stringify(estado));
    assert.deepEqual(await casa.recibe(),estado);
    assert.deepEqual(await rival.recibe(),estado);
    await delay(1000);
  }
  rival.terminate();
  await casa.recibe('pausa');
  casa.send('[{"t":"listo"}]');
  await conecta(false).recibe('lleno');
  await conecta(false,'?clave='+'0'.repeat(36)).recibe('sale');
  const vuelve=conecta(false,'?clave='+clave);
  await vuelve.recibe('reanuda');
  await casa.recibe('reanuda');
  assert.deepEqual(await vuelve.recibe(),[{t:'listo'}]);
  vuelve.send('[{"t":"p"}]');
  assert.deepEqual(await casa.recibe(),[{t:'p'}]);
  await conecta(false,'?recarga='+clave).recibe('lleno');
  vuelve.close(1001);
  await casa.recibe('pausa');
  await conecta(false,'?recarga='+'0'.repeat(36)).recibe('sale');
  const nueva=conecta(false,'?recarga='+clave);
  assert.equal((await nueva.recibe('recarga')).clave,clave);
  await casa.recibe('recarga');
  nueva.send('{"s":"salir"}');
  await casa.recibe('sale');
  assert.notEqual((await conecta(false,'?recarga='+clave).recibe('entra')).clave,clave);
});

test('al volver se recuperan el mapa y la orden de empezar sin reiniciar la partida',async()=>{
  globalThis.location={protocol:'file:'};
  const {net}=await import('../src/duelo.js');
  const enviados=[];
  const host={__proto__:net,estado:'juego',sm:23,listo:true,elListo:false,
    app:{ui:()=>({toast(){}})},manda:m=>enviados.push(m)};
  host.control({s:'reanuda'});
  assert.deepEqual(enviados.shift(),{t:'mapa',op:host.op,sm:23});
  host.recibe({t:'listo',sm:22});
  assert.equal(host.elListo,false);
  host.elListo=true;
  host.recibe({t:'listo',sm:23});
  assert.deepEqual(enviados,[{t:'ya',sm:23}]);
  let inicios=0;
  const invitado={__proto__:net,host:false,estado:'juego',sm:23,
    app:{game:{net:true,riv:{},esp:true}},ya(){inicios++;this.app.game.esp=false;}};
  invitado.recibe({t:'ya',sm:22});
  assert.equal(inicios,0);
  invitado.recibe(enviados[0]);
  invitado.recibe(enviados[0]);
  assert.equal(inicios,1);
});

test('los latidos de bajada no aplazan la reconexión tras una pausa',async t=>{
  const anterior=globalThis.location;
  t.after(()=>{globalThis.location=anterior;});
  globalThis.location={protocol:'file:'};
  await import('../src/duelo.js');
  globalThis.location={protocol:'http:'};
  const {net}=await import('../src/duelo.js?invitado');
  t.mock.timers.enable({apis:['setTimeout']});
  let cierres=0,reintentos=0;
  const invitado={__proto__:net,clave:'sesión',app:{ui:()=>({toast(){}})},
    ws:{readyState:1,send(){},close(){cierres++;}},conecta(){reintentos++;}};
  invitado.control({s:'pausa'});
  for(let i=0;i<9;i++){
    invitado.control({s:'latido'});
    t.mock.timers.tick(1000);
  }
  assert.equal(cierres,1);
  t.mock.timers.tick(750);
  assert.equal(reintentos,1);
  invitado.limpiaRed();
});

test('al reabrir la pestaña el anfitrión conserva el mapa y espera al invitado',async()=>{
  globalThis.location={protocol:'file:'};
  const {net}=await import('../src/duelo.js');
  const enviados=[];
  const host={__proto__:net,estado:'juego',sm:17,listo:true,elListo:true,
    reconectando:true,app:{},manda:m=>enviados.push(m),ya(){}};
  host.control({s:'recarga'});
  assert.equal(enviados[0].t,'hola');
  assert.deepEqual(enviados[1],{t:'mapa',op:host.op,sm:17});
  assert.equal(host.elListo,false);
  assert.equal(host.reconectando,true);
  host.recibe({t:'listo',sm:17});
  assert.equal(host.reconectando,false);
  assert.deepEqual(enviados[2],{t:'ya',sm:17});
});
