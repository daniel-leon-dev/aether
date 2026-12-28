// Junta todo el codigo en un unico index.html que se abre con doble clic.
import {buildSync} from 'esbuild';import fs from 'fs';import path from 'path';import {createHash} from 'crypto';import {fileURLToPath} from 'url';
const D=path.dirname(fileURLToPath(import.meta.url));
const r=buildSync({entryPoints:[path.join(D,'src/main.js')],bundle:true,minify:true,write:false,format:'iife',target:'chrome110',define:{__VERSION__:'"@@VERSION@@"'},loader:{'.webp':'dataurl','.glb':'binary','.bin':'binary'}});
const js=r.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'),css=fs.readFileSync(path.join(D,'src/estilo.css'),'utf8').replace(/url\((\.\.\/recursos\/[^)]+\.woff2)\)/g,(_,f)=>`url(data:font/woff2;base64,${fs.readFileSync(path.join(D,'src',f)).toString('base64')})`),h=fs.readFileSync(path.join(D,'src/pagina.html'),'utf8');
// la version sale del propio contenido: dos juegos con la misma son identicos
const v=createHash('sha1').update(js+css+h).digest('hex').slice(0,10);
fs.writeFileSync(path.join(D,'..','index.html'),h.replace('/*CSS*/',()=>css).replace('/*JS*/',()=>js.replace('@@VERSION@@',v)));console.log('index.html',(js.length/1e6).toFixed(2)+' MB');
