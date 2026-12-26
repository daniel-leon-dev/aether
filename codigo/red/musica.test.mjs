import test from 'node:test';import assert from 'node:assert/strict';
globalThis.localStorage??={getItem:()=>null,setItem(){}};
const {toca}=await import('../src/musica.js');
// un contexto de mentira que apunta lo que se le pide
function falso(){
  const osc=[],par=()=>{const p={value:0};for(const k of['setValueAtTime','linearRampToValueAtTime','exponentialRampToValueAtTime','setTargetAtTime'])p[k]=(v,t)=>{assert.ok(Number.isFinite(v)&&Number.isFinite(t),k);if(k.startsWith('exp'))assert.ok(v>0);p.value||=v;};return p;};
  const nodo=x=>({connect(){},...x});
  return{osc,createGain:()=>nodo({gain:par()}),createBiquadFilter:()=>nodo({frequency:par(),Q:par()}),createStereoPanner:()=>nodo({pan:par()}),
    createOscillator(){const o=nodo({frequency:par(),detune:par(),start(t){o.a=t;},stop(t){o.z=t;}});osc.push(o);return o;}};
}
test('la música del menú: todas las notas empiezan y acaban, y en Zombis no hay melodía',()=>{
  const n=[false,true].map(oscuro=>{const ac=falso();for(let p=0;p<192;p++)toca(ac,{},p*.4545,p,oscuro);for(const o of ac.osc)assert.ok(o.z>o.a&&o.z-o.a<12&&o.frequency.value>25);return ac.osc.length;});
  assert.ok(n[0]>n[1]&&n[1]>50);
});
