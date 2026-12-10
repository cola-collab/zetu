import {appVersion,resumeView,watchRelease} from './update-d7a1019e1a05ef29.mjs'
import {feeds,hosts} from './content-1202169c89c8afda.mjs'
import {validateBackup,revoke,day,age,verify,topics,cities,keyOk,sanitize,stages,jobLabel,eligibleJob,fillRecommendations,currentNews,preferenceScore} from './model-a54838f9e91bb5af.mjs'
const $=s=>document.querySelector(s),root=$('main'),nav=$('nav'),toast=$('#notice'),pages=['today','jobs','watch','mine'],groups={industry:'行业',macro:'宏观',city:'城市'},key='zetu-public-preferences-v1',h=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const icons=['M3 10 12 3 21 10V21H15V14H9V21H3Z','M3 7H21V21H3ZM8 7V3H16V7M3 12Q12 16 21 12M12 12V16','M3 19V5H21V19ZM7 9H12M7 13H12M16 9V14','M8 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 21a8 7 0 0 1 16 0']
const svg=d=>'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+d+'"/></svg>'
nav.querySelectorAll('a').forEach((a,i)=>a.insertAdjacentHTML('afterbegin',svg(icons[i])))
$('.masthead .quiet').outerHTML='<a class="quiet" href="#mine">'+svg('M5 3H19V21L12 16L5 21Z')+' 我的收藏</a>'
const btn=(t,a,v='',on=false,c='')=>'<button type="button" data-a="'+a+'" data-v="'+h(v)+'" class="'+c+(on?' on':'')+'" aria-pressed="'+on+'">'+h(t)+'</button>',link=(t,id,c='')=>'<a class="'+c+'" href="#'+h(id)+'">'+h(t)+'</a>',ext=(t,url,c='')=>'<a class="'+c+'" href="'+h(url)+'" target="_blank" rel="noopener noreferrer">'+h(t)+' ↗</a>',meta=t=>'<small>'+h(t)+'</small>',row=(...v)=>'<div class="row">'+v.join('')+'</div>',bar=(t,a='')=>'<div class="bar"><h2>'+h(t)+'</h2>'+a+'</div>',panel=x=>'<section>'+x+'</section>',block=(t,x)=>'<h3>'+h(t)+'</h3><p>'+h(x)+'</p>',empty=t=>'<p class="empty">'+h(t)+'</p>',choice=(name,arr,v)=>'<select aria-label="'+name+'" name="'+name+'">'+arr.map(x=>'<option '+(x===v?'selected':'')+'>'+h(x)+'</option>').join('')+'</select>'
const uniq=a=>[...new Set(a)],flip=(a,k)=>a.includes(k)?a.filter(x=>x!==k):[...a,k],get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
function clean(o){
 o=o&&typeof o==='object'?o:{}
 const p=sanitize(o),list=(k,test)=>uniq((Array.isArray(o[k])?o[k]:[]).filter(test)),map=(k,fn)=>Object.fromEntries(Object.entries(o[k]||{}).filter(([id,v])=>keyOk(id)&&typeof v==='string'&&fn(v)))
 for(const [id,why] of Object.entries(o.why||{}))if(why==='已读'&&p.marks[id]==='less')delete p.marks[id];
 return {...p,places:list('places',v=>cities.slice(1).includes(v)).concat(!o.places&&p.city!=='不限'?[p.city]:[]),exclude:list('exclude',v=>cities.slice(1).includes(v)),strict:o.strict===true,stage:map('stage',v=>stages.includes(v)),snap:map('snap',v=>v.length<180),why:map('why',v=>v.length<40),seen:map('seen',v=>v.length<100),compare:list('compare',keyOk).slice(0,3),tags:list('tags',x=>typeof x==='string'&&x.length<40),slots:list('slots',keyOk).slice(0,10),last:keyOk(o.last)?o.last:''}
}
let p=clean(get(key)),jobs,news,index,route=location.hash.slice(1)||'today',category='全部',mineTab='收藏',scope='推荐',search='',filters={},sort='按匹配',undo,timer,sync='',busy=false,previousDay=day(),pending=null,baseline={...p.seen},limits={},fatal=false
const pos={},origin={},stamp=x=>[x.state,x.deadline,x.salary,x.publishedAt,x.updatedAt].join('|'),find=k=>index.get(k),isJob=x=>x.key.startsWith('job-')
function rebuild(){
 jobs=feeds.jobs.jobs.map(j=>({...j,key:'job-'+j.id}))
 news=feeds.news.news.map(n=>({...n,key:'news-'+n.id,topic:groups[n.type]}))
 index=new Map([...jobs,...news].map(x=>[x.key,x]))
}
for(const k of ['jobs','news'])try{let f=get('forward-'+k);if(f?.version>feeds[k].version&&f.reviewDate<=day())feeds[k]=verify(f,k,hosts)}catch{}
rebuild()
function message(t,rev=false){clearTimeout(timer);toast.innerHTML=h(t)+(rev?btn('撤销','undo')+btn('原因','reason'):'');timer=setTimeout(()=>{toast.replaceChildren();undo=null},rev?6500:3200)}
function persist(){
 if(!p.slots.length&&sort==='按匹配')queue()
 for(const id of uniq([...p.saved,...p.removed,...Object.keys(p.stage),...Object.keys(p.marks),...p.compare])){let x=find(id);if(x)p.snap[id]=[x.company,x.title].filter(Boolean).join(' · ').slice(0,175)}
 try{localStorage.setItem(key,JSON.stringify(p));fatal=false}catch{fatal=true}
}
const tasks={'产品测试':/评估|测试|原型/,'问卷分析':/问卷|定量/,'竞品与零售':/竞品|渠道|零售/,'新品定义':/规格|新品|产品需求/,'访谈研究':/访谈|专家/,'独立写作':/撰稿|写作|财报/}
const taskFit=x=>Object.keys(tasks).filter(t=>p.tags.includes(t)&&tasks[t].test([x.work,x.growth,x.reason].join(' ')))
const score=x=>taskFit(x).length*5+(x.publishedAt?1:0)+preferenceScore(x,p,[])+(p.tags.includes(x.tag)?9:0)+(p.places.includes(x.city)?12-p.places.indexOf(x.city):0)+(x.tier==='优先了解'?6:x.tier==='长期观察'?-6:0)+([...index.values()].filter(y=>y.tag===x.tag&&isJob(y)===isJob(x)&&y.key!==x.key).reduce((s,y)=>s+(p.marks[y.key]==='more'?1:p.why[y.key]==='少看此主题'?-2:0),0))
function rank(a){
 const list=[...a].sort((x,y)=>sort==='按匹配'?score(y)-score(x):String(y[sort==='按发布'?'publishedAt':sort==='按核验'?'checkedDate':'firstSeen']||'').localeCompare(x[sort==='按发布'?'publishedAt':sort==='按核验'?'checkedDate':'firstSeen']||''))
 if(sort!=='按匹配')return list
 const out=[],counts={};while(list.length){list.sort((a,b)=>score(b)-(counts[b.company]||0)*4-score(a)+(counts[a.company]||0)*4);let x=list.shift();out.push(x);counts[x.company]=(counts[x.company]||0)+1}return out
}
function queue(){const r=fillRecommendations(rank(jobs.filter(j=>eligibleJob(j,p))),p,p.slots);p.slots=r.queue.map(x=>x.key);return r}
const fresh=()=>currentNews(news).filter(x=>p.marks[x.key]!=='less').sort((a,b)=>Number(!!p.places.includes(b.region))-Number(!!p.places.includes(a.region))||b.publishedAt.localeCompare(a.publishedAt)||score(b)-score(a))
const live=x=>eligibleJob(x,{removed:[],marks:{}}),salary=x=>(x.salary||'薪酬待核实')+(limits[x.city]&&x.annualMin&&x.annualMax?(Number(x.annualMin)>=limits[x.city]?' · 达标':Number(x.annualMax)<limits[x.city]?' · 低于参考线':' · 区间覆盖参考线'):''),pub=x=>x.publishedAt?x.publishedAt+' 发布':'发布日未披露',saved=x=>btn(p.saved.includes(x.key)?'★ 已收藏':'☆ 收藏','save',x.key,p.saved.includes(x.key),'quiet'),muted=x=>p.removed.includes(x.key)||p.marks[x.key]==='less'
function apply(x){
 if(!live(x))return ext(x.closed||x.deadline&&x.deadline<day()?'查看历史原文':'去官网核对',x.sourceUrl,'primary')
 if(x.email)return btn('复制投递邮箱','email',x.key,false,'primary')
 return ext(x.channel==='申请表'?'去投递':x.channel==='登录'?'登录后申请':'去官网申请',x.applyUrl,'primary')
}
function facts(x){return '<div class="facts"><strong>'+h(salary(x))+'</strong>'+meta(pub(x))+'</div>'+meta(x.channel+' · '+jobLabel(x)+' · '+x.checkedDate.slice(5)+' 核验'+(x.deadline?' · '+x.deadline+' 截止':''))}
function card(x){
 return '<article class="job">'+row('<b>'+h(x.company)+' · '+h(x.city)+'</b>',saved(x))+link(x.title,x.key,'title')+facts(x)+'<p class="clamp">'+h(x.reason)+'</p>'+row(apply(x),link('看分析',x.key),muted(x)?btn('恢复','restore',x.key):btn('不感兴趣','reject',x.key,false,'quiet'))+'</article>'
}
function brief(n,hero=false){return '<a class="story '+(hero?'lead ':'')+n.type+'" href="#'+n.key+'">'+meta(n.topic+'　/　'+n.publisher+' · '+n.publishedAt)+(n.type==='macro'&&n.period?meta('统计期 '+n.period):'')+'<h3>'+h(n.title)+'</h3><p>'+h(n.impact)+'</p><b>'+h(n.tag)+'　→</b></a>'}
function today(){
 const {queue:q}=queue(),x=q[0],list=fresh(),picks=uniq(list.map(n=>n.type)).map(t=>list.find(n=>n.type===t)),first=!Object.keys(baseline).length,added=jobs.filter(j=>eligibleJob(j,p)&&!(j.key in baseline)),changed=jobs.filter(j=>j.key in baseline&&baseline[j.key]!==stamp(j)),due=q.filter(j=>j.deadline&&age(j.deadline)>=-3);
 return '<div class="date">'+day().slice(5).replace('-',' / ')+'　·　'+new Date().toLocaleDateString('zh-CN',{weekday:'long',timeZone:'Asia/Shanghai'})+'</div><h1>今天，向前一步</h1>'+
 '<div class="stats">'+[['推荐',q.length],['临期',due.length],[first?'可看资讯':'新机会',first?list.length:added.length]].map(([t,v])=>'<button data-a="stat" data-v="'+t+'"><strong>'+v+'</strong>'+t+'</button>').join('')+'</div>'+
 (!first?row(added.length?btn('查看新增 '+added.length,'new'):meta('上次访问后暂无新增'),changed.length?btn('状态变化 '+changed.length,'changes'):''):'')+
 (x?'<section class="hero"><div class="sun" aria-hidden="true"></div>'+meta('今日选读　 /　'+x.company+' · '+x.city)+link(x.title,x.key,'title')+facts(x)+'<p>'+h(x.reason)+'</p>'+row(link('查看推荐理由 →',x.key,'primary'),saved(x))+'</section>':empty('暂无符合条件的新鲜岗位，可检查更新或查看收藏。'))+
 (find(p.last)?link('继续阅读 · '+find(p.last).title,p.last,'resume'):'')+
 bar('今日简报',link('全部观察 →','watch'))+(picks.map(n=>brief(n)).join('')||empty('暂无新简报，历史内容可在观察中查阅。'))+meta('岗位核验批次 '+feeds.jobs.reviewDate+' · 资讯整理 '+feeds.news.reviewDate)
}
const controls={'城市':['全部城市',...cities.slice(1)],'方向':['全部方向',...topics.slice(0,3)],'品类':['全部品类',...uniq(jobs.map(j=>j.tag))],'薪酬':['全部薪酬','金额已披露'],'发布':['不限日期','近 7 天','近 30 天'],'渠道':['全部渠道',...uniq(jobs.map(j=>j.channel))],'经验':['全部经验','有经验说明','年限待核','3 年及以下可尝试']}
function filtered(x){
 const f=filters
 return [x.title,x.company,x.original,x.code,x.city,x.topic,x.tag,x.work].join(' ').toLowerCase().includes(search.trim().toLowerCase())&&(!f.城市||x.city===f.城市)&&(!f.方向||x.topic===f.方向)&&(!f.品类||x.tag===f.品类)&&(!f.薪酬||/\d/.test(x.salary))&&(!f.发布||age(x.publishedAt)<(f.发布.includes('7')?7:30))&&(!f.渠道||x.channel===f.渠道)&&(!f.经验||(f.经验==='年限待核'?!/\d/.test(x.experience):f.经验==='有经验说明'?!!x.experience:/^[123]/.test(x.experience)))
}
function results(){
 let {queue:q,reserve}=queue(),all=jobs.filter(x=>eligibleJob(x,p)),set=scope==='临期'?q.filter(j=>j.deadline&&age(j.deadline)>=-3):scope==='推荐'?q:scope==='有效'?all:scope==='新增'?all.filter(x=>!(x.key in baseline)):scope==='收藏'?jobs.filter(x=>p.saved.includes(x.key)):scope==='渠道'?jobs.filter(x=>x.state==='directory'&&!muted(x)):jobs.filter(x=>!live(x)&&x.state!=='directory'&&!muted(x))
 let list=(scope==='推荐'?set:rank(set)).filter(filtered)
 return meta((scope==='推荐'?'推荐 '+q.length+'/10 · 候补 '+reserve+' · ':'')+'显示 '+list.length+' 条')+(scope==='推荐'&&q.length<10?empty('有效机会不足，已排除过期和移出项。可放宽城市条件或同步清单。'):'')+(list.map(card).join('')||empty('没有匹配结果。可切换到全部有效岗位，或清除筛选。')+btn('搜全部有效岗位','scope','有效')+btn('清除筛选','clear'))
}
function jobPage(){
 return '<div class="bar"><h1>岗位</h1>'+meta(sync||'清单 '+feeds.jobs.reviewDate)+btn(busy?'同步中':'同步清单','sync')+'</div>'+
 row('<input name="search" aria-label="搜索岗位" type="search" placeholder="搜索职位、公司或编号" value="'+h(search)+'">',btn('筛选'+(Object.keys(filters).length||''),'filter'),choice('排序',['按匹配','按发布','按发现','按核验'],sort))+
 '<div class="rail">'+['推荐','有效','收藏','渠道','待核 / 历史','新增'].map(t=>btn(t,'scope',t,scope===t)).join('')+'</div>'+
 (Object.keys(filters).length?row(meta(Object.values(filters).join(' · ')),btn('清空','clear')):'')+'<div id="results">'+results()+'</div>'
}
function feedback(x){return panel(bar('这条内容如何？')+row(...['感兴趣','少看此主题','依据待核'].map((v,i)=>btn(v,'signal',x.key+':'+['more','less','unclear'][i],p.marks[x.key]===['more','less','unclear'][i])))+(!isJob(x)?row(...['已读','太旧','无关'].map(t=>btn(t,'hide',x.key+':'+t,p.why[x.key]===t))):'')+meta('选择保存在本机。再次点选可取消，收藏仅供稍后查看。'))}
function back(){return btn('‹ 返回','back','',false,'quiet')}
function jobDetail(x){
 let fit=[...taskFit(x),p.places.includes(x.city)?x.city:'',p.topics.includes(x.topic)?x.topic:'',p.tags.includes(x.tag)?x.tag:''].filter(Boolean),code=x.code||x.original||x.title
 return back()+meta(x.company+'　/　'+x.city+'　·　'+x.topic)+'<h1>'+h(x.title)+'</h1>'+meta(x.original||'')+facts(x)+row(apply(x),saved(x))+meta(x.email?'复制邮箱后附上简历，注明职位及意向城市。':x.channel==='申请表'?'打开页面中的申请表，提交后请手动标记已投。':live(x)?'进入对应职位，选择 Apply 或 I’m interested。':'缺少有效申请证据，请核对具体空缺。')+
 (x.email?meta('投递邮箱 · '+x.email):'')+
 row(btn('复制编号 / 名称','code',x.key),btn('复制链接','url',x.key))+meta('检索 '+code+' · 首次收录 '+(x.firstSeen||'未知')+' · 截止 '+(x.deadline||'未披露')+' · 雇主更新 '+(x.updatedAt||'未知'))+
 panel(meta('编辑判断　/　'+(live(x)?x.tier:'待核实')+(fit.length?' · 匹配 '+fit.join('、'):''))+block('为什么值得看',x.reason)+block('能积累什么',x.growth)+block('门槛与代价',x.tradeoff))+
 block('雇主职责摘要',x.work)+meta('经验 · '+(x.experience||'请核对原文')+'　/　学历及加分项详见原文')+block('面试时问一句',x.next)+block('十分钟下一步','对照“'+x.topic+'”要求，找出一条能用既往项目举证的职责，再确认其余门槛。')+meta('暂无可交叉验证的同团队作息样本。工作节奏为职责推断。')+
 row(ext('雇主原文',x.sourceUrl),x.directoryUrl?ext('招聘目录',x.directoryUrl):'')+bar('我的进度')+row(choice('进度',['未跟踪',...stages],p.stage[x.key]||'未跟踪'),btn(p.compare.includes(x.key)?'取消对比':'加入对比','compare',x.key),link('对比 '+p.compare.length,'compare'))+row(muted(x)?btn('恢复推荐','restore',x.key):btn('移出推荐','reject',x.key),btn('链接待核','flag',x.key))+feedback(x)+'<div class="dock">'+back()+apply(x)+'</div>'
}

function watch(){
 const active=fresh(),list=category==='已读'?news.filter(n=>p.why[n.key]==='已读'):category==='背景库'?news.filter(n=>!currentNews(news).includes(n)):category==='收藏'?news.filter(n=>p.saved.includes(n.key)):active.filter(n=>category==='全部'||n.topic===category)
 return '<h1>观察</h1>'+meta('整理于 '+feeds.news.reviewDate+' · 常规行业新闻保留 7 天')+'<div class="rail">'+['全部','行业','宏观','城市','收藏','已读','背景库'].map(t=>btn(t,'category',t,t===category)).join('')+'</div>'+(list.map((n,i)=>brief(n,!i)).join('')||empty('暂无符合时效的内容，可查看背景库。'))
}
function article(n){
 const related=jobs.filter(j=>eligibleJob(j,p)&&j.tag===n.tag).slice(0,3)
 return back()+meta(n.publisher+' · '+n.publishedAt+' · '+(n.region||'')+(n.period?' · '+n.period:''))+'<h1>'+h(n.title)+'</h1>'+(!currentNews(news).includes(n)?meta('背景资料 · 不作近期推荐'):'')+panel(block('发生了什么',n.summary))+block('和求职有什么关系',n.impact)+block('尚不能判断',n.uncertainty)+block('下一步',n.action)+row(ext('阅读原文',n.sourceUrl),saved(n))+bar('相关机会')+(related.map(x=>link(x.title,x.key,'resume')).join('')||btn((p.tags.includes(n.tag)?'取消关注 ':'关注 ')+n.tag,'tag',n.tag))+feedback(n)
}
function comparison(){
 const list=p.compare.map(k=>find(k)||{key:k,title:p.snap[k]||'历史岗位',company:'已下架'})
 return back()+'<h1>岗位对比</h1>'+meta('最多选三个。未知数据不作为低分。')+(list.length?['title','salary','city','experience','work','tradeoff','growth','next','deadline'].map((k,i)=>panel(bar(['岗位','薪酬','城市','经验','实际任务','门槛与节奏','成长','下一步','截止'][i])+list.map((x,i)=>meta(String(i+1)+' · '+x.company)+ (k==='title'?row(link(x.title,x.key),btn('移除','compare',x.key)):'<p>'+h(x[k]||'待核实')+'</p>')).join(''))).join(''):empty('在岗位详情选择“加入对比”。'))
}
function salaryPrefs(){
 return '<details><summary>城市年薪参考线</summary>'+meta('单位为万元，仅本次打开有效。只比较明确披露的人民币税前年固定薪酬。')+p.places.map(c=>'<label>'+h(c)+'<input type="number" min="0" max="9999" inputmode="decimal" name="base" data-c="'+h(c)+'" value="'+h(limits[c])+'"></label>').join('')+(!p.places.length?meta('请先选择优先城市。'):'')+'</details>'
}
function mine(){
 const tabs=['收藏','投递','待核','已移出','偏好记录'],list=[p.saved,Object.keys(p.stage),Object.keys(p.marks).filter(k=>p.marks[k]==='unclear'),uniq([...p.removed,...Object.keys(p.marks).filter(k=>p.marks[k]==='less')]),Object.keys(p.marks).filter(k=>p.marks[k]==='more')][tabs.indexOf(mineTab)]
 return '<div class="bar"><h1>我的</h1>'+link('岗位对比 '+p.compare.length,'compare','primary')+'</div><div class="rail">'+tabs.map(t=>btn(t,'tab',t,mineTab===t)).join('')+'</div>'+
 (list.length?list.map(k=>{let x=find(k);return panel(meta((k.startsWith('job-')?'岗位':'资讯')+' · '+(p.stage[k]||p.why[k]||mineTab))+(x?link([x.company,x.title].filter(Boolean).join(' · '),k,'title'):meta((p.snap[k]||'原条目')+' · 暂不可用'))+(mineTab==='已移出'?btn('恢复','restore',k):''))}).join(''):empty('这里暂时没有记录。'))+
 bar('推荐偏好')+panel(block('优先城市','按点选顺序排列，再点取消。')+row(...cities.slice(1).map(c=>btn((p.places.includes(c)?p.places.indexOf(c)+1+' ':'')+c,'places',c,p.places.includes(c))))+btn('仅看所选城市','strict','',p.strict)+salaryPrefs()+bar('排除城市')+row(...cities.slice(1).map(c=>btn(c,'exclude',c,p.exclude.includes(c))))+bar('优先方向')+row(...topics.map(c=>btn(c,'topics',c,p.topics.includes(c))))+bar('喜欢的任务')+row(...Object.keys(tasks).map(c=>btn(c,'tag',c,p.tags.includes(c))))+bar('关注主题')+row(...uniq([...index.values()].map(x=>x.tag)).map(c=>btn(c,'tag',c,p.tags.includes(c))))+meta('兴趣和主题影响排序，收藏不改变排名。'))+
 panel(bar('关于与更新')+meta('界面 '+appVersion+' · 岗位核验 '+feeds.jobs.reviewDate+' · 资讯整理 '+feeds.news.reviewDate)+meta(sync||'等待本次同步'))+panel(bar('本机数据')+meta('偏好存于当前浏览器。更换设备、清除网站数据或换用主屏幕模式可能看不到记录。同域网页共享存储，请勿保存敏感资料。备份含个人选择，请妥善保管。')+row(btn('导出备份','export'),btn('恢复备份','import'),btn('清除记录','reset'))+'<input hidden type="file" accept=".json" id="backup">')
}
const modal=document.createElement('dialog');document.body.append(modal)
function dialog(body){modal.innerHTML=body+btn('关闭','close');modal.showModal()}
function render(){
 const x=find(route),sub=x||route==='compare',active=x?(isJob(x)?'jobs':'watch'):route
 nav.hidden=!!sub;$('.masthead').hidden=!!sub
 for(let el of nav.querySelectorAll('a'))if(el.hash==='#'+active)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')
 root.innerHTML=(fatal?empty('未能保存，当前更改仅在本次使用有效。'):'')+(x?(isJob(x)?jobDetail(x):article(x)):({today,jobs:jobPage,watch,mine,compare:comparison}[Object.hasOwn({today,jobs:1,watch,mine,compare:1},route)?route:'']?.()||back()+empty('该条目已下架或地址无效。')))
 root.classList.toggle('detail',!!sub)
}
function remember(){
 const el=[...root.querySelectorAll('.job,.story')].find(e=>e.getBoundingClientRect().bottom>80)
 pos[route]={y:scrollY,id:el?.querySelector('.title')?.hash||el?.hash,top:el?.getBoundingClientRect().top}
}
function restore(){const s=pos[route],el=s?.id&&[...root.querySelectorAll('a')].find(a=>a.hash===s.id)?.closest('.job,.story');scrollTo(0,el?scrollY+el.getBoundingClientRect().top-s.top:s?.y||0)}
history.scrollRestoration='manual'
window.addEventListener('hashchange',()=>{
 remember();let next=location.hash.slice(1)||'today'
 if(!pages.includes(next)&&next!==origin[route])origin[next]=route; if(next==='mine'&&pages.includes(route))mineTab='收藏'
 route=next;if(modal.open)modal.close();toast.replaceChildren()
 if(find(route)){p.last=route;persist()}
 render();restore();root.classList.remove("enter");void root.offsetWidth;root.classList.add("enter")
})
function refresh(t,rev=false){
 visibleNews=fresh().map(n=>n.id).join()
 const focus=document.activeElement,ident=focus?.dataset?.a,val=focus?.dataset?.v
 persist();render();if(ident)[...root.querySelectorAll('button')].find(x=>x.dataset.a===ident&&x.dataset.v===val)?.focus({preventScroll:true})
 if(t)message(t,rev)
}
function remove(k,reason){
 if(p.removed.includes(k))return
 const initial=[...p.slots];undo={k,initial,old:p.marks[k],why:p.why[k],removed:p.removed.includes(k)}
 p.removed.push(k);p.why[k]=reason;const q=queue(),add=q.queue.find(x=>!initial.includes(x.key))
 if(route===k){setTimeout(()=>message('已移出'+(add?' · 补入 '+add.title:''),true),100)}
 refresh('已移出'+(add?' · 补入 '+add.title:''),true);if(!q.reserve)syncFeeds()
}
document.addEventListener('click',async e=>{
 let b=e.target.closest('[data-a]');if(!b)return
 const {a,v}=b.dataset,[k,s]=v.split(':'),x=find(v)
 if(a==='close')return modal.close()
 if(a==='back'){if(origin[route]&&history.length>1)history.back();else location.hash='today';return}
 if(a==='sync')return syncFeeds(true)
 if(a==='changes')return dialog(bar('状态变化')+jobs.filter(j=>j.key in baseline&&baseline[j.key]!==stamp(j)).map(j=>link(j.title+' · '+jobLabel(j),j.key,'resume')).join(''))
 if(a==='stat'){filters={};search='';scope=v==='新机会'?'新增':v==='临期'?'临期':'推荐';category='全部';location.hash=v==='可看资讯'?'watch':'jobs';return}
 if(a==='new'){search='';filters={};scope='新增';pos.jobs=null;location.hash='jobs';return}
 if(a==='load')return
 if(a==='filter')return dialog(bar('筛选岗位')+Object.entries(controls).map(([n,arr])=>'<label>'+n+choice(n,arr,filters[n]||arr[0])+'</label>').join('')+row(btn('查看结果','done','','','primary'),btn('清空','clear')))
 if(a==='reject'){if(v===route){const dest=origin[v]||'jobs';delete pos[v];location.replace('#'+dest)}remove(v,'不感兴趣');return}
 if(a==='reason')return dialog(bar('哪里不合适？')+row(...['工作内容','城市','沟通强度','门槛','待遇','行业'].map(t=>btn(t,'why',t))))
 if(a==='why'&&undo){modal.close();p.why[undo.k]=v;return refresh('已记录原因',true)}
 if(a==='undo'&&undo){
 const u=undo;undo=null;p.removed=p.removed.filter(y=>y!==u.k);if(u.old)p.marks[u.k]=u.old;if(u.why)p.why[u.k]=u.why;else delete p.why[u.k];p.slots=u.initial;return refresh('已撤销')
 }
 if(a==='done'){for(const el of modal.querySelectorAll('select')){if(el.selectedIndex)filters[el.name]=el.value;else delete filters[el.name]}modal.close()}
 if(a==='clear'){filters={};search='';scope='有效';modal.close()}
 if(a==='category')category=v
 if(a==='scope'){scope=v;pos.jobs=null}
 if(a==='tab')mineTab=v
 if(a==='save'){p.saved=flip(p.saved,v);return refresh(p.saved.includes(v)?'已收藏':'已取消收藏')}
 if(a==='compare'){if(p.compare.length>=3&&!p.compare.includes(v))return message('最多选择三个');p.compare=flip(p.compare,v);return refresh('对比清单已更新')}
 if(a==='restore'){undo=null;p.removed=p.removed.filter(t=>t!==v);if(p.marks[v]==='less')delete p.marks[v];delete p.why[v];p.slots=[]}
 if(a==='hide'&&s==='已读'){if(p.why[k]==='已读')delete p.why[k];else p.why[k]='已读';return refresh('阅读状态已保存')}
 if(a==='signal'||a==='hide'||a==='flag'){
 const id=a==='flag'?v:k,mark=a==='flag'?'unclear':a==='hide'?'less':s
 if(p.marks[id]===mark&&a!=='flag'&&(a!=='hide'||p.why[id]===s)){delete p.marks[id];delete p.why[id]}else{p.marks[id]=mark;if(mark==='less')p.why[id]=a==='signal'?'少看此主题':s;else delete p.why[id]}
 p.slots=[];return refresh('偏好已更新')
 }
 if(['places','exclude','topics','tag','strict'].includes(a)){
 if(a==='strict')p.strict=!p.strict
 else{let prop=a==='tag'?'tags':a;p[prop]=flip(p[prop],v);if(a==='places'||a==='exclude'){const other=a==='places'?'exclude':'places';p[other]=p[other].filter(c=>c!==v);p.city='不限'}}
 p.slots=[]
 }
 if(['email','code','url'].includes(a)){
 let str=a==='email'?x.email:a==='code'?x.code||x.original||x.title:x.sourceUrl
 try{await navigator.clipboard.writeText(str);message('已复制')}catch{dialog('<p>'+h(str)+'</p>长按复制')}return
 }
 if(a==='export'){let el=document.createElement('a');el.href=URL.createObjectURL(new Blob([JSON.stringify({format:'forward-1',prefs:clean(p)})],{type:'application/json'}));el.download='向前-偏好-'+day()+'.json';el.click();setTimeout(()=>URL.revokeObjectURL(el.href),2000);return}
 if(a==='import')return $('#backup').click()
 if(a==='reset'){if(!confirm('清除向前的本机收藏、偏好和投递记录？'))return;p=clean(null);baseline={};undo=null;limits={}}
 refresh()
})
root.oninput=e=>{if(e.target.name==='search'){search=e.target.value;$('#results').innerHTML=results()}}
root.onchange=async e=>{
 const el=e.target
 if(el.name==='base')limits[el.dataset.c]=Math.min(9999,Math.max(0,el.valueAsNumber||0))
 if(el.name==='排序'){sort=el.value;p.slots=[];refresh()}
 if(el.name==='进度'){if(el.selectedIndex)p.stage[route]=el.value;else delete p.stage[route];queue();refresh('进度已保存')}
 if(el.id==='backup')try{let f=el.files[0];if(!f||f.size>2000000)throw Error();let a=JSON.parse(await f.text());const next=validateBackup(a,clean);if(confirm('将覆盖本机记录。备份含 '+next.saved.length+' 条收藏、'+Object.keys(next.stage).length+' 条投递进度。继续？')){localStorage.setItem(key,JSON.stringify(next));p=next;undo=null;refresh('已恢复')}}catch{message('无法读取备份，原记录已保留')}
}
let start
document.addEventListener('touchstart',e=>{
 const t=e.touches[0];start=null
 if(!pages.includes(route)||e.touches.length!==1||modal.open||t.clientX<25||t.clientX>innerWidth-25||e.target.closest('button,a:not(.story),input,select,textarea,.rail,dialog,label,summary,[contenteditable]')||getSelection().toString())return
 start=[t.clientX,t.clientY,scrollY]
},{passive:true})
document.addEventListener('touchmove',e=>{if(start&&(e.touches.length!==1||Math.abs(e.touches[0].clientY-start[1])>Math.max(18,Math.abs(e.touches[0].clientX-start[0]))))start=null},{passive:true})
document.addEventListener('touchend',e=>{
 if(!start)return;let [x,y,z]=start;start=null
 let dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y
 if(Math.abs(dx)<Math.max(56,innerWidth*.16,Math.abs(dy)*1.5)||Math.abs(scrollY-z)>8||getSelection().toString())return
 const next=pages[pages.indexOf(route)-Math.sign(dx)];if(next){if(e.cancelable)e.preventDefault();location.hash=next}
},{passive:false})
window.ontouchcancel=window.onresize=()=>start=null
function install(f){Object.assign(feeds,f);rebuild();controls.品类=["全部品类",...uniq(jobs.map(j=>j.tag))];controls.渠道=["全部渠道",...uniq(jobs.map(j=>j.channel))];for(const [k,v] of Object.entries(f))try{localStorage.setItem('forward-'+k,JSON.stringify(v))}catch{}}
let visibleNews=fresh().map(n=>n.id).join()
function expire(){
 const now=day(),current=fresh().map(n=>n.id).join()
 if(now!==previousDay||visibleNews!==current){
 previousDay=now;visibleNews=current;remember();render();restore()
 }
}
setInterval(expire,30000)
async function syncFeeds(explicit=false){
 expire()
 if(busy)return;busy=true;let failed=[],incoming={},now=day()
 await Promise.all(['jobs','news'].map(async k=>{
 try{let r=await fetch('./'+k+'-feed.json',{cache:'no-cache',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(8000)})
 if(!r.ok)throw Error();const raw=await r.text();if(raw.length>1800000)throw Error()
 let f=verify(JSON.parse(raw),k,hosts);if(f.reviewDate>now||f.version<feeds[k].version||f.reviewDate<feeds[k].reviewDate)throw Error()
 if(f.version>feeds[k].version)incoming[k]=f
 }catch{failed.push(k==='jobs'?'岗位':'资讯')}
 }))
 busy=false
 const keys=Object.keys(incoming),changed=previousDay!==now;previousDay=now
 sync=failed.length?failed.join('、')+'同步失败':new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})+' · '+(keys.length?'已取得新版本':'清单未变化')
 if(keys.length&&!explicit&&!safeToUpdate()&&!(incoming.jobs&&revoke(jobs,incoming.jobs.jobs))){pending=incoming;return}
 if(keys.length){install(incoming);pending=null;for(const j of jobs)p.seen[j.key]=stamp(j);persist()}
 if(changed||keys.length||explicit){remember();render();restore();if(explicit)message(sync)}
}
toast.addEventListener('click',e=>{if(e.target.dataset.a==='load'&&pending){install(pending);pending=null;refresh('已载入')}})
window.addEventListener('storage',e=>{if(e.key===key){p=clean(get(key));render()}})
function safeToUpdate(){return !modal.open&&!document.activeElement?.matches('input,select,textarea,[contenteditable]')&&!undo&&!getSelection().toString()}
const restored=resumeView()
if(restored){({scope,category,search,filters,sort,mineTab,baseline}=restored);Object.assign(pos,restored.pos);Object.assign(origin,restored.origin)}
watchRelease(()=>{remember();return {scope,category,search,filters,sort,mineTab,baseline,pos,origin}},safeToUpdate)
document.addEventListener('focusout',()=>setTimeout(()=>{if(pending&&safeToUpdate())syncFeeds(true)},100))
setInterval(()=>{if(pending&&!document.hidden&&safeToUpdate())syncFeeds(true)},3000)
render();for(const j of jobs)p.seen[j.key]=stamp(j);persist()
if(restored)requestAnimationFrame(restore)
syncFeeds()
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncFeeds()})
window.addEventListener('online',()=>syncFeeds());setInterval(()=>{if(!document.hidden)syncFeeds()},300000)

