import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {WebSocket} from 'ws';
import {networkInterfaces} from 'node:os';

test('un corte reserva la plaza y conserva la partida', {timeout:15000}, async t=>{
  const ip=Object.values(networkInterfaces()).flat().find(a=>a.family==='IPv4'&&!a.internal)?.address;
  if(!ip)return t.skip('Se necesita una interfaz de red');
  const port=30000+Math.floor(Math.random()*20000);
  const server=spawn(process.execPath,['red/servidor.mjs'],{
    env:{...process.env,AETHER_IP:ip,AETHER_PUERTO:String(port)}
  });
  t.after(()=>server.kill());
  function conecta(local,query=''){
    const host=local?'127.0.0.1':ip;
    const ws=new WebSocket(`ws://${host}:${port}/${local?'casa':'rival'+query}`,
      {origin:local?'null':`http://${host}:${port}`});
    t.after(()=>ws.terminate());
    const cola=[];
    ws.on('message',data=>{
      const m=JSON.parse(data);
      if(m.s!=='latido')cola.push(m);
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
  const rival=conecta(false);
  const {clave}=await rival.recibe('entra');
  await casa.recibe('entra');
  // Un lote grande debe llegar sin cerrar la sala.
  const lote=[{t:'prueba',datos:'a'.repeat(70000)}];
  casa.send(JSON.stringify(lote));
  assert.deepEqual(await rival.recibe(),lote);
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
  vuelve.send('{"s":"salir"}');
  await casa.recibe('sale');
  await conecta(false).recibe('entra');
});
