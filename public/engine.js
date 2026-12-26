const rates = {
  sizes: [[100,4],[200,8],[400,16]], target:70, minimum:1, delay:1,
  days:30, discount:40, paas:[150,6], seat:150, hardware:240000,
  months:36, upkeep:3000, storage:2, transfer:5
};
function need(r,c){
  return Math.max(rates.minimum,Math.ceil(r*100/(c*rates.target)));
}
const sum=a=>a.reduce((x,y)=>x+y,0);
function estimate(w){
  const integer=(x,min=0,max=1000000)=>Number.isInteger(x)&&x>=min&&x<=max;
  if(!w||!integer(w.size,0,2)||!integer(w.users,1,10000000)||
    !integer(w.storage)||!integer(w.transfer)||!Array.isArray(w.traffic)||
    w.traffic.length!==24||!w.traffic.every(x=>integer(x))||
    !['os','campus','standard','community'].every(k=>typeof w[k]==='boolean'))
    throw new Error('Check workload fields and supply 24 whole hourly values.');
  const [capacity,price]=rates.sizes[w.size], days=rates.days;
  const required=w.traffic.map(r=>need(r,capacity));
  const peak=Math.max(...required),hours=sum(required);
  const serving=required.map((v,i)=>Math.min(v,required[(i+24-rates.delay)%24]));
  const breaches=w.traffic.flatMap((r,i)=>r>serving[i]*capacity?[i]:[]);
  const service=w.os?'IaaS':w.standard?'SaaS':'PaaS';
  const deployment=w.campus?(w.community?'Hybrid':'Private'):w.community?'Community':'Public';
  const why=(w.os?'OS control requires a VM.':w.standard?'A ready-made application meets your needs.':'A managed runtime supports custom code.')+' '+
    (w.campus?(w.community?'Keep records on campus and share only approved services with partner colleges.':'Keep records inside campus infrastructure.'):w.community?'Partner colleges can share a controlled environment.':'No campus or partner-only restriction applies.');
  const fixed=peak*24*days*price, demand=hours*days*price;
  const unitReserved=price*24*days*(100-rates.discount)/100;
  // The mixed cost is piecewise linear. Its minimum is at zero or an hourly demand level.
  const mix=[0,...new Set(required)].map(base=>({base,compute:base*unitReserved+
    sum(required.map(n=>Math.max(0,n-base)))*days*price})).sort((a,b)=>a.compute-b.compute)[0];
  const servers=need(Math.max(...w.traffic),rates.sizes[2][0]);
  const disk=w.storage*rates.storage,net=w.transfer*rates.transfer;
  const round=x=>Math.round(x*100)/100;
  const plans=[['On-demand IaaS',demand],['Reserved IaaS',peak*unitReserved],
    ['PaaS',sum(w.traffic.map(r=>need(r,rates.paas[0])))*days*rates.paas[1]],
    ['SaaS',rates.seat*w.users],['On-premise',servers*(rates.hardware/rates.months+rates.upkeep)]]
    .map(([name,v],i)=>({name,compute:round(v),storage:i===4?0:disk,transfer:i===4?0:net,total:round(v+(i===4?0:disk+net))}));
  return {service,deployment,why,plans,required,serving,breaches,peak,hours,capacity,price,
    fixed,saved:fixed-demand,waste:round(100*(fixed-demand)/fixed),
    mixed:{base:mix.base,compute:round(mix.compute),total:round(mix.compute+disk+net)}};
}
if(typeof module!=='undefined')module.exports={estimate,rates,need};
