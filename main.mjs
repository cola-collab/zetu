import {jobs,news,reviewDate as bundledReviewDate} from './content.mjs';
import {blank,topics,cities,sanitize,sourceLink,toggleSignal,preferenceScore,jobLabel,fillRecommendations,recommendationLimit,setRemoved} from './model.mjs';

const ui=document.getElementById('main'),notice=document.getElementById('notice');
const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const categories={industry:'行业',macro:'宏观',city:'城市'};
let allJobs=jobs.map(x=>({...x,key:'job-'+x.id}));
const allNews=news.map(x=>({...x,key:'news-'+x.id,topic:categories[x.type]}));
let all=[...allJobs,...allNews];
let index=new Map(all.map(x=>[x.key,x]));
const storageKey='zetu-public-preferences-v1';
let prefs=blank(),savedOnly=false,sortBy='fit',watchType='industry',search='',toast;
let slots=[],reviewDate=bundledReviewDate,refreshing=false;
try{prefs=sanitize(JSON.parse(localStorage.getItem(storageKey)))}catch{}
function save(next,text){
  prefs=sanitize(next);
  let message=text;
  try{localStorage.setItem(storageKey,JSON.stringify(prefs))}
  catch{message+='。当前浏览器未允许保存，刷新后会恢复默认。'}
  render();
  notice.textContent=message;
  clearTimeout(toast);toast=setTimeout(()=>notice.textContent='',2600);
}
const link=(t,ref,style='')=>'<a class="action '+style+'" href="#'+ref+'">'+escape(t)+'</a>';
const label=(text,className='meta')=>'<p class="'+className+'">'+escape(text)+'</p>';
const heading=(k,t,d)=>'<div class="stack compact">'+label(k,'kicker')+'<h1>'+escape(t)+'</h1>'+label(d)+'</div>';
function external(url,text){
  const target=sourceLink(url);
  return target?'<a class="action" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" href="'+escape(target)+'">'+escape(text)+' ↗</a>':'';
}
function button(text,act,value='',pressed=null){
  return '<button class="button '+(pressed?'active':'')+'" type="button" data-action="'+act+'" data-value="'+escape(value)+'"'+(pressed===null?'':' aria-pressed="'+pressed+'"')+'>'+escape(text)+'</button>';
}
function boardSort(items){
  if(sortBy==='date')return [...items].sort((a,b)=>(b.checkedDate??b.publishedAt).localeCompare(a.checkedDate??a.publishedAt));
  return [...items].sort((a,b)=>preferenceScore(b,prefs,all)-preferenceScore(a,prefs,all));
}
function currentRecommendations(){
  const result=fillRecommendations(boardSort(allJobs),prefs,slots);
  slots=result.queue.map(j=>j.key);
  return result;
}
function jobCard(j){
  const selected=prefs.topics.includes(j.topic);
  return '<article class="item"><div class="row spread">'+label(j.company+' · '+j.city)+'<span class="chip">'+escape(j.topic)+'</span></div>'+
    '<a class="item-open job-link" href="#'+j.key+'"><h3>'+escape(j.title)+'</h3><p class="clamp">'+escape(j.reason)+'</p></a>'+
    label((selected?'符合你选择的方向 · ':'')+jobLabel(j)+' · '+j.checkedDate)+
    ((prefs.removed.includes(j.key)||prefs.marks[j.key]==='less')?button('恢复推荐','restore',j.key):button('不感兴趣','reject',j.key))+'</article>';
}
function readingCard(n,i=0){
  return '<a class="reading-card '+(i===0?'feature tone-'+n.type:'')+'" href="#'+n.key+'"><span class="brief-label">'+escape(n.topic+' · '+n.publishedAt)+'</span><h3>'+escape(n.title)+'</h3><p class="clamp">'+escape(n.summary)+'</p><span class="reading-action">查看来源和分析 ↗</span></a>';
}
function feedback(x){
  const key=x.key,isJob=key.startsWith('job-');
  return '<section class="panel stack compact"><h2>告诉向前你的偏好</h2>'+label('偏好仅保存在当前浏览器。再次点同一项可撤销。')+'<div class="row rail feedback-actions">'+
    [['more',isJob?'我感兴趣':'我想多看'],['less',isJob?'暂不考虑':'少看这类'],['unclear','依据待核']].map(([v,t])=>button(t,'signal',key+':'+v,prefs.marks[key]===v)).join('')+
    button(prefs.saved.includes(key)?'取消收藏':'收藏','save',key,prefs.saved.includes(key))+'</div></section>';
}
function today(){
  const {queue}=currentRecommendations();
  const chosen=queue[0];
  const picks=Object.keys(categories).map(type=>boardSort(allNews.filter(n=>n.type===type))[0]).filter(Boolean);
  return '<div class="stack">'+heading('职业探索','今天','公开资料整理于 '+reviewDate)+
    '<section class="hero day-hero"><div class="orbit" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="hero-copy stack compact">'+
    label('已选 '+queue.length+' / '+recommendationLimit+' 个推荐','kicker')+'<h2>'+escape(chosen?.title??'从一个方向开始')+'</h2><p>'+escape(chosen?.reason??'查看公开资讯，找到值得继续追踪的公司。')+'</p>'+link(chosen?'看看为什么推荐':'打开观察',chosen?.key??'watch','primary')+'</div></section>'+
    '<div class="row spread"><h2>值得一读</h2>'+link('全部观察','watch','quiet')+'</div><div class="brief-grid">'+picks.map(n=>'<a class="brief-card tone-'+n.type+'" href="#'+n.key+'"><span class="brief-label">'+escape(n.topic)+'</span><strong>'+escape(n.title)+'</strong><small>'+escape(n.publishedAt)+'</small><span class="arrow" aria-hidden="true">↗</span></a>').join('')+'</div></div>';
}
function jobsPage(){
  return '<div class="stack">'+heading('雇主原文','岗位','先看适合度、成长空间和工作代价，再到官网确认入口。')+
    '<div class="rail">'+button('按偏好','sort','fit',sortBy==='fit')+button('按核对时间','sort','date',sortBy==='date')+button('只看收藏','saved-only','',savedOnly)+button('检查新版岗位','refresh')+'</div>'+
    '<label class="field">搜索岗位<input name="search" type="search" value="'+escape(search)+'" placeholder="职位、公司或城市"></label>'+
    '<div id="job-list" class="stack compact" aria-live="polite">'+results()+'</div></div>';
}
function results(){
  const q=search.trim().toLowerCase();
  if(q||savedOnly){
    const matches=boardSort(allJobs.filter(j=>(!savedOnly||prefs.saved.includes(j.key))&&(!q||[j.title,j.company,j.city,j.topic].some(t=>t.toLowerCase().includes(q)))));
    return label('筛选结果 '+matches.length+' 条')+'<div class="list job-list">'+matches.map(jobCard).join('')+'</div>';
  }
  const {queue,reserve}=currentRecommendations();
  return label('推荐 '+queue.length+' / '+recommendationLimit+' · 候补 '+reserve+' 个')+
    (queue.length<recommendationLimit?'<div class="panel">'+label('符合条件的近期岗位暂不足。已关闭、超过核验期和你已移出的岗位不会占推荐位。')+'</div>':'')+
    '<div class="list job-list">'+queue.map(jobCard).join('')+'</div>';
}
async function refreshJobs(explicit=false){
  if(refreshing)return;
  refreshing=true;
  try{
    const response=await fetch(new URL('./jobs-feed.json',import.meta.url),{cache:'no-cache',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(6500)});
    if(!response.ok)throw Error('岗位源暂时不可用');
    const raw=await response.text();
    if(raw.length>250000)throw Error('岗位数据过大');
    const feed=JSON.parse(raw);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(feed.reviewDate)||feed.reviewDate<reviewDate||!Array.isArray(feed.jobs)||feed.jobs.length>200||
       new Set(feed.jobs.map(j=>j.id)).size!==feed.jobs.length)throw Error('岗位数据格式不符');
    const required=['company','title','city','topic','checkedDate','sourceState','work','reason','growth','tradeoff','next'];
    if(feed.jobs.some(j=>!/^[-a-z0-9]{1,92}$/.test(j.id)||!sourceLink(j.sourceUrl)||
      (j.directoryUrl&&!sourceLink(j.directoryUrl))||!/^\d{4}-\d{2}-\d{2}$/.test(j.checkedDate)||required.some(k=>typeof j[k]!=='string')))
      throw Error('岗位字段不完整');
    const incoming=feed.jobs.map(j=>({...j,key:'job-'+j.id}));
    if(JSON.stringify(incoming)!==JSON.stringify(allJobs)||feed.reviewDate!==reviewDate){
      allJobs=incoming;reviewDate=feed.reviewDate;all=[...allJobs,...allNews];
      index=new Map(all.map(item=>[item.key,item]));
      slots=[];render();
      if(explicit)notice.textContent='已载入本周发布的岗位。';
    }else if(explicit){render();notice.textContent='目前已经是最新发布的岗位清单。'}
  }catch{if(explicit)notice.textContent='暂时无法读取新版岗位，继续使用已载入的清单。'}
  finally{refreshing=false}
}
function jobsDetail(j){
  const ties=[prefs.topics.includes(j.topic)?'方向符合你选择的「'+j.topic+'」':'',prefs.city!=='不限'&&prefs.city===j.city?'城市符合你选择的「'+j.city+'」':''].filter(Boolean);
  return '<div class="stack">'+link('‹ 返回岗位','jobs','quiet')+heading(j.company+' · '+j.city,j.title,j.topic)+'<div class="row"><span class="chip pending">'+escape(jobLabel(j))+'</span>'+label('原文核对 '+j.checkedDate)+'</div>'+
    '<section class="panel stack compact"><h2>为什么值得看</h2><p>'+escape(j.reason)+'</p>'+(ties.length?label(ties.join(' · ')):'')+'<h2>它能帮你积累什么</h2><p>'+escape(j.growth)+'</p></section>'+
    '<section class="stack compact"><h2>岗位实际做什么</h2><p>'+escape(j.work)+'</p><h2>进入门槛与取舍</h2><p>'+escape(j.tradeoff)+'</p><h2>下一步可以问什么</h2><p>'+escape(j.next)+'</p></section>'+
    '<div class="row">'+external(j.sourceUrl,'查看雇主原文')+external(j.directoryUrl,'核对招聘目录')+((prefs.removed.includes(j.key)||prefs.marks[j.key]==='less')?button('恢复推荐','restore',j.key):button('移出推荐','remove',j.key))+'</div>'+feedback(j)+'</div>';
}
function watchPage(){
  const list=boardSort(allNews.filter(x=>x.type===watchType));
  return '<div class="stack">'+heading('公开来源','观察','先看发生了什么，再看它和求职有什么关系。')+
    '<div class="rail watch-tabs">'+Object.entries(categories).map(([k,v])=>button(v,'category',k,watchType===k)).join('')+'</div><div class="reading-grid">'+list.map(readingCard).join('')+'</div></div>';
}
function article(n){
  return '<div class="stack">'+link('‹ 返回观察','watch','quiet')+heading(n.topic,n.title,n.publishedAt+' · '+(n.region??'')+(n.period?' · '+n.period:''))+
    '<section class="panel stack compact"><h2>发生了什么</h2><p>'+escape(n.summary)+'</p></section><h2>对求职的可能影响</h2>'+label(n.impact??'可以作为背景，继续结合企业岗位判断。')+
    '<h2>还需要核对什么</h2>'+label(n.uncertainty??'以发布机构的最新说明为准。')+(n.action?'<h2>下一步</h2>'+label(n.action):'')+
    '<div class="row">'+external(n.sourceUrl,'阅读原始来源')+'</div>'+feedback(n)+'</div>';
}
function mine(){
  return '<div class="stack">'+heading('手机本地偏好','我的','从想看的方向开始，随时调整。')+
    '<section class="panel stack compact"><h2>优先推荐</h2><div class="rail">'+topics.map(t=>button(t,'topic',t,prefs.topics.includes(t))).join('')+'</div>'+
    '<label class="field">优先城市<select name="city">'+cities.map(c=>'<option'+(c===prefs.city?' selected':'')+'>'+c+'</option>').join('')+'</select></label>'+
    label('兴趣和收藏改变本机排序，招聘核验状态仍以来源为准。')+'</section>'+
    '<h2>收藏和偏好</h2><div class="list">'+all.filter(x=>prefs.saved.includes(x.key)||prefs.marks[x.key]).map(x=>'<div class="item">'+link(x.title,x.key)+label(({more:'感兴趣',less:'少看这类',unclear:'依据待核'})[prefs.marks[x.key]]??'已收藏')+'</div>').join('')+'</div>'+
    '<h2>已移出推荐</h2><div class="list">'+allJobs.filter(j=>prefs.removed.includes(j.key)||prefs.marks[j.key]==='less').map(j=>'<div class="item">'+label(j.company+' · '+j.title)+button('恢复推荐','restore',j.key)+'</div>').join('')+'</div>'+button('清除本机偏好','reset')+'</div>';
}
const pages={today,jobs:jobsPage,watch:watchPage,mine};
function render(){
  const route=location.hash.slice(1),item=index.get(route);
  const active=item?(route.startsWith('job-')?'jobs':'watch'):Object.hasOwn(pages,route)?route:'today';
  if(item?.type)watchType=item.type;
  for(const a of document.querySelectorAll('nav a')){
    if(a.hash==='#'+active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  }
  ui.innerHTML=item?(route.startsWith('job-')?jobsDetail(item):article(item)):pages[active]();
}
ui.addEventListener('click',e=>{
  const el=e.target.closest('[data-action]');if(!el)return;
  const v=el.dataset.value;
  switch(el.dataset.action){
    case 'signal':{
      const [key,signal]=v.split(':');
      if(index.has(key)){
        const next=toggleSignal(prefs,key,signal);
        if(key.startsWith('job-')&&next.marks[key]==='less'){search='';savedOnly=false;location.hash='jobs'}
        save(next,key.startsWith('job-')&&next.marks[key]==='less'?'已移出当前推荐，有候补时立即补位':'偏好已更新');
      }
      break;
    }
    case 'reject':
    case 'remove':
      if(index.has(v)&&v.startsWith('job-')){
        search='';savedOnly=false;
        if(location.hash!=='#jobs')location.hash='jobs';
        save(el.dataset.action==='remove'?setRemoved(prefs,v,true):toggleSignal(prefs,v,'less'),'已移出当前推荐，有候补时立即补位');
      }
      break;
    case 'restore':slots=[];save(setRemoved(prefs,v,false),'已恢复推荐资格');break;
    case 'refresh':refreshJobs(true);break;
    case 'save':if(index.has(v))save({...prefs,saved:prefs.saved.includes(v)?prefs.saved.filter(k=>k!==v):[...prefs.saved,v]},'收藏已更新');break;
    case 'topic':slots=[];save({...prefs,topics:prefs.topics.includes(v)?prefs.topics.filter(t=>t!==v):[...prefs.topics,v]},'推荐偏好已更新');break;
    case 'category':if(Object.hasOwn(categories,v)){watchType=v;render()}break;
    case 'sort':sortBy=v;slots=[];render();break;
    case 'saved-only':savedOnly=!savedOnly;render();break;
    case 'reset':if(confirm('清除这个浏览器中的向前收藏和偏好？')){slots=[];save(blank(),'本机偏好已清除')}break;
  }
});
ui.addEventListener('change',e=>{if(e.target.name==='city'){slots=[];save({...prefs,city:e.target.value},'优先城市已更新')}});
ui.addEventListener('input',e=>{if(e.target.name==='search'){search=e.target.value;document.getElementById('job-list').innerHTML=results()}});
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0)});
render();

refreshJobs();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshJobs()});
setInterval(()=>{if(!document.hidden)refreshJobs()},300000);
