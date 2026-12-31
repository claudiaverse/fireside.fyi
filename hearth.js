(() => {
'use strict';
const $=id=>document.getElementById(id), sound=window.hearthSound, fire=window.fireplace;
const fires=[
 {name:'The Lodge',heat:.68,wind:.26,sparks:.64,rain:0,tint:[1,1.04,1]},
 {name:'Night Rain',heat:.43,wind:.37,sparks:.21,rain:.70,tint:[.93,1.03,1.40]},
 {name:'High Burn',heat:.97,wind:.83,sparks:.93,rain:0,tint:[1,1.13,1.13]},
 {name:'Afterglow',heat:.12,wind:.08,sparks:.15,rain:0,tint:[1,.83,.71]}
];
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let paused=motion.matches, playing=false,mode=0,settings={volume:.55},hideTimer,msgTimer,request=0;
const inputs=new Map();
function save(){
 const {heat,wind,sparks,rain,volume}=settings;
 try{localStorage.setItem('fireside.v1',JSON.stringify({mode,heat,wind,sparks,rain,volume}))}catch{}
}
function change(){
 for(const [id,range] of inputs){
   const pct=Math.round(settings[id]*100);
   range.value=pct;range.style.setProperty('--progress',pct+'%');range.nextElementSibling.value=pct+'%';
 }
 sound.set(settings);fire.set(settings);save();
}
function preset(i,initial=false){
 mode=(i+fires.length)%fires.length;Object.assign(settings,fires[mode]);
 $('count').textContent='Fire 0'+(mode+1)+' / 04';$('name').textContent=settings.name;
 if(!initial)change();
}
function button(id,icon,label){
 const b=$(id);b.querySelector('use').setAttribute('href','#'+icon);b.title=label;b.setAttribute('aria-label',label);
}
function message(text){
 $('hint').hidden=true;clearTimeout(msgTimer);$('status').textContent=text;
 msgTimer=setTimeout(()=>$('status').textContent='',2400);
}
function pause(value){
 paused=value;fire.pause(value);button('freeze',value?'play':'pause',value?'Resume fire':'Pause fire');
}
function refreshSound(){
 button('sound',playing?'soundon':'soundoff',playing?'Mute sound':'Turn sound on');
 $('enable').setAttribute('aria-pressed',playing);$('enable').textContent=playing?'On':'Off';
}
async function toggleSound(enable=!playing){
 const seq=++request;
 if(!enable){sound.stop();playing=false;refreshSound();return}
 if(!settings.volume){settings.volume=.55;change()}
 let ok=false;
 try{ok=await sound.start()}catch{}
 if(seq!==request)return;
 playing=!!ok;refreshSound();
 if(!playing)message('Sound unavailable. Tap to try again.');
}
function wake(){
 document.body.classList.remove('night');clearTimeout(hideTimer);
 if(!$('panel').hidden)return;
 hideTimer=setTimeout(()=>{
    if(!$('panel').hidden||document.querySelector('button:focus-visible,a:focus-visible')||document.hidden)return;
    document.body.classList.add('night');
 },8500);
}
function panel(show){
 $('panel').hidden=!show;$('tend').setAttribute('aria-expanded',show);
 if(show){$('dismiss').focus({preventScroll:true});$('panel').scrollTop=0}
 else $('tend').focus({preventScroll:true});
 wake();
}
function addRange(id,text,area){
 const lab=document.createElement('label'),range=document.createElement('input'),output=document.createElement('output');
 range.type='range';range.id="set-"+id;range.min=0;range.max=100;range.setAttribute('aria-label',text);
 output.htmlFor=range.id;lab.append(text,range,output);$(area).append(lab);inputs.set(id,range);
 range.addEventListener('input',()=>{
   settings[id]=+range.value/100;change();
   if(area==='mix'&&!playing&&settings[id]>0)toggleSound(true);
   if(id==='volume'&&settings.volume===0&&playing)toggleSound(false);
 });
}
for(const [key,name] of [['heat','Flame height'],['wind','Draft'],['sparks','Sparks']])addRange(key,name,'burn');
addRange('volume','Volume','mix');addRange('rain','Rain on the roof','mix');
let prefs;
try{prefs=JSON.parse(localStorage.getItem('fireside.v1'))}catch{}
preset(Number.isInteger(prefs?.mode)&&fires[prefs.mode]?prefs.mode:0,true);
for(const k of inputs.keys())if(Number.isFinite(prefs?.[k]))settings[k]=Math.max(0,Math.min(prefs[k],1));
change();pause(paused);
$('before').onclick=()=>preset(mode-1);
$('after').onclick=()=>preset(mode+1);
$('enable').onclick=$('sound').onclick=()=>toggleSound();
$('freeze').onclick=()=>pause(!paused);
motion.addEventListener('change',e=>{if(e.matches)pause(true)});
$('tend').onclick=()=>panel($('panel').hidden);
$('done').onclick=$('dismiss').onclick=()=>panel(false);
$('reset').onclick=()=>{settings.volume=.55;preset(mode)};
$('panel').addEventListener('keydown',e=>{
 if(e.key!=='Tab')return;
 if(e.shiftKey&&document.activeElement===$('dismiss')){e.preventDefault();$('done').focus()}
 if(!e.shiftKey&&document.activeElement===$('done')){e.preventDefault();$('dismiss').focus()}
});
const root=document.documentElement;
const expanded=()=>document.fullscreenElement||document.webkitFullscreenElement;
const fill=root.requestFullscreen||root.webkitRequestFullscreen,exit=document.exitFullscreen||document.webkitExitFullscreen;
if(!fill||!exit||document.fullscreenEnabled===false)$('full').hidden=true;
$('full').onclick=async()=>{
 try{await (expanded()?exit.call(document):fill.call(root))}
 catch{message('Fullscreen is unavailable here.')}
};
for(const type of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(type,()=>{
 button('full',expanded()?'small':'wide',expanded()?'Exit fullscreen':'Enter fullscreen');wake();
});
let touch=null;
const stoke=$('stoke');
stoke.onpointerdown=e=>{
 touch={id:e.pointerId,x:e.clientX,block:!$('panel').hidden||document.body.classList.contains('night')};
 if(!$('panel').hidden)panel(false);
 stoke.setPointerCapture(e.pointerId);wake();
};
stoke.onpointermove=e=>{
 if(!touch||e.pointerId!==touch.id||!e.buttons||touch.block)return;
 fire.fan(e.clientX/innerWidth,(e.clientX-touch.x)/innerWidth);touch.x=e.clientX;
};
stoke.onclick=e=>{
 if(e.detail&&touch?.block){touch=null;return}
 if(paused){pause(false);if(motion.matches)return}
 fire.stoke(e.detail?e.clientX/innerWidth:.5);if(playing)sound.pop();
 $('hint').hidden=true;touch=null;wake();
};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!$('panel').hidden){panel(false);return}
 if(e.ctrlKey||e.metaKey||e.altKey||!$('panel').hidden||e.repeat)return;
 if(e.key==='ArrowLeft')preset(mode-1);
 if(e.key==='ArrowRight')preset(mode+1);
 if(e.key===' '&&e.target===document.body){e.preventDefault();stoke.click()}
 if(e.key.toLowerCase()==='m')toggleSound();
});
for(const type of ['pointermove','pointerup','focusin','keydown','visibilitychange'])document.addEventListener(type,wake,{passive:true});
window.addEventListener('pagehide',()=>toggleSound(false));
window.addEventListener('pageshow',wake);wake();
})();
