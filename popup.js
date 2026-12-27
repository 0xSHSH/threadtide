'use strict';
const $=id=>document.getElementById(id);
const node=(type,text)=>{const el=document.createElement(type);el.textContent=text;return el};
const storage=chrome.storage.local;
if(location.protocol==='chrome-extension:' && !location.search && innerWidth<320)document.body.style.width='580px';
let data=[],active=0,selected=null,stats=[],controller,shown=20;
const settings=['subs','preset','period','limit','min','zone','metric','width','threshold'];
const prefs=()=>Object.fromEntries(settings.map(k=>[k,$(k).value]));
const say=msg=>$('status').textContent=msg;
const hour=h=>String(h).padStart(2,'0');
const label=b=>b.day+' '+hour(b.hour)+'–'+hour(b.hour+Number($('width').value));
const fmt=n=>n.toLocaleString('en-US');
const metric=()=>$('metric').selectedOptions[0].textContent;
const zones=new Set([Intl.DateTimeFormat().resolvedOptions().timeZone,'UTC','Asia/Kolkata',...Intl.supportedValuesOf('timeZone')]);
for(const z of zones)$('zone').add(new Option(z,z));
function theme(light){
 document.documentElement.classList.toggle('light',light);
 $('theme').textContent=light?'Dark':'Light';
}
$('theme').onclick=()=>{theme(!document.documentElement.classList.contains('light'));storage.set({light:document.documentElement.classList.contains('light')})};
$('expand').onclick=()=>chrome.tabs.create({url:chrome.runtime.getURL('popup.html?tab')});
$('preset').onchange=()=>{
 const preset={quick:['month',100,100],deep:['year',500,1000],viral:['year',500,2000]}[$('preset').value];
 if(preset){[$('period').value,$('limit').value,$('min').value]=preset;$('width').value=2;render()}
 else $('advanced').open=true;
};
for(const id of ['period','limit','min'])$(id).onchange=()=>{$('preset').value='custom';render()};
for(const id of ['zone','metric','width','threshold'])$(id).onchange=()=>{render();storage.set({view:{$zone:$('zone').value,metric:$('metric').value,width:$('width').value,threshold:$('threshold').value}})};
$('cancel').onclick=()=>controller?.abort();
$('form').onsubmit=async e=>{
 e.preventDefault();
 if(controller)return;
 let subs;
 try{subs=names($('subs').value)}catch(error){say(error.message);return}
 const config=prefs(),next=[],errors=[];
 controller=new AbortController();
 const signal=controller.signal;
 const timer=setTimeout(()=>controller?.abort(),100000);
 $('progress').hidden=$('cancel').hidden=false;
 $('progress').value=0;$('progress').max=config.limit*subs.length;
 const inputs=document.querySelectorAll('form input,form select,#scan,#demo,#forget,#import');
 inputs.forEach(el=>el.disabled=true);
 try{
  for(const [index,sub] of subs.entries()){
   say('Reading r/'+sub+'…');
   try{
    const posts=await collect(sub,config.period,+config.limit,signal,n=>{
     $('progress').value=index*config.limit+n;say('r/'+sub+' · '+n+' posts');
    });
    next.push({sub,posts,period:config.period,at:Date.now()});
   }catch(err){if(signal.aborted)throw err;errors.push('r/'+sub+' · '+err.message)}
  }
  if(next.length){
   data=next;active=0;render();
   try{await storage.set({last:{data,config}})}catch{errors.push('Cache full. Results shown for this session only.')}
  }
  say(errors.join(' · ')||'Scan complete. Reddit may return fewer posts than requested.');
 }catch{say('Scan stopped. Previous results retained.')}
 finally{clearTimeout(timer);controller=null;inputs.forEach(el=>el.disabled=false);$('progress').hidden=$('cancel').hidden=true}
};
function choose(b){
 selected=selected===b?null:b;shown=20;
 document.querySelectorAll('#heat button').forEach((el,i)=>el.setAttribute('aria-pressed',String(selected?.index===i)));
 renderPosts();
}
function render(){
 $('results').hidden=!data.length;
 if(!data.length)return;
 const key=$('metric').value,w=+$('width').value,minimum=+$('threshold').value;
 stats=data.map(d=>summarize(d.posts,$('zone').value,w,+$('min').value,key,minimum));
 const d=data[active],s=stats[active];
 $('stamp').textContent=(d.demo?'DEMO · simulated data':d.imported?'IMPORTED · local file':new Date(d.at).toLocaleString())+' · '+d.period+' · '+$('zone').value+' · score ≥ '+$('min').value;
 $('cards').replaceChildren();
 stats.forEach((a,i)=>{
  const el=node('button','r/'+data[i].sub);
  el.setAttribute('aria-pressed',String(i===active));
  el.append(node('strong',a.ranked.length?label(a.ranked[0]):'No eligible slot'),node('small',a.valid.length+' of '+data[i].posts.length+' posts · avg '+fmt(a.avg)));
  if(a.ranked.length)el.append(node('small',metric()+': '+fmt(a.ranked[0][key])+' · n='+a.ranked[0].count));
  el.onclick=()=>{active=i;render()};$('cards').append(el);
 });
 $('heading').textContent='r/'+d.sub;
 $('top').replaceChildren();
 if(!s.ranked.length)$('top').textContent='Too few matching posts. Lower the score or sample minimum, or widen the window.';
 s.ranked.slice(0,3).forEach(b=>{
  const el=node('button','');el.append(node('b',label(b)),node('small',metric()+': '+fmt(b[key])+' · n='+b.count));el.onclick=()=>choose(b);$('top').append(el);
 });
 const grid=$('heat');grid.replaceChildren(node('span',''));
 grid.style.gridTemplateColumns='32px repeat('+24/w+',minmax(21px,1fr))';
 for(let h=0;h<24;h+=w)grid.append(node('span',hour(h)));
 const max=Math.max(1,...s.slots.map(b=>b[key]));
 for(const b of s.slots){
  if(!b.hour)grid.append(node('span',b.day));
  const el=node('button','');
  el.style.setProperty('--level',(b.count?12+88*Math.max(0,b[key])/max:0)+'%');
  if(b.count&&b.count<minimum)el.className='low';
  el.title=label(b)+' · '+b.count+' posts · '+metric()+': '+b[key];el.setAttribute('aria-label',el.title);
  el.onclick=()=>choose(b);grid.append(el);
 }
 choose(null);
}
function renderPosts(){
 const list=selected?selected.items:stats[active].valid;
 $('selection').textContent=(selected?label(selected):'All posts')+' · '+list.length;
 $('clear').hidden=!selected;$('more').hidden=shown>=list.length;
 $('posts').replaceChildren();
 for(const p of list.slice(0,shown)){
  const el=node(data[active].demo?'div':'a',p.title);
  if(!data[active].demo){el.href='https://www.reddit.com/comments/'+p.id;el.target='_blank';el.rel='noopener noreferrer'}
  el.append(node('small','↑ '+fmt(p.score)+' · '+p.comments+' comments · '+new Date(p.time*1000).toLocaleString('en-GB',{timeZone:$('zone').value})));
  $('posts').append(el);
 }
}
$('more').onclick=()=>{shown+=20;renderPosts()};
$('clear').onclick=()=>choose(null);
$('copy').onclick=async()=>{
 const rows=stats.map((s,i)=>'r/'+data[i].sub+' — '+(s.ranked.slice(0,3).map(b=>label(b)+'h '+b[$('metric').value]+' (n='+b.count+')').join(', ')||'no eligible slots'));
 try{await navigator.clipboard.writeText([$('stamp').textContent,metric()+' · min posts '+$('threshold').value,...rows,'Based on top posts only.'].join('\n'));say('Summary copied.')}catch{say('Clipboard unavailable. Try opening in a tab.')}
};
$('csv').onclick=()=>{
 const rows=['source,community,period,timezone,min_score,day,start_hour,end_hour,count,median_score,mean_score,median_comments,eligible'];
 stats.forEach((s,i)=>s.slots.forEach(b=>rows.push([data[i].demo?'demo':data[i].imported?'import':'reddit',data[i].sub,data[i].period,$('zone').value,Number($('min').value),b.day,b.hour,b.hour+Number($('width').value),b.count,b.median,b.mean,b.comments,b.count>=Number($('threshold').value)].join(','))));
 const el=node('a','');el.href=URL.createObjectURL(new Blob([rows.join('\r\n')],{type:'text/csv'}));el.download='ThreadTide.csv';el.click();setTimeout(()=>URL.revokeObjectURL(el.href),2000);
};
$('forget').onclick=async()=>{await storage.clear();location.reload()};
$('demo').onclick=()=>{
 data=['design','webdev','startups'].map((sub,j)=>({sub,demo:true,period:'month',posts:Array.from({length:100},(_,i)=>({
  id:String(i),score:1800-i*13,comments:Math.round(200/(i+1))+j,time:1704067200+3600*(i<13?34+28*j:i<22?108+j*2:(i*37+j*7)%168),
  title:['Comparing two onboarding flows','How we cut our build time','What changed after launch'][i%3]+' · Sample '+(i+1)
 }))}));
 active=0;$('preset').value='quick';$('preset').onchange();$('zone').value='UTC';$('threshold').value='3';$('metric').value='count';render();say('Example only · no Reddit requests.'); 
};
async function init(){
 const {last,view,light}=await storage.get(['last','view','light']);
 theme(!!light);
 if(last){for(const k of settings)$(k).value=last.config[k];data=last.data;say('Cached results · Analyze to refresh.')}
 if(view){for(const k of ['metric','width','threshold'])$(k).value=view[k];if(zones.has(view.$zone))$('zone').value=view.$zone}
 render();
 try{
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  const sub=tab?.url?.match(/^https:\/\/(?:www\.|old\.|new\.)?reddit\.com\/r\/(\w{2,21})(?:\/|$)/i)?.[1];
  if(sub&&!$('subs').value)$('subs').value=sub;
 }catch{}
}
init().catch(()=>say('Could not restore local data. Clear it and try again.'));

$('import').onclick=()=>$('file').click();
$('file').onchange=async()=>{
 const file=$('file').files[0];$('file').value='';
 if(!file||controller)return;
 try{
  if(file.size>8*1024*1024)throw Error('Choose a JSON file under 8 MB.');
  const groups=readListing(JSON.parse(await file.text()));
  if(controller)return;
  data=groups;active=0;$('min').value='0';$('preset').value='custom';render();
  say('Imported locally. Select a minimum score under Scan settings.');
 }catch(err){say(err instanceof SyntaxError?'Invalid JSON file.':err.message)}
};
