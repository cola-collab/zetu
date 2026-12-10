export const signals=['more','less','unclear'];
export const topics=['产品体验','消费者洞察','市场研究','行业','宏观','城市'];
export const cities=['不限','上海','南京','芜湖','北京','杭州','深圳'];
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
  if(Array.isArray(raw.topics))safe.topics=[...new Set(raw.topics.filter(t=>topics.includes(t)))];
  if(raw.marks&&typeof raw.marks==='object')for(const [k,v] of Object.entries(raw.marks)){
    if(keyOk(k)&&signals.includes(v))safe.marks[k]=v;
  }
  if(Array.isArray(raw.saved))safe.saved=[...new Set(raw.saved.filter(keyOk))];
  if(Array.isArray(raw.removed))safe.removed=[...new Set(raw.removed.filter(k=>keyOk(k)&&k.startsWith('job-')))];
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
export const day=(t=Date.now())=>new Date(t+28800000).toISOString().slice(0,10);
export const valid=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&day(Date.parse(d))===d;
export const age=(d,t=Date.now())=>valid(d)?(Date.parse(day(t))-Date.parse(d))/86400000:Infinity;
export const stages=['待考虑','准备投','已投','面试','结束'];
export function jobLabel(j,t=Date.now()){
 if(j.closed||j.deadline&&j.deadline<day(t))return '已截止';
 if(age(j.checkedDate,t)>=7||age(j.checkedDate,t)<0)return '核对已过期 · 请重新核验';
 return j.sourceState
}
export function eligibleJob(j,p,t=Date.now()){
 return j.state==='open'&&age(j.checkedDate,t)>=0&&age(j.checkedDate,t)<7&&!j.closed&&(!j.deadline||j.deadline>=day(t))&&!p.removed.includes(j.key)&&p.marks[j.key]!=='less'&&stages.indexOf(p.stage?.[j.key])<2&&!p.exclude?.includes(j.city)&&(!p.strict||!p.places?.length||p.places.includes(j.city))
}
export function fillRecommendations(ranked,p,old=[],t=Date.now()){
 const pool=new Map(ranked.filter(x=>eligibleJob(x,p,t)).map(x=>[x.key,x]));
 const q=old.slice(0,10).map(k=>{const j=pool.get(k);pool.delete(k);return j});
 for(let i=0;i<10&&pool.size;i++)if(!q[i]){q[i]=pool.values().next().value;pool.delete(q[i].key)}
 return {queue:q.filter(Boolean),reserve:pool.size}
}
export function setRemoved(p,k,remove){
 if(!keyOk(k)||!k.startsWith('job-'))throw Error('无效岗位');
 const marks={...p.marks};if(!remove&&marks[k]==='less')delete marks[k];
 return sanitize({...p,marks,removed:remove?[...p.removed,k]:p.removed.filter(x=>x!==k)})
}
export function currentNews(list,t=Date.now()){
 const seen=new Set();
 return [...list].sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)).filter(n=>{
 const a=age(n.publishedAt,t),id=n.eventId||n.id;
 if(a<0||!isFinite(a)||n.archive||seen.has(id)||n.end&&n.end<day(t)||n.cutoff&&Date.parse(n.cutoff)<=t)return false;
 if(n.type==='city'&&!n.end)return false;
 if(n.type==='industry'&&(a>30||a>7&&!(n.reason&&n.end)))return false;
 if(n.type==='macro'&&a>45)return false;
 seen.add(id);return true
 })
}
export function verify(f,kind,hosts){
 const rows=f?.[kind],job=kind==='jobs';
 if(!Number.isSafeInteger(f?.version)||!valid(f.reviewDate)||!Array.isArray(rows)||!rows.length||rows.length>500||new Set(rows.map(x=>x.id)).size!==rows.length)throw Error('数据版本无效');
 const ids=new Set();
 for(const x of rows){
 const fields=job?['company','city','title','topic','work','reason','growth','tradeoff','next','sourceState','channel']:['title','summary','impact','action','uncertainty','publisher'];
 if(typeof x.id!=='string'||!keyOk((job?'job-':'news-')+x.id)||fields.some(k=>!x[k])||Object.values(x).some(v=>typeof v!=='string'&&typeof v!=='boolean'||typeof v==='string'&&v.length>2000)||Object.entries(x).some(([k,v])=>typeof v==='boolean'&&!['closed','archive'].includes(k)))throw Error('字段错误 '+x.id);
 for(const u of [x.sourceUrl,...[x.applyUrl,x.directoryUrl].filter(Boolean)])if(!sourceLink(u)||!hosts.includes(new URL(u).host)||new URL(u).port||new URL(u).hash)throw Error('链接错误 '+x.id);
 for(const d of [job?x.checkedDate:x.publishedAt,...[x.end,x.publishedAt,x.deadline,x.firstSeen,x.updatedAt].filter(Boolean)])if(!valid(d))throw Error('日期错误 '+x.id);
 if(x.cutoff&&!Number.isFinite(Date.parse(x.cutoff))||x.publishedAt>f.reviewDate||x.checkedDate>f.reviewDate||x.closed!==undefined&&typeof x.closed!=='boolean'||x.archive!==undefined&&typeof x.archive!=='boolean')throw Error('状态错误 '+x.id);
 if(job){
 if(x.annualMin!==undefined||x.annualMax!==undefined){if(!(Number(x.annualMin)>0&&Number(x.annualMax)>=Number(x.annualMin)))throw Error("年薪字段无效")}
 if(!["open","directory",'pending','closed'].includes(x.state)||x.state==='open'&&(!x.code||!x.applyUrl&&!x.email)||x.email&&!/^[\w.-]+@[\w.-]+\.[a-z]+$/i.test(x.email))throw Error('渠道错误 '+x.id);
 const k=x.company+'|'+(x.code||x.sourceUrl+x.title+x.city);if(ids.has(k))throw Error('重复职位');ids.add(k)
 }else if(!['industry','macro','city'].includes(x.type))throw Error('栏目错误')
 }
 return f
}
export function validateBackup(a,clean){
 if(a?.format!=='forward-1'||!a.prefs||Array.isArray(a.prefs))throw Error('备份无效')
 const parsed=clean(a.prefs)
 for(const k of Object.keys(parsed)){
 const raw=a.prefs[k]
 if(!Object.hasOwn(a.prefs,k)||JSON.stringify(raw)!==JSON.stringify(parsed[k]))throw Error('字段损坏 '+k)
 }
 if(Object.keys(a.prefs).length!==Object.keys(parsed).length)throw Error('未知字段')
 return parsed
}
export function revoke(old,next,t=Date.now()){
 const ok=j=>eligibleJob(j,{removed:[],marks:{}},t)
 return old.some(x=>ok(x)&&!next.some(y=>x.id===y.id&&ok(y)&&y.applyUrl===x.applyUrl&&y.email===x.email))
}
