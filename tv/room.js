'use strict';
(() => {
 const el=id=>document.getElementById(id);
 const guide=el('guide'),input=el('search'),cover=el('cover'),mount=el('mount');
 const byNumber=new Map();
 for(const c of stations) for(const n of [c.n,...c.aliases])byNumber.set(n,c);
 const cards={
  6663:['Mood Loops','Jazz, then a stranger dream','The lighting is exquisite. Reality is negotiable. Six cinematic dreams by Mood Loops.','city','#943c38','#ee9860',8747],
  1984:['Hunter','Hunter · Pilot and Hard Contract','Los Angeles after dark. Start with the feature-length pilot, then join Hunter and McCall on their next case.','city','#583660','#ee8654',48],
  1987:['After School','21 Jump Street and a hero','Both parts of the 21 Jump Street pilot, followed by a visit from The Greatest American Hero.','city','#6d4151','#f5b166',8747],
  1992:['Highlander','Highlander and The Raven','From The Gathering through The Hunters. Stay for the opening chapter of Highlander: The Raven.','ridge','#2f555b','#e4af74',48],
  301:['WickedAI','Cinema meets the band','A tour through fantasy, sci-fi and the occasional disco. FETCH is a separate short film, available on request.','orbit','#693758','#fa9e58',300],
  501:['WickedAI Star Wars','Imperial news and disco','The Imperial news desk is open, the boy band is on tour and Vader has a birthday coming up.','dune','#934533','#f3ad54',300],
  1701:['WickedAI Star Trek','From red shirts to Picard','The red shirts go first. Deep Space Nine follows, with an acoustic interlude before Picard closes the show.','orbit','#353e75','#c39494',300],
  1989:['WickedAI Unplugged','Five acoustic performances','Five turns, from Data to Seven of Nine, with Gollum, Bellatrix and Sisko in between.','ridge','#59333d','#d47548',300]
 };
 const fringe={
  300:['Right of Reply','Data and Seven share the stage in a Deckwave and WickedAI remix.'],
  48:['Outbound','Start with a distress call from Mars. Meet Kaida in Red Dust, then K-07 on the night shift.'],
  8747:['TRIP','Six films on the strange side of the dial. Start with WHO KNOWS by SIGTERM.']
 };
 const node=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!=null)x.textContent=text;return x};
 const pad=n=>String(n).padStart(2,'0');
 const duration=s=>(s>=3600?Math.floor(s/3600)+':'+pad(Math.floor(s/60)%60):Math.floor(s/60))+':'+pad(s%60);
 const line=c=>c.shows.concat(c.requests);
 const source=x=>'https://www.youtube.com/watch?v='+x.id;
 const flags=new Map();
 let station,position=0,serial=0,frame=null,player=null,api=null;
 // Draw a local station print. No third-party player, poster or script on standby.
 function picture(c){
  const [,,,scene,mid,light]=cards[c.n];
  let seed=c.n;
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  let ink='';
  const path=(d,color,alpha=1)=>'<path d="'+d+'" fill="'+color+'" opacity="'+alpha+'"/>';
  const dot=(x,y,r,fill,a)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" opacity="'+a+'"/>';
  const box=(x,y,w,h,fill,a)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" opacity="'+a+'"/>';
  const haze=()=>{for(let i=0;i<55;i++)ink+=box(Math.floor(rng()*1200)-40,Math.floor(100+rng()*280),Math.floor(40+rng()*400),1+rng()*6,mid,rng()*.28)};
  function hills(y,amplitude,color,alpha,roughness){
   let d='M-10 680 ';
   for(let j=-1;j<=121;j++){
    const u=Math.floor(y+amplitude*(Math.sin(j*.057+1.5)+Math.cos(j*.124+2.5)*.55+Math.sin(j*.221)*.12)+roughness*(rng()-.5));
    d+='L'+j*10+' '+u+' ';
   }
   ink+=path(d+'L1210 680Z',color,alpha);
  }
  ink+=box(0,0,1200,675,'url(#sky)',1);
  for(let i=0;i<175;i++)ink+=dot(Math.round(rng()*1200),Math.round(rng()*345),i%11?1:2,'#ffecd2',.24+rng()*.65);
  const sx=scene==='orbit'?925:884,sy=scene==='dune'?192:225;
  ink+=dot(sx,sy,365,'url(#glow)',.76);
  ink+=dot(sx,sy,scene==='orbit'?160:132,'url(#sun)',1);
  if(scene==='orbit'){
   ink+=dot(sx-28,sy+25,138,'#170f21',.8);
   ink+='<g transform="rotate(-21 925 225)" fill="none" stroke="#ffdcbe"><ellipse cx="925" cy="225" rx="344" ry="39" opacity=".4" stroke-width="1.5"/><ellipse cx="925" cy="225" rx="305" ry="29" opacity=".18" stroke-width="10"/><ellipse cx="925" cy="225" rx="330" ry="34" opacity=".9" stroke-width="2"/></g>';
   ink+=dot(688,155,12,'#f5c3a6',.9);
  }else{
   if(scene==='dune')ink+=dot(654,174,49,'#ffdead',.88);
   haze()
  }
  if(scene==='city'){
   hills(345,35,mid,.71,12);
   for(let i=0;i<2;i++){
    const color=i?'#200f1a':'#592735';
    for(let x=-35;x<1200;){
     const w=12+Math.floor(rng()*42),y= Math.floor(400-rng()*(i?115:170));
     ink+=box(x,y,w,450-y,color,i?1:.79);
     if(rng()>.7)ink+=box(x+w/2,y-23,1.9,24,color,.86);
     for(let wx=x+5;wx<x+w-5;wx+=8)for(let wy=y+10;wy<425;wy+=10)if(rng()>.8)ink+=box(wx,wy,4,3,'#ffd193',.5+rng()*.47);
     x+=w+Math.floor(rng()*5)
    }
   }
   ink+=path('M945 431V207H952V187H961V170H966V118H970V170H976V187H985V207H992V431Z','#210f19');
   for(let y=214;y<406;y+=10)ink+=box(951,y,35,2,light,rng());
   ink+=box(0,427,1200,248,'url(#lake)',1);
   for(let i=0;i<490;i++){
    const x=540+rng()*660,y=431+rng()*230,a=Math.exp(-Math.abs(x-sx)/116);
    ink+=box(x,y,2+rng()*44,1+rng()*3,'#ffd7a0',.1+(a*.55*rng()));
   }
  }else{
   const jag=scene==='dune'?0:18;
   hills(328,68,light,.28,jag);hills(375,92,mid,.72,jag);
   hills(438,87,'#442534',.74,jag);hills(528,80,'#221820',.94,jag);
   if(scene==='ridge')for(let x=779;x<1210;x+=6){
    const y=585-(x-765)*.32+35*Math.sin(x*.018),r=(.45+rng())*(x-675)/6;
    ink+=path('M'+(x-r*.19)+' 675V'+y+'l'+(r*.19)+' '+(-r)+' '+r*.19+' '+r+'V675Z','#110f16');
   }
  }
  ink+=box(0,0,1200,675,'url(#shade)',1);
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>'+
    '<linearGradient id="sky" x2=".12" y2="1"><stop stop-color="#130f1d"/><stop offset=".46" stop-color="'+mid+'"/><stop offset=".66" stop-color="'+light+'"/><stop offset="1" stop-color="#181419"/></linearGradient>'+
    '<linearGradient id="lake" x2="0" y2="1"><stop stop-color="'+mid+'"/><stop offset="1" stop-color="#1a0e18"/></linearGradient>'+
    '<radialGradient id="glow"><stop stop-color="'+light+'"/><stop offset="1" stop-color="'+light+'" stop-opacity="0"/></radialGradient>'+
    '<linearGradient id="sun" x2="0" y2="1"><stop stop-color="#fff1b7"/><stop offset="1" stop-color="'+light+'"/></linearGradient>'+
    '<linearGradient id="shade" x1=".76" x2=".08" y1="0" y2=".75"><stop stop-color="#170905" stop-opacity="0"/><stop offset=".62" stop-color="#180c0b" stop-opacity=".49"/><stop offset="1" stop-color="#0c0809" stop-opacity=".94"/></linearGradient>'+
    '</defs>'+ink+'</svg>';
 }
 // Likes belong to the uploader. Give the viewer the original in another tab.
 function likeLink(link,x){
  link.href=source(x);
  link.target='_blank';link.rel='noopener noreferrer';
  link.title='Like on YouTube · '+x.title+' by '+x.by+' · Opens the original in a new tab';
  link.setAttribute('aria-label',link.title);
  return link;
 }
 function button(c,x,i,search=false){
  const btn=node('button','entry');
  btn.append(node('span','idx',search?c.n:pad(i+1)));
  const text=node('span');text.append(node('strong','',x.title));
  if(search||x.by!==c.shows[0].by||c.episode)text.append(node('small','',search&&c.name!==x.by?c.name+' · '+x.by:x.by));
  btn.append(text,node('span','time',duration(x.seconds)));
  btn.addEventListener('click',()=>{
   if(search)guide.close();
   if(station!==c||position!==i||!frame)cue(c,i,true);
   reveal();
  });
  const row=node('div','listing');
  const like=likeLink(node('a','guide-like'),x);
  const [thumb,arrow]=el('like-original').querySelectorAll('svg');
  like.append(thumb.cloneNode(true),node('span','','Like'),arrow.cloneNode(true));
  row.append(btn,like);
  return row;
 }
 function reveal(){
  el('screen').scrollIntoView({block:'nearest'});
  (frame||el('play')).focus({preventScroll:true})
 }
 function fill(c){
  const [title,,description,,,,dest]=cards[c.n],other=fringe[dest],q=el('programmes');
  for(const [n,btn] of flags)btn.setAttribute('aria-pressed',String(n===c.n));
  el('title').textContent=title;el('title').classList.toggle('long',title.length>13);
  el('art').innerHTML=picture(c);
  el('guide-title').textContent=c.name;
  el('count').textContent=c.shows.length+(c.episode?' episodes':' films')+' · '+duration(c.shows.reduce((a,x)=>a+x.seconds,0));
  el('intro').textContent=description;
  q.replaceChildren();
  line(c).forEach((x,i)=>{
   if(i===c.shows.length)q.append(node('h3','','On request'));
   if(c.n===1992&&(i===0||i===22))q.append(node('h3','',i===0?'Highlander · Season one':'Highlander · The Raven'));
   q.append(button(c,x,i))
  });
  el('explore').href='https://claudiaverse.com/tv/?ch='+dest;
  el('other-number').textContent='ClaudiaVerse TV · CH '+dest;
  el('other-title').textContent=other[0];
  el('other-info').textContent=other[1];
 }
 function guideResults(){
  const text=input.value.toLowerCase().trim();
  const results=el('results');results.replaceChildren();
  let count=0;
  for(const c of stations){
   const match=[c.n,c.name,...c.aliases,c.episode?'classic':'',...cards[c.n].slice(0,2)].join(' ').toLowerCase().includes(text);
   const rows=line(c).map((x,i)=>match||[x.title,x.by,x.handle,x.id].join(' ').toLowerCase().includes(text)?button(c,x,i,true):null).filter(Boolean);
   if(!rows.length)continue;
   count+=rows.length;
   results.append(node('h3','',c.name),...rows);
  }
  results.scrollTop=0;
  el('result-count').textContent=count?count+' '+(count===1?'programme':'programmes')+' · Select to cue':'No matches. Try another title.'
 }
 function browse(term=''){
  input.value=term;guideResults();guide.showModal();input.focus()
 }
 function stop(){
  serial++;
  try{player?.destroy()}catch{}
  player=null;frame=null;mount.replaceChildren();mount.hidden=true;cover.hidden=false;
  el('stopper').disabled=true;
  el('status').textContent=position>=station.shows.length?'On request':'Ready';
 }
 function cue(c,i=0,save=true){
  if(!c||!line(c)[i])return;
  const changed=station!==c;
  const x=line(c)[i];
  station=c;position=i;stop();
  if(changed)fill(c);
  document.title=c.name+' · CH '+c.n+' · Fireside TV';
  el('film').textContent=x.title;el('clock').textContent=duration(x.seconds);
  el('index').textContent='CH '+c.n+'   /   '+(i>=c.shows.length?'On request':(c.episode?'Episode ':'Film ')+pad(i+1)+' of '+pad(c.shows.length));
  el('play-label').textContent=c.episode?'Play episode':'Play film';
  el('credit').textContent=x.by;el('credit').href='https://www.youtube.com/'+x.handle;
  el('original').href=source(x);
  likeLink(el('like-original'),x);
  [...el('programmes').querySelectorAll('button')].forEach((b,j)=>b.setAttribute('aria-current',String(i===j)));
  if(save){
   const u=new URL(location.href);u.search='';u.searchParams.set('ch',c.n);
   if(i)u.searchParams.set('v',x.id);
   if(location.href!==u.href)history[save==='replace'?'replaceState':'pushState'](null,'',u);
  }
 }
 function move(step,advance=false){
  const n=station.shows.length,here=position>=n?(step>0?-1:0):position;
  const playing=!!frame;
  cue(station,(here+step+n)%n,advance?'replace':true);
  if(playing)play()
 }
 function ready(){
  if(window.YT?.Player)return Promise.resolve(window.YT);
  if(api)return api;
  api=new Promise((resolve,reject)=>{
   const tag=document.createElement('script');
   window.onYouTubeIframeAPIReady=()=>resolve(window.YT);
   tag.src='https://www.youtube.com/iframe_api';
   tag.onerror=()=>{api=null;tag.remove();reject()};
   document.head.append(tag)
  });
  return api
 }
 function play(){
  if(frame)return;
  const x=line(station)[position],version=serial;
  const p=new URLSearchParams({playsinline:'1',rel:'0',enablejsapi:'1',autoplay:'1'});
  if(/^https?:$/.test(location.protocol))p.set('origin',location.origin);
  frame=node('iframe');frame.title='YouTube · '+x.title;
  frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
  frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';
  frame.src='https://www.youtube-nocookie.com/embed/'+x.id+'?'+p;
  mount.hidden=false;cover.hidden=true;mount.replaceChildren(frame);
  el('status').textContent='Selected';el('stopper').disabled=false;
  ready().then(YT=>{
   if(version!==serial||!frame)return;
   player=new YT.Player(frame,{events:{
    onStateChange:e=>{
     if(version!==serial||!frame)return;
     if(e.data===0){
      if(el('auto').checked&&position<station.shows.length)move(1,true);
      else el('status').textContent='Ended';
     }else if(e.data===1)el('status').textContent='Playing';
     else if(e.data===2)el('status').textContent='Paused'
    },
    onError:()=>{if(version===serial)el('status').textContent='Try YouTube or the next title'}
   }});
  }).catch(()=>{if(version===serial)el('status').textContent='Manual controls'})
 }
 function route(){
  if(guide.open)guide.close();
  const u=new URL(location.href),q=u.searchParams.get('q')||'';
  const ch=byNumber.get(Number(u.searchParams.get('ch')))||(q==='classic'?byNumber.get(1984):stations[0]);
  const i=line(ch).findIndex(x=>x.id===u.searchParams.get('v'));
  cue(ch,i===-1?0:i,false);
  if(q)browse(q);
 }
 for(const c of stations){
  const btn=node('button','station'),text=node('span');
  text.append(node('strong','',c.name),node('small','',cards[c.n][1]));
  btn.append(node('span','ch-no',c.n),text);
  btn.addEventListener('click',()=>{
   const loaded=!!frame;
   if(station!==c){cue(c);if(loaded)play()}
   reveal()
  });
  flags.set(c.n,btn);el('channels').append(btn)
 }
 el('play').onclick=()=>{play();frame?.focus({preventScroll:true})};
 el('stopper').onclick=()=>{stop();el('play').focus({preventScroll:true})};
 el('prev').onclick=()=>move(-1);
 el('forward').onclick=()=>move(1);
 el('browse').onclick=()=>browse();
 el('close').onclick=()=>guide.close();
 input.oninput=guideResults;
 window.addEventListener('popstate',route);
 route()
})();
