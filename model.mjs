export const signals=['more','less','unclear'];
export const topics=['产品体验','消费者洞察','市场研究','行业','宏观','城市'];
export const cities=['不限','上海','南京','北京','杭州','深圳'];
export const blank=()=>({topics:[],city:'不限',marks:{},saved:[],removed:[]});
export const sourceLink=value=>{
  try{
    const url=new URL(value);
    if(url.protocol!=='https:'||url.username||url.password||!url.hostname.includes('.')||/^\d|^\[/.test(url.hostname))return '';
    if([...url.searchParams.keys()].some(k=>/token|ticket|session|password|exportkey/i.test(k)))return '';
    return url.href;
  }catch{return ''}
};
export const keyOk=k=>typeof k==='string'&&/^(job|news)-[a-z0-9][a-z0-9-]{0,95}$/.test(k);
export function sanitize(raw){
  const safe=blank();
  if(!raw||typeof raw!=='object')return safe;
  if(cities.includes(raw.city))safe.city=raw.city;
  if(Array.isArray(raw.topics))safe.topics=topics.filter(t=>raw.topics.includes(t));
  if(raw.marks&&typeof raw.marks==='object')for(const [k,v] of Object.entries(raw.marks).slice(0,300)){
    if(keyOk(k)&&signals.includes(v))safe.marks[k]=v;
  }
  if(Array.isArray(raw.saved))safe.saved=[...new Set(raw.saved.slice(0,300).filter(keyOk))];
  if(Array.isArray(raw.removed))safe.removed=[...new Set(raw.removed.slice(0,5000).filter(k=>keyOk(k)&&k.startsWith('job-')))];
  return safe;
}
export function toggleSignal(prefs,key,signal){
  if(!keyOk(key)||!signals.includes(signal))throw Error('无效反馈');
  const marks={...prefs.marks};
  if(marks[key]===signal)delete marks[key];else marks[key]=signal;
  return sanitize({...prefs,marks});
}
export function preferenceScore(item,prefs,peers){
  const own=prefs.marks[item.key];
  const trend=peers.filter(x=>x.topic===item.topic&&x.key!==item.key)
    .reduce((n,x)=>n+(prefs.marks[x.key]==='more'?1:prefs.marks[x.key]==='less'?-1:0),0);
  return (own==='more'?10:own==='less'?-10:0)+(prefs.topics.includes(item.topic)?6:0)+
    (prefs.city!=='不限'&&item.city===prefs.city?3:0)+Math.min(2,Math.max(-2,trend));
}
export function jobLabel(job,now=Date.now()){
  const age=Math.floor((now-Date.parse(job.checkedDate+'T00:00:00+08:00'))/864e5);
  return age<0||age>=7?'核对已超过 7 天 · 请重新核验':job.sourceState;
}

export const recommendationLimit=10;
export function eligibleJob(job,prefs,now=Date.now()){
  const checked=Date.parse(job.checkedDate+'T00:00:00+08:00');
  return Number.isFinite(checked)&&now>=checked&&now-checked<7*864e5&&
    job.closed!==true&&!prefs.removed.includes(job.key)&&prefs.marks[job.key]!=='less';
}
export function fillRecommendations(ranked,prefs,previous=[],now=Date.now()){
  const eligible=new Map(ranked.filter(job=>eligibleJob(job,prefs,now)).map(job=>[job.key,job]));
  const queue=[];
  for(const key of [...previous,...eligible.keys()]){
    if(!eligible.has(key))continue;
    queue.push(eligible.get(key));
    eligible.delete(key);
    if(queue.length===recommendationLimit)break;
  }
  return {queue,reserve:eligible.size};
}
export function setRemoved(prefs,key,remove){
  if(!keyOk(key)||!key.startsWith('job-'))throw Error('无效岗位');
  const marks={...prefs.marks};
  if(!remove&&marks[key]==='less')delete marks[key];
  return sanitize({...prefs,marks,removed:remove?[...prefs.removed,key]:prefs.removed.filter(k=>k!==key)});
}
