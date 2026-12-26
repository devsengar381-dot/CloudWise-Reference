const http=require('node:http'),fs=require('node:fs'),api=require('./api');
const port=Number(process.env.PORT||4173);
http.createServer((req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  if(path==='/health'||path.startsWith('/api/'))return api(req,res);
  const js=path==='/engine.js';
  if(!js&&path!=='/'&&!path.startsWith('/scenario/')){res.writeHead(404);return res.end()}
  res.writeHead(200,{'Content-Type':js?'text/javascript':'text/html; charset=utf-8'});
  res.end(fs.readFileSync(__dirname+'/public/'+(js?'engine.js':'index.html')));
}).listen(port,'127.0.0.1',()=>console.log('CloudWise: http://127.0.0.1:'+port));
