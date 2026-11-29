// SPDX-License-Identifier: MIT
// A dependency-free development server, restricted to the game's static tree.
import { createServer } from 'node:http';
import { readFileSync,statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve,extname,sep } from 'node:path';
const root=fileURLToPath(new URL('./game/',import.meta.url));
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'};
createServer((req,res)=>{
 try{
  let path=decodeURIComponent(new URL(req.url??'/','http://localhost').pathname);if(path==='/')path='/index.html';
  const target=resolve(root,'.'+path);if(!target.startsWith(root.endsWith(sep)?root:root+sep)||!statSync(target).isFile())throw Error('Not found');
  res.writeHead(200,{'Content-Type':mime[extname(target)]??'application/octet-stream','Cache-Control':'no-store'});res.end(readFileSync(target));
 }catch{res.writeHead(404);res.end('Not found');}
}).listen(Number(process.env.PORT??8080),'127.0.0.1',()=>console.log('Tidal Works: http://127.0.0.1:'+String(process.env.PORT??8080)));
