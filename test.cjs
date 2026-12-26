const {estimate,need}=require('./public/engine'),assert=require('node:assert/strict'),test=require('node:test');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const base={traffic:Array(24).fill(0),users:20,size:0,storage:100,transfer:500,os:false,campus:false,community:false,standard:false};
test('capacity and idle floor',()=>assert.deepEqual([0,70,71,100,101,141].map(r=>need(r,100)),[1,1,2,2,2,3]));
test('monthly bills',()=>assert.deepEqual(estimate(base).plans.map(p=>p.total),[5580,4428,7020,5700,9666.67]));
test('one-hour delay and cheapest mix',()=>{
 const w={...base,traffic:[701,...Array(23).fill(45)]},x=estimate(w);
 assert.deepEqual(x.breaches,[0]);assert.equal(x.mixed.base,1);assert.equal(x.mixed.compute,2928);
 assert.deepEqual(estimate({...base,traffic:[71,...Array(23).fill(0)]}).breaches,[]);
});
test('rules and invalid inputs',()=>{
 const x=estimate({...base,os:true,campus:true,standard:true});
 assert.equal(x.service,'IaaS');assert.equal(x.deployment,'Private');
 for(const traffic of [[],[...base.traffic,0],Array(24).fill(-1)])assert.throws(()=>estimate({...base,traffic}));
});
test('API health, estimate, validation and persistence',async()=>{
 const handler=require('./api');
 process.env.DATA_DIR=fs.mkdtempSync(path.join(os.tmpdir(),'cw-'));delete process.env.MONGODB_URI;
 const request=(url,body)=>new Promise(resolve=>handler({url,method:body?'POST':'GET',headers:{'content-type':'application/json'},body},{writeHead(status){this.status=status},end(text){resolve({status:this.status,data:JSON.parse(text)})}}));
 assert.equal((await request('/health')).data.problem,2);
 assert.equal((await request('/api/estimate',base)).data.service,'PaaS');
 assert.equal((await request('/api/estimate',{})).status,400);
 const saved=await request('/api/scenarios',base);assert.equal(saved.status,201);
 assert.deepEqual((await request('/api/scenarios/'+saved.data._id)).data.traffic,base.traffic);
 fs.unlinkSync(path.join(process.env.DATA_DIR,saved.data._id+'.json'));fs.rmdirSync(process.env.DATA_DIR);
});
