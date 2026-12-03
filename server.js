// Run: node server.js  then open http://localhost:5180
const http=require('http'),fs=require('fs'),path=require('path');
const PORT=Number(process.env.PORT)||5180,ROOT=__dirname;
const T={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.wasm':'application/wasm','.woff2':'font/woff2','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.mp3':'audio/mpeg','.m4a':'audio/mp4','.wav':'audio/wav','.json':'application/json'};
http.createServer((q,r)=>{
  let p;try{p=decodeURIComponent(q.url.split('?')[0])}catch{r.writeHead(400);return r.end()}
  if(p.endsWith('/'))p+='index.html';
  const f=path.join(ROOT,path.normalize(p));
  if(f!==ROOT&&!f.startsWith(ROOT+path.sep)){r.writeHead(403);return r.end()}
  fs.stat(f,(e,s)=>{
    if(e||!s.isFile()){r.writeHead(404);return r.end('Not found')}
    const h={'content-type':T[path.extname(f)]||'application/octet-stream','cache-control':'no-cache','accept-ranges':'bytes'};
    const m=/bytes=(\d*)-(\d*)/.exec(q.headers.range||'');let a=0,b=s.size-1,code=200;
    if(m&&(m[1]||m[2])){a=m[1]?+m[1]:s.size-+m[2];b=m[1]&&m[2]?Math.min(+m[2],b):b;code=206;h['content-range']=`bytes ${a}-${b}/${s.size}`}
    h['content-length']=b-a+1;r.writeHead(code,h);
    if(q.method==='HEAD')return r.end();
    fs.createReadStream(f,{start:a,end:b}).pipe(r);
  });
}).listen(PORT,()=>console.log('What the Animal Carries: http://localhost:'+PORT));
