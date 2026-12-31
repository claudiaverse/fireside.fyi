/* Firelight. Three fuel fronts follow gaps in the log pile.
   Temperature travels up a curled noise field. The logs stay still. */
(() => {
'use strict';
const stage=document.getElementById('fire'), flame=document.getElementById('plumes');
const image=document.getElementById('logs'), embers=document.getElementById('sparks');
const ctx=embers.getContext('2d');
const W=1672,H=940, fronts=[
 [[0,800],[277,668],[306,588],[322,539],[347,502],[462,469],[554,449],[606,430],[651,437],[697,407],[742,425],[774,408],[808,423],[886,422],[946,447],[1008,452],[1038,563],[1115,539],[1233,520],[1318,497],[1399,510],[1462,624],[1520,752],[1672,794]],
 [[0,810],[244,619],[340,604],[435,603],[482,581],[529,563],[572,595],[701,558],[817,568],[908,558],[954,561],[985,583],[1036,563],[1098,556],[1220,630],[1335,695],[1672,810]],
 [[0,850],[183,746],[270,720],[384,754],[590,770],[728,765],[849,783],[981,790],[1110,808],[1175,771],[1220,734],[1294,758],[1384,774],[1672,866]],
 [[0,808],[92,706],[147,591],[204,581],[348,594],[460,607],[571,618],[765,644],[918,662],[1082,686],[1181,701],[1212,731],[1290,710],[1500,752],[1672,788]]
];
function sample(row,x) {
 const a=fronts[row];
 for(let i=1;i<a.length;i++)if(a[i][0]>=x){
   const [u,v]=a[i-1], [s,t]=a[i];
   return v+(t-v)*(x-u)/(s-u);
 }
 return a.at(-1)[1];
}
const vertex='attribute vec2 a; varying vec2 v;void main(){gl_Position=vec4(a,0.,1.);v=vec2(.5+.5*a.x,.5-.5*a.y);}';
const fragment='precision highp float;\n'+`
varying vec2 v;
uniform sampler2D noiseTex,lines;
uniform float time,heat,draft,bloom,kick;
uniform vec2 focus,view;
uniform vec3 tint;
#define S(a,b,x) smoothstep(a,b,x)
float n(vec2 p){return texture2D(noiseTex,(p+.5)/256.).r;}
float fb(vec2 p){
 mat2 m=mat2(1.65,1.25,-1.25,1.65);
 float t=.56*n(p);p=m*p+13.23;t+=.267*n(p);
 p=m*p+15.33;t+=.123*n(p);p=m*p+11.45;
 return t+.05*n(p);
}
float sq(float x){return x*x;}
float spur(float x,float a,float w){return exp(-sq((x-a)/w));}
vec3 fire(float d, float base, float strength){
 float f=max(0.,d);
 float coat=1.-S(.0,.09,abs(d-.025));
 vec3 hot=vec3(S(-.065,.22,d),S(-.03,.56,d),S(.15,.91,d));
 hot*=vec3(1.13,1.01,.65);
 hot+=vec3(.18,.043,.005)*exp(-5.*abs(d));
 hot+=vec3(.011,.034,.091)*coat*(1.-S(.0,.08,base));
 return hot*strength;
}
void main(){
 vec2 p=(v-.5)*view+.5;
 float x=p.x,y=p.y,t=time;
 vec4 h=texture2D(lines,vec2(x,.5))*.50+.43;
 float gust=(.56*sin(t*1.7)+.29*sin(t*2.97+1.8)+.5*sin(t*.881))*draft;
 float local=kick*spur(x,focus.x,.102);
 float fuel=heat+.49*local;
 float side=S(.065,.235,x)*(1.-S(.78,.952,x));
 float speed=.37+.36*heat+.11*draft;
 float z=h.r-y;
 float a=max(0.,z);
 float stretch=.43+.82*fuel;
 float u=x-((gust*.20+.074*sin(t*.84+x*9.))*a+focus.y*.13*a*spur(x,focus.x,.17));
 vec2 q=vec2(u*10.,-y*5.5-t*speed*3.7);
 vec2 rot=vec2(fb(q+vec2(t*.39,0.))-.5,fb(q+vec2(8.9,-1.4))-.5);
 float curl=(.45+1.55*min(.4,a))*rot.x;
 float w=u+.121*curl+.058*rot.y;
 float eddy=n(vec2(x*46.+rot.y*3.21,-y*18.-t*speed*11.))-.5;
 w+=eddy*.012;
 float torch=.22*spur(w,.29,.044)+.28*spur(w,.389,.034)
   +.36*spur(w,.466,.053)+.36*spur(w,.581,.048)
   +.25*spur(w,.661,.03)+.21*spur(w,.748,.048);
 float sparks=n(vec2(w*35.,t*1.76))-.5;
 float flow=fb(vec2(w*32.,-y*7.8-t*speed*5.6)+rot*3.9);
 float detail=n(vec2(w*74.,-y*38.-t*speed*20.)+rot*6.);
 float plume=(.79*torch+.098+sparks*.14+(flow-.5)*.48+.25*rot.y+.056*eddy+.015*(detail-.5));
 float envelope=side*S(.02,.32,fuel);
 float d=(plume-z/max(.08,stretch)) * 2.7 - .31;
 float back=S(-.003,.006,z)*envelope*(1.-S(.59,.84,z));
 vec3 light=fire(d,z,back);
 // A lower, quicker row curls between the back split and the front log.
 float mid=h.g-y;
 float mv=x+.78*(w-x)+.02*(n(vec2(x*29.,-y*12.-t*4.))-.5);
 float lower=fb(vec2(mv*57.,-y*15.-t*4.8)+rot*1.8);
 float bed=.28*spur(mv,.297,.036)+.20*spur(mv,.395,.043)+.33*spur(mv,.511,.032)
          +.32*spur(mv,.604,.028)+.21*spur(mv,.695,.04)+.11*spur(mv,.776,.016);
 float mask=S(-.015,.023,mid)*(1.-S(h.a-.015,h.a+.003,y))*S(.002,.23,fuel)*side;
 float m=(bed*.84+.45*(lower-.5)+.28*rot.x-.084-mid/(.37+.68*fuel))*3.45;
 light+=fire(m,mid,mask*.92);
 float front=h.b-y;
 float sparks2=n(vec2(mv*107.,-y*33.-t*6.));
 float tip=.073*spur(mv,.227,.04)+.10*spur(mv,.346,.028)+.075*spur(mv,.542,.046)
        +.085*spur(mv,.656,.014)+.13*spur(mv,.757,.034);
 float f=(tip+.105*(sparks2-.5)+.117*(lower-.5)-.046-front/(.29+.59*fuel))*5.3;
 float frontmask=S(-.012,.018,front)*(1.-S(.06,.14,front))*side*S(.09,.52,fuel)*.86;
 light+=fire(f,front,frontmask*.74);
 float pool=spur(x,.51,.349)*spur(y,.51,.29);
 float heatLight=(.28+.55*fuel)*(.85+.65*(flow-.5)+.6*rot.x);
 light+=vec3(.61,.171,.019)*heatLight*pool*(.42+.58*S(-.06,.02,z));
 light+=vec3(.99,.255,.011)*side*spur(y,.72,.19)*(.02+.24*bloom)*(.52+.5*detail);
 light+=vec3(.012,.009,.008)*(detail-.5);
 gl_FragColor=vec4(max(vec3(0.),light*tint),1.);
}
`;
function gpu(){
 const gl=flame.getContext('webgl',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:true});
 if(!gl)return;
 const program=gl.createProgram();
 function shader(type,src){
   const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   gl.attachShader(program,s);
 }
 shader(gl.VERTEX_SHADER,vertex);shader(gl.FRAGMENT_SHADER,fragment);gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const pos=gl.getAttribLocation(program,'a');
 gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
 const at=k=>gl.getUniformLocation(program,k);
 const loc={};for(const k of ['heat','draft','time','bloom','kick','focus','view','tint'])loc[k]=at(k);
 function texture(name,index,x,y,data){
   gl.activeTexture(gl.TEXTURE0+index);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,x,y,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
   for(const k of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
   for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,index?gl.CLAMP_TO_EDGE:gl.REPEAT);
   gl.uniform1i(at(name),index);
 }
 const r=new Uint8Array(256*256*4),l=new Uint8ClampedArray(2048*4);
 for(let i=0;i<r.length;i+=4)r[i]=Math.random()*256;
 for(let x=0;x<2048;x++)for(let k=0;k<4;k++)l[x*4+k]=Math.round((sample(k,(x+.5)*W/2048)/H-.43)*510);
 texture('noiseTex',0,256,256,r);texture('lines',1,2048,1,l);
 return (s,clock)=>{
   gl.viewport(0,0,flame.width,flame.height);
   gl.uniform1f(loc.time,clock);gl.uniform1f(loc.heat,s.heat);gl.uniform1f(loc.draft,s.wind);
   gl.uniform1f(loc.kick,push);gl.uniform2f(loc.focus,fx,lean);gl.uniform2f(loc.view,sw,sh);
   gl.uniform1f(loc.bloom,pulse);gl.uniform3fv(loc.tint,s.tint);
   gl.drawArrays(gl.TRIANGLES,0,3);
 };
}
// Lower power, canvas-only fallback. Hot cells travel up from the fuel with
// lateral drift and heat loss. No video or network request is involved.
function cpu(){
 const c=document.createElement('canvas'),g=c.getContext('2d');
 flame.replaceWith(c);c.id='plumes';
 const w=320,h=180,temperature=new Float32Array(w*h),mask=new Int16Array(w);
 c.width=w;c.height=h;const frame=g.createImageData(w,h);
 for(let i=0;i<w;i++)mask[i]=Math.round(sample(0,i*W/w)*h/H);
 function paint(s,t){
  const heat=s.heat;
  c.style.width=(100/sw)+'%';c.style.height=(100/sh)+'%';
  for(let x=0;x<w;x++){
   const f=x/w;
   const band=Math.max(0,Math.sin((f-.15)*4.68));
   const value=(.9+Math.sin(f*43+t)*.15+Math.sin(f*89-t*4)*.2+Math.random()*.3);
   temperature[mask[x]*w+x]=value*band*(.19+heat+.5*push*Math.exp(-((f-fx)**2)*60));
  }
  for(let y=0;y<h-2;y++)for(let x=2;x<w-2;x++){
   const i=y*w+x,off=Math.round(Math.sin(t*2+x*.078+y*.091)*s.wind+lean*.65+Math.random()*1.4-.7);
   if(y<mask[x]){
    let j=i+w+off;
    temperature[i]=Math.max(0,(temperature[j-1]+temperature[j+1]+temperature[j+w]+temperature[j])* .25-.008-Math.random()*.014);
   }
   const d=temperature[i]*1.33;
   frame.data[4*i]=d*470*s.tint[0];frame.data[4*i+1]=d*d*235*s.tint[1];frame.data[4*i+2]=d*d*d*74*s.tint[2];frame.data[4*i+3]=255;
  }
  g.putImageData(frame,0,0);
 }
 let last=0;
 return (s,t)=>{const steps=last?Math.min(6,Math.max(1,Math.round((t-last)*45))):104;for(let i=0;i<steps;i++)paint(s,t);last=t};
}
const style={heat:.69,wind:.32,sparks:.5,tint:[1,1,1]};
let sw=1,sh=1,fx=.5,push=0,lean=0,pulse=0,clock=11,was=0,raf=0,paused=false,particles=[],draw,quality=1000000;
try{draw=gpu()}catch(e){console.warn('Using canvas fireplace',e.message)}
if(!draw)draw=cpu();
flame.addEventListener('webglcontextlost',e=>{e.preventDefault();draw=cpu();redraw()},{once:true});
function fit(){
 const b=stage.getBoundingClientRect(),w=b.width,h=b.height;
 sw=Math.min(1,w*H/(h*W));sh=Math.min(1,h*W/(w*H));
 const ratio=Math.min(devicePixelRatio,Math.sqrt(quality/(w*h)));
 flame.width=Math.round(w*ratio);flame.height=Math.round(h*ratio);
 embers.width=Math.round(w*Math.min(devicePixelRatio,1.65));embers.height=Math.round(h*Math.min(devicePixelRatio,1.65));
 ctx.setTransform(embers.width/(W*sw),0,0,embers.height/(H*sh),-embers.width*(1/sw-1)/2,-embers.height*(1/sh-1)/2);
 redraw();
}
function addSpark(hot,x){
 const u=x??(.16+Math.random()*.68);
 const layer=Math.random()<.70?0:(Math.random()<.54?1:2);
 const life=.78+Math.random()*3.6;
 particles.push({x:u*W,y:sample(layer,u*W)-8,r:.68+Math.random()**2*2.2,age:0,life:life,phase:Math.random()*24,vx:(Math.random()-.5)*(hot?180:75),vy:-(.4+Math.random())*(hot?330:206)});
}
function sparks(dt){
 const total=style.sparks*(9+41*style.heat)*dt;
 for(let i=0;i<Math.floor(total+Math.random());i++)addSpark(false);
 ctx.clearRect(0,0,W,H);
 ctx.globalCompositeOperation='lighter';
 for(const p of particles){
   const X=p.x,Y=p.y;
   p.age+=dt;p.x+=dt*(p.vx+Math.sin(p.phase+p.age*4)*28+style.wind*104*Math.sin(clock*1.7)+lean*108);
   p.y+=dt*p.vy;p.vy*=Math.exp(-.26*dt);
   const a=(1-p.age/p.life)*(.75+.25*Math.sin(clock*13+p.phase));
   if(a<=0)continue;
   let glow=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r*7);
   glow.addColorStop(0,'rgba(255,132,12,.69)');glow.addColorStop(1,'rgba(255,40,0,0)');
   ctx.globalAlpha=a;ctx.fillStyle=glow;ctx.fillRect(p.x-p.r*7,p.y-p.r*7,p.r*14,p.r*14);
   ctx.strokeStyle=p.age<p.life*.45?'#ffcf6a':'#ff700f';ctx.lineWidth=p.r;ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(X,Y);ctx.lineTo(p.x+.2,p.y-1);ctx.stroke();
 }
 particles=particles.filter(p=>p.age<p.life&&p.y>0).slice(-200);
}
function redraw(dt=0){
 pulse=.45+.17*Math.sin(clock*3.7)+.15*Math.sin(clock*7.1)+.062*Math.sin(clock*11.1)+.12*Math.sin(clock*.68);
 image.style.filter='brightness('+(.51+.53*style.heat+.32*pulse*(.25+style.heat)+.19*push)+') saturate('+(.79+style.heat*.24)+')';
 draw(style,clock);sparks(dt);
}
let frames=0,elapsed=0;
function step(now){
 if(paused||document.hidden)return;
 raf=requestAnimationFrame(step);
 if(now-was<26)return;
 let dt=was?(now-was)*.001:1/30;was=now;
 if(dt<.65){frames++;elapsed+=dt}
 if(frames===45){
   if(elapsed>2.3&&quality>230000){quality=Math.max(215000,quality*.57);fit()}
   frames=0;elapsed=0;
 }
 dt=Math.min(.083,dt);clock+=dt;
 push*=Math.exp(-dt*1.12);lean*=Math.exp(-dt*2.98);redraw(dt);
}
function run(){cancelAnimationFrame(raf);was=0;if(!paused&&!document.hidden)raf=requestAnimationFrame(step)}
function stoke(x){
 fx=.5+(x-.5)*sw;push=1.18;
 for(let i=0;i<Math.round(style.sparks*68);i++)addSpark(true,Math.min(.86,Math.max(.14,fx+(Math.random()-.5)*.092)));
 redraw();
}
window.fireplace={
  set(next){Object.assign(style,next);redraw()},
  pause(p){paused=p;run()},
  stoke,
  fan(x,dx){fx=.5+(x-.5)*sw;lean=Math.min(1,Math.max(-1,lean+dx*14))},
};
document.addEventListener('visibilitychange',run);window.addEventListener('resize',fit);
fit();for(let i=0;i<42;i++)sparks(.04);run();
})();
