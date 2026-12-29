// The illustrated panels are standalone artwork. Rebuild the data panels and
// all the actual links on every refresh, using only the public profile snapshot.
import { readFile, writeFile, access } from 'node:fs/promises';
import { computeContributionSummary, getContributionLevel } from './github-data.ts';
const root = new URL('../', import.meta.url);
const load = async path => JSON.parse(await readFile(new URL(path,root),'utf8'));
const data = await load('profile/data/github.json');
const config = await load('profile/config.json');
const home = 'https://github.com/nirmitmangal';
const weeks = data.calendar.weeks;
const days = weeks.flatMap(w=>w.contributionDays);
const summary = computeContributionSummary(weeks,data.calendar.totalContributions);
if (data.isSample || data.user.login !== config.username || !summary.available || !data.repositories.length)
  throw Error('Keeping the previous profile. No complete public snapshot available.');
const accent='#ffe600', ink='#f6f6f2', dim='#bcbdb9', line='#303130';
const esc = s=>String(s).replace(/[\u0000-\u001f]/g,' ').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const date = (s,options={day:'2-digit',month:'short'})=>new Date(s).toLocaleDateString('en-GB',{timeZone:'UTC',...options}).toUpperCase();
const short = (s,n)=>Array.from(s).length<=n?s:Array.from(s).slice(0,n-1).join('')+'…';
const fmt=n=>+n.toFixed(2);
const rect=(x,y,w,h,c=line,r=0)=>`<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="${r}" fill="${c}"/>`;
const text=(x,y,s,z=12,c=dim,align='start',bold=false)=>`<text x="${fmt(x)}" y="${fmt(y)}" font-family="${bold?'Arial, sans-serif':'Consolas, monospace'}" font-size="${z}" font-weight="${bold?700:400}" text-anchor="${align}" fill="${c}">${esc(s)}</text>`;
const heading=(name,w)=>rect(0,1,w,1,'#555')+'<path d="M0 49l5 -18h4l-5 18zM7 49l5 -18h4l-5 18zM14 49l5 -18h4l-5 18z" fill="'+accent+'"/>'+text(34,50,name,26,ink,'start',true);
const dot=(x,y,r,c)=>`<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${r}" fill="${c}"/>`;
const group=(x,y,s)=>`<g transform="translate(${x} ${y})">${s}</g>`;
const selected=['first-repo','TRACEWRAITH','ShipSignal','vowrivet','tactrune']
  .map(name=>data.repositories.find(r=>r.name===name)).filter(r=>r?.createdAt).sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
function timeline(w,small){
  let out=text(0,28,'REPOSITORY TIMELINE',13,ink)+text(w,28,'CREATED',12,dim,'end');
  if(!selected.length)return out;
  const span=Math.max(1,selected.length-1);
  out+=small?rect(8,64,1,span*40):rect(8,64,w-16,1);
  selected.forEach((repo,i)=>{
    const x=small?8:8+(w-16)*i/span, y=small?64+40*i:64;
    const anchor=small||!i?'start':i===span?'end':'middle';
    const c=config.featuredRepos.includes(repo.name)?accent:dim;
    out+=dot(x,y,7,c)+dot(x,y,6,'black')+dot(x,y,3,c)
      +text(small?28:x,small?y+5:100,repo.name==='vowrivet'?'VowRivet':repo.name,16,ink,anchor,true)
      +text(small?w:x,small?y+5:123,date(repo.createdAt,{day:'2-digit',month:'short',year:'numeric'}),11.5,c,small?'end':anchor);
  });
  const path=small?'M8 64v'+span*40:'M8 64h'+(w-16);
  return out+`<path d="${path}" stroke="${accent}" stroke-width="2" stroke-dasharray="27 1000" class="move"><animate attributeName="stroke-dashoffset" values="27;27;-${small?span*40:w};-${small?span*40:w}" keyTimes="0;0.1;0.8;1" dur="10s" repeatCount="indefinite"/></path>`;
}
function numbers(w,items,small){
  const cols=small?2:4;
  return items.map(([value,label],i)=>{
    const x=(i%cols)*w/cols, y=92*Math.floor(i/cols);
    return text(x,y+40,value??'—',String(value).length>9?26:36,i===0?accent:ink,'start',true)+text(x,y+68,label);
  }).join('');
}
function calendar(w,small){
  const colors=['#1c1d1d','#524c13','#948608','#cbb900',accent];
  const n=small?Math.ceil(weeks.length/2):weeks.length, step=(w-26)/n;
  let s='',last=-10;
  weeks.forEach((wk,j)=>{
    if(j===n)last=-10;
    const x=26+j%n*step,y=Math.floor(j/n)*151;
    for(const d of wk.contributionDays){
      if(d.date.endsWith('-01')&&j-last>2&&j%n<n-1){
        s+=text(x,y+13,date(d.date,{month:'short'}),11);
        last=j;
      }
      const day=d.weekday??new Date(d.date).getUTCDay();
      s+=rect(x,y+26+day*step,step-2.3,step-2.3,colors[getContributionLevel(d)],1.6);
    }
  });
  for(let k=0;k<(small?2:1);k++)
    for(const i of [1,3,5])s+=text(0,38+i*step+151*k,'SMTWTFS'[i],11);
  const bottom=small?313:171;
  s+=text(25,bottom,summary.periodStart+'  –  '+summary.periodEnd,11)+text(w-143,bottom,'LESS',10)+text(w,bottom,'MORE',10,dim,'end');
  colors.forEach((c,j)=>s+=rect(w-110+j*15,bottom-10,12,12,c,1));
  return s;
}
function trend(){
  const window=days.slice(-90), vals=window.map(d=>d.contributionCount), max=Math.max(...vals);
  let s=text(0,20,window.length+' DAYS')+text(426,20,vals.reduce((a,b)=>a+b,0)+' CONTRIBUTIONS',12,accent,'end');
  for(const y of [61,103,145])s+=rect(0,y,426,1);
  const xs=i=>fmt(2+422*i/Math.max(1,window.length-1));
  const points=vals.map((v,i)=>[xs(i),fmt(145-92*v/Math.max(1,max))]);
  s+=`<polyline stroke="${accent}" stroke-width="1.6" stroke-linejoin="round" points="${points.join(' ')}" fill="none"/>`;
  const peak=vals.indexOf(max), x=xs(peak);
  if(max>0)s+=dot(x,53,3.5,accent)+text(x+(x<220?10:-10),56,date(window[peak].date)+' / '+max,11,accent,x<220?'start':'end');
  for(const i of [0,1,2,3]){
    const j=Math.round(i*(window.length-1)/3);
    s+=text(xs(j),170,date(window[j].date),11,dim,i===0?'start':i===3?'end':'middle');
  }
  return s+`<circle class="move" r="3" fill="white" opacity="0"><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.03;0.97;1" dur="10s" repeatCount="indefinite"/><animateMotion dur="10s" path="M${points.join(' L')}" repeatCount="indefinite"/></circle>`;
}
function languages(){
  const rows=data.languages.slice(0,4), total=rows.reduce((sum,l)=>sum+l.percent,0);
  let s=text(0,20,'LANGUAGES')+text(426,20,'BY CODE SIZE',12,dim,'end'),offset=0;
  if(!total)return s+text(0,85,'Language totals unavailable');
  for(const [i,row] of rows.entries()){
    const x=i%2*225,y=96+Math.floor(i/2)*48,c=[accent,ink,'#a3a4a3','#646664'][i];
    const size=4.19*row.percent;
    s+=rect(offset,43,size,10,c)+rect(x,y-10,9,9,c)+text(x+17,y,short(row.name,15),15,ink,'start',true)+text(x+199,y,row.percent+'%',14,dim,'end');
    offset+=size+2;
  }
  if(total<100)s+=rect(offset,43,Math.max(0,426-offset),10);
  return s;
}
function panel(small){
  const w=small?432:896, best=summary.mostActiveMonth;
  const stats=[[summary.totalContributions,'CONTRIBUTIONS'],[summary.currentStreak+' days','CURRENT STREAK'],[summary.longestStreak+' days','LONGEST STREAK'],[best?best.count+' in '+best.label.slice(0,3):'—','PEAK MONTH']];
  const meta=[[data.stats.publicRepos,'PUBLIC REPOS'],[data.user.followers,'FOLLOWERS'],[data.user.following,'FOLLOWING'],[data.stats.stars,'STARS EARNED']];
  let body=rect(0,0,w,1)+timeline(w,small), y=small?273:170;
  body+=group(0,y,heading('GitHub activity',w)+text(w,48,summary.periodEnd,12,dim,'end'));
  y+=80;
  body+=group(0,y,numbers(w,stats,small)); y+=small?200:108;
  body+=group(0,y,calendar(w,small));y+=small?354:208;
  body+=rect(0,y,w,1)+group(0,y+18,trend())+group(small?0:470,y+(small?230:18),languages());
  y+=small?429:220;
  body+=rect(0,y,w,1)+group(0,y+18,numbers(w,meta,small));y+=small?224:130;
  body+=group(0,y,heading('Recent commits',w));
  return [body,y+74];
}
function commit(row,small){
  const w=small?432:896;
  let s=rect(0,0,w,1)+text(0,29,row.sha,13,accent)+text(83,29,short(row.repo,small?23:12),14,ink,'start',true)+text(w,29,date(row.date),12,dim,'end');
  if(!small)return [s+text(195,29,short(row.title,74),13),51];
  const title=short(row.title,99);
  const cut=title.length<=50?title.length:Math.max(30,title.lastIndexOf(' ',50));
  s+=text(0,55,title.slice(0,cut),13.4)+text(0,74,short(title.slice(cut).trim(),50),13.4);
  return [s,92];
}
const files=new Set();
const picture=(name,alt)=>{
  files.add(name);
  return `<picture><source media="(max-width: 720px)" srcset="assets/signal/${name}-mobile.svg"><img align="top" src="assets/signal/${name}.svg" width="100%" alt="${esc(alt)}"></picture>`;
};
async function generate(name,label,fn){
  for(const small of [false,true]){
    const [body,h]=fn(small),w=small?480:960;
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img"><title>${esc(label)}</title><style>@media (prefers-reduced-motion: reduce){.move{display:none}}</style>${rect(0,0,w,h,'black')}${group(small?24:32,0,body)}</svg>\n`;
    await writeFile(new URL('assets/signal/'+name+(small?'-mobile':'')+'.svg',root),svg);
  }
  return picture(name,label);
}
const link=(url,body)=>`<a href="${esc(url)}">${body}</a>`;
const nav=[{label:'Profile',url:home},...config.socials].map(({label,url},i)=>
  link(url,`<img align="top" src="assets/signal/${label.toLowerCase()}.svg" alt="${label}" width="${[55,15,16,14][i]}%">`)).join('');
const lines=['<div align="center">',nav,picture('intro','Nirmit Mangal · B.Tech Communication and Computer Engineering, LNMIIT Jaipur. I build tools to debug MCP servers, spot release blockers and limit what AI agents can spend.')];
const captions = {
  TRACEWRAITH: 'Replay MCP failures to find the first error.',
  ShipSignal: 'Follow Jira release dependencies and simulate delays.',
  vowrivet: 'Stop browser agents from exceeding approved prices.',
};
for(const name of config.featuredRepos){
  if(!Object.hasOwn(captions,name))throw Error('Missing Signal artwork for '+name);
  lines.push(link(home+'/'+name,picture(name.toLowerCase(),name+' — '+captions[name])));
}
lines.push(picture('stack','Engineering stack and project focus. C/C++, Python, TypeScript, JavaScript, MCP, Firebase AI, Zod, React, Next.js, Tailwind, GSAP, Node.js, Express and GitHub Actions.'));
lines.push(await generate('activity',`Repository timeline and activity through ${summary.periodEnd}. ${summary.totalContributions} contributions. Current streak ${summary.currentStreak}, longest ${summary.longestStreak} days.`,panel));
const commits=data.recentActivity.filter(row=>row.kind==='commit'&&/^[\w.-]+$/.test(row.repo)&&row.url?.startsWith(home+'/'+row.repo+'/commit/')&&/^[a-f0-9]{40}$/i.test(row.url.split('/').at(-1))).slice(0,4);
for(const [i,row] of commits.entries())lines.push(link(row.url,await generate('commit-'+i,row.repo+' · '+row.sha+' · '+row.title,m=>commit(row,m))));
if(!commits.length)lines.push(link(home+'?tab=repositories','Browse public repositories'));
lines.push(picture('signature','NM · Jaipur, India'),config.socials.map(s=>link(s.url,s.label)).join(' · '),'</div>');
for(const name of files)for(const suffix of ['','-mobile'])await access(new URL('assets/signal/'+name+suffix+'.svg',root));
await writeFile(new URL('README.md',root),lines.join('\n')+'\n');
