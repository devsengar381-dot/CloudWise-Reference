const {estimate}=require('../public/engine');
const fs=require('node:fs/promises');
const {randomUUID}=require('node:crypto');
let connection;
async function collection(){
  if(!connection){
    const {MongoClient}=require('mongodb');
    connection=new MongoClient(process.env.MONGODB_URI,{maxPoolSize:5,serverSelectionTimeoutMS:6000})
      .connect().catch(e=>{connection=null;throw e});
  }
  return (await connection).db('cloudwise').collection('scenarios');
}
async function store(id,record){
  if(process.env.MONGODB_URI){
    const db=await collection();
    if(record)await db.insertOne(record);
    else return db.findOne({_id:id});
  }else{
    if(process.env.VERCEL||process.env.NODE_ENV==='production')throw Error('Storage unavailable');
    const dir=process.env.DATA_DIR||'.data';
    await fs.mkdir(dir,{recursive:true});
    const file=dir+'/'+id+'.json';
    if(record)await fs.writeFile(file,JSON.stringify(record),{flag:'wx'});
    else try{return JSON.parse(await fs.readFile(file,'utf8'))}catch(e){if(e.code==='ENOENT')return null;throw e}
  }
  return record;
}
module.exports=async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const route=url.searchParams.get('route')||url.pathname;
  function reply(code,body){
    res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});
    res.end(JSON.stringify(body));
  }
  try{
    if(route==='/health'&&req.method==='GET')return reply(200,{roll_no:process.env.ROLL_NO||null,problem:2,commit:process.env.VERCEL_GIT_COMMIT_SHA||process.env.COMMIT_SHA||'local'});
    const match=route.match(/^\/api\/scenarios\/([a-f0-9-]{36})$/);
    if(match&&req.method==='GET'){
      const record=await store(match[1]);
      return record?reply(200,record):reply(404,{error:'Scenario not found'});
    }
    if(req.method!=='POST'||!['/api/estimate','/api/scenarios'].includes(route))return reply(404,{error:'Unknown route'});
    if(!req.headers['content-type']?.startsWith('application/json'))return reply(415,{error:'Send JSON'});
    let body=req.body;
    if(body===undefined){
      body='';
      for await(const chunk of req){body+=chunk;if(body.length>16000)return reply(413,{error:'Request too large'})}
    }
    let result;
    try{
      if(typeof body==='string')body=JSON.parse(body);
      result=estimate(body);
    }catch{return reply(400,{error:'Invalid workload. Check numeric limits, options and 24 hourly values.'})}
    if(route==='/api/estimate')return reply(200,result);
    const data={_id:randomUUID()};
    for(const key of ['traffic','size','storage','transfer','users','os','standard','campus','community'])data[key]=body[key];
    return reply(201,await store(data._id,data));
  }catch{return reply(503,{error:'Scenario storage unavailable. Check the database connection.'})}
};
