// Desgaste de los vehículos: manchas de polvo y barro, suciedad en las caras que miran hacia abajo y brillo desigual
// (el barniz se apaga donde hay polvo). Va en el shader y usa la posición de cada pieza: no hace falta ninguna textura.
// k: cuánto desgaste (1 normal, más en los militares).
const RUIDO=`float dsH(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float dsN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(dsH(i),dsH(i+vec3(1,0,0)),f.x),mix(dsH(i+vec3(0,1,0)),dsH(i+vec3(1,1,0)),f.x),f.y),mix(mix(dsH(i+vec3(0,0,1)),dsH(i+vec3(1,0,1)),f.x),mix(dsH(i+vec3(0,1,1)),dsH(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
export function desgaste(m,k=1){
  if(m.userData.desgaste)return m;m.userData.desgaste=k;
  const antes=m.onBeforeCompile,llave=m.customProgramCacheKey?.call(m)||'',K={value:k};
  m.onBeforeCompile=(s,r)=>{antes?.call(m,s,r);s.uniforms.uDs=K;
    s.vertexShader='varying vec3 vDs;varying vec3 vDn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvDs=position;vDn=normal;');
    s.fragmentShader='varying vec3 vDs;varying vec3 vDn;uniform float uDs;float dsPolvo,dsAbajo,dsGrano;\n'+RUIDO+'\n'+s.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
      {float a=dsN(vDs*3.1),b=dsN(vDs*11.),c=dsN(vDs*.9+7.);dsGrano=b;
      dsPolvo=smoothstep(.5,.88,c*.7+b*.3)*uDs;dsAbajo=smoothstep(.15,-.85,normalize(vDn).y)*uDs;
      diffuseColor.rgb=mix(diffuseColor.rgb*(.93+a*.12),vec3(.43,.37,.29)*(.8+b*.3),clamp(dsPolvo*.38+dsAbajo*.42,0.,.75));}`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor+dsPolvo*.35+dsAbajo*.3+(dsGrano-.5)*.12,.05,1.);`)
      .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
      metalnessFactor*=1.-clamp(dsPolvo+dsAbajo,0.,1.)*.5;`)
      .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
      #ifdef USE_CLEARCOAT
      material.clearcoat*=1.-clamp(dsPolvo+dsAbajo,0.,1.)*.8;
      #endif`);};
  m.customProgramCacheKey=()=>llave+'|ds';return m;
}

// Paredes de las casas: tono desigual en manchas grandes y pequeñas y chorretones de humedad que bajan por la fachada.
// Las casas no se mueven, así que se usa la posición en el mundo (vale también para casas repetidas con instancias).
export function paredes(s){
  s.vertexShader='varying vec3 vPw;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  {vec4 pw=vec4(transformed,1.);
  #ifdef USE_INSTANCING
  pw=instanceMatrix*pw;
  #endif
  vPw=(modelMatrix*pw).xyz;}`);
  s.fragmentShader='varying vec3 vPw;\n'+RUIDO+'\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  {float m1=dsN(vPw*.32),m2=dsN(vPw*1.9),ch=dsN(vec3(vPw.x*2.6,vPw.y*.2,vPw.z*2.6)),fino=dsN(vPw*9.);
  float racha=smoothstep(.58,.9,ch)*smoothstep(.3,.7,dsN(vPw*.15+3.));
  diffuseColor.rgb*=(.8+m1*.32)*(.92+m2*.12)*(.95+fino*.08)*(1.-racha*.45);}`);
}
