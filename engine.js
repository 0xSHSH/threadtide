'use strict';
const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
function names(value){
 const list=[...new Set(value.split(',').map(s=>s.trim().replace(/^\/?r\//i,'').toLowerCase()))];
 if(list.length>3||list.some(n=>!/^\w{2,21}$/.test(n)))throw Error('Enter one to three subreddit names, separated by commas.');
 return list;
}
function median(values){
 const v=values.slice().sort((a,b)=>a-b),i=v.length>>1;
 return v.length?(v[i]+v[(v.length-1)>>1])/2:0;
}
function summarize(posts,zone,width,min,metric,threshold){
 const formatter=new Intl.DateTimeFormat('en-GB',{timeZone:zone,weekday:'short',hour:'2-digit',hourCycle:'h23'});
 const slots=Array.from({length:168/width},(_,i)=>({index:i,day:days[Math.floor(i*width/24)],hour:i*width%24,items:[]}));
 const valid=posts.filter(p=>p.score>=min);
 for(const p of valid){
  const parts=Object.fromEntries(formatter.formatToParts(p.time*1000).map(x=>[x.type,x.value]));
  slots[Math.floor((days.indexOf(parts.weekday)*24+Number(parts.hour))/width)].items.push(p);
 }
 for(const b of slots){
  b.count=b.items.length;
  b.median=median(b.items.map(p=>p.score));
  b.comments=median(b.items.map(p=>p.comments));
  b.mean=b.count?Math.round(b.items.reduce((n,p)=>n+p.score,0)/b.count):0;
 }
 const ranked=slots.filter(b=>b.count>=threshold).sort((a,b)=>b[metric]-a[metric]||b.count-a.count||b.mean-a.mean||a.index-b.index);
 return {valid,slots,ranked,avg:valid.length?Math.round(valid.reduce((n,p)=>n+p.score,0)/valid.length):0};
}
async function collect(sub,period,limit,signal,onPage){
 const seen=new Map(),cursors=new Set();
 let after='';
 for(let i=0;i<Math.ceil(limit/100)+2&&seen.size<limit;i++){
  const params=new URLSearchParams({t:period,limit:Math.min(100,limit-seen.size),raw_json:1});
  if(after)params.set('after',after);
  const response=await fetch('https://www.reddit.com/r/'+sub+'/top.json?'+params,{signal,credentials:'omit',redirect:'error',cache:'no-store'});
  if(!response.ok)throw Error(response.status===429?'Reddit rate limit. Wait and retry.':'Reddit returned '+response.status+' for r/'+sub+'. Check public access.');
  const data=(await response.json()).data;
  if(!Array.isArray(data?.children))throw Error('Unexpected Reddit response.');
  for(const {data:p} of data.children){
   if(!p||! /^[a-z0-9]+$/i.test(p.id||'')||!Number.isFinite(p.created_utc)||!Number.isFinite(p.score)||p.subreddit?.toLowerCase()!==sub)continue;
   seen.set(p.id,{id:p.id,title:String(p.title||'Untitled').slice(0,300),time:p.created_utc,score:p.score,comments:Number(p.num_comments)||0});
   if(seen.size>=limit)break;
  }
  onPage(seen.size);
  after=data.after;
  if(!after||cursors.has(after)||!data.children.length)break;
  cursors.add(after);
  await new Promise(r=>setTimeout(r,1000));
 }
 if(!seen.size)throw Error('No public posts returned for r/'+sub+'.');
 return [...seen.values()];
}

function readListing(json){
 const children=json?.data?.children;
 if(!Array.isArray(children)||children.length>6000)throw Error('Choose a Reddit listing with up to 6,000 posts.');
 const grouped=new Map();
 for(const row of children){
  const p=row?.data;
  if(typeof p?.subreddit!=='string'||!/^\w{2,21}$/.test(p.subreddit)||typeof p.id!=='string'||!/^[a-z0-9]+$/i.test(p.id)||!Number.isSafeInteger(p.score)||!Number.isFinite(p.created_utc)||p.created_utc<0||p.created_utc>4102444800)continue;
  const sub=p.subreddit.toLowerCase();
  if(!grouped.has(sub))grouped.set(sub,new Map());
  if(grouped.size>3)throw Error('Choose a listing with up to three communities.');
  grouped.get(sub).set(p.id,{id:p.id,title:String(p.title||'Untitled').slice(0,300),time:p.created_utc,score:p.score,comments:Number.isSafeInteger(p.num_comments)?p.num_comments:0});
 }
 if(!grouped.size)throw Error('No valid Reddit posts found in that file.');
 return Array.from(grouped,([sub,rows])=>({sub,posts:[...rows.values()],period:'file sample',imported:true}));
}
