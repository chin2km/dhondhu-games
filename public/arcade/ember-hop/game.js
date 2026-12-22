(() => { const scene = document.querySelector('.scene');
(function(){
var host=(typeof scene!=='undefined'&&scene)?scene:document;
var root=host.querySelector('.eh');if(!root)return;
if(root.__eh)return;root.__eh=1;
try{[].forEach.call(document.querySelectorAll('body > .eh'),function(n){if(n!==root)n.remove()})}catch(e){}
var cv=root.querySelector('.eh-cv'),probe=root.querySelector('.eh-probe');
var hiEl=root.querySelector('.eh-hi'),nowEl=root.querySelector('.eh-now'),msg=root.querySelector('.eh-msg'),fpsEl=root.querySelector('.eh-fps');
var big=msg.querySelector('.eh-big'),small=msg.querySelector('.eh-small');
var KEY='emberhop.hi',hi=0;
function pad(n){return String(Math.max(0,Math.floor(n))).padStart(5,'0')}
function rd(){var v=0;try{v=parseInt(localStorage.getItem(KEY),10)||0}catch(e){}hi=v;hiEl.textContent=pad(hi)}
rd();addEventListener('storage',function(e){if(e.key===KEY||e.key===null)rd()});
// fps readout, F to show or hide, saved under emberhop.fps
var FK='emberhop.fps',showFps=true;
function rdFps(){var v=null;try{v=localStorage.getItem(FK)}catch(e){}showFps=v!=='0';fpsEl.hidden=!showFps}
rdFps();addEventListener('storage',function(e){if(e.key===FK||e.key===null)rdFps()});
function setFps(v){showFps=v;try{localStorage.setItem(FK,v?'1':'0')}catch(e){}fpsEl.hidden=!v}
// sound: tiny synth, no files. Mute saved under emberhop.muted
var MK='emberhop.muted',muted=false,ac=null,muteBtn=root.querySelector('.eh-mute');
function showMute(){muteBtn.setAttribute('aria-pressed',muted?'true':'false');var l=muted?'Unmute sound':'Mute sound';muteBtn.setAttribute('aria-label',l);muteBtn.title=l+' (M)'}
function rdMute(){var v=null;try{v=localStorage.getItem(MK)}catch(e){}muted=v==='1';showMute()}
rdMute();addEventListener('storage',function(e){if(e.key===MK||e.key===null)rdMute()});
function setMute(m){muted=!!m;try{localStorage.setItem(MK,muted?'1':'0')}catch(e){}showMute();if(!muted){wake();blip(660,880,.07,.05)}}
function wake(){if(muted)return null;try{if(!ac){var A=window.AudioContext||window.webkitAudioContext;if(!A)return null;ac=new A({latencyHint:'interactive'})}if(ac.state==='suspended')ac.resume()}catch(e){ac=null}return ac}
function blip(f1,f2,dur,vol){var a=wake();if(!a)return;try{var n=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type='square';o.frequency.setValueAtTime(f1,n);o.frequency.exponentialRampToValueAtTime(f2,n+dur);g.gain.setValueAtTime(.0001,n);g.gain.exponentialRampToValueAtTime(vol,n+.01);g.gain.exponentialRampToValueAtTime(.0001,n+dur+.04);o.connect(g);g.connect(a.destination);o.start(n);o.stop(n+dur+.06)}catch(e){}}
function sJump(){blip(340,820,.13,.07)}
var noise=null;
function sCrash(){var a=wake();if(!a)return;try{var n=a.currentTime;if(!noise||noise.sampleRate!==a.sampleRate){var len=Math.floor(a.sampleRate*.45);noise=a.createBuffer(1,len,a.sampleRate);var ch=noise.getChannelData(0);for(var i=0;i<len;i++)ch[i]=(Math.random()*2-1)*Math.pow(1-i/len,2)}
 var s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=noise;f.type='lowpass';f.frequency.setValueAtTime(1800,n);f.frequency.exponentialRampToValueAtTime(160,n+.4);g.gain.setValueAtTime(.32,n);g.gain.exponentialRampToValueAtTime(.0001,n+.45);s.connect(f);f.connect(g);g.connect(a.destination);s.start(n);
 var o=a.createOscillator(),og=a.createGain();o.type='triangle';o.frequency.setValueAtTime(220,n);o.frequency.exponentialRampToValueAtTime(45,n+.38);og.gain.setValueAtTime(.0001,n);og.gain.exponentialRampToValueAtTime(.28,n+.015);og.gain.exponentialRampToValueAtTime(.0001,n+.42);o.connect(og);og.connect(a.destination);o.start(n);o.stop(n+.45)}catch(e){}}
function stopEv(e){e.stopPropagation()}
muteBtn.addEventListener('pointerdown',stopEv);muteBtn.addEventListener('mousedown',stopEv);muteBtn.addEventListener('touchstart',stopEv,{passive:true});
muteBtn.addEventListener('click',function(e){e.stopPropagation();setMute(!muted);try{root.focus({preventScroll:true})}catch(_){}});
// colours: page tokens resolved to linear floats through a 1px canvas, so the GPU gets plain numbers in light and dark
var C={},FB={bg:'#faf9f5',surface:'#f0eee6',ink:'#1f1e1d',muted:'#8a8780',line:'#d8d5cc',accent:'#d97757',good:'#5a9a5f',warn:'#e0a43a',bad:'#c8553d'},raw={};
var pc=document.createElement('canvas');pc.width=pc.height=1;var px=pc.getContext('2d',{willReadFrequently:true});
function toRGB(s,fb){try{px.fillStyle=fb;px.fillStyle=s;px.clearRect(0,0,1,1);px.fillRect(0,0,1,1);var d=px.getImageData(0,0,1,1).data;return[d[0]/255,d[1]/255,d[2]/255]}catch(e){return[.5,.5,.5]}}
function cols(){Object.keys(FB).forEach(function(k){var v='';try{probe.style.color='var(--'+k+', '+FB[k]+')';v=getComputedStyle(probe).color}catch(e){}if(!v||v==='rgba(0, 0, 0, 0)')v=FB[k];if(raw[k]!==v){raw[k]=v;C[k]=toRGB(v,FB[k])}});
 C.shade=mix(C.accent,C.ink,.38);C.glow=mix(C.warn,C.bg,.15)}
function mix(a,b,t){return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}
cols();try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',cols)}catch(e){}
try{new MutationObserver(cols).observe(document.documentElement,{attributes:true,attributeFilter:['class','style','data-theme']})}catch(e){}
var RM=false;try{RM=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
// ---- game core: WebAssembly (sim.wat), fixed 60 steps a second, drawn at full display rate with interpolation
var WASM='AGFzbQEAAAABJQhgAX8BfWACf30AYAABfWABfwBgAABgAn9/AX9gAAF/YAF/AX8DDg0AAQIDBAUFBgMDBAQHBQMBAAEGCAF/AUG54AALBzIHA21lbQIABHNlZWQAAwVyZXNldAAEBGp1bXAABwRkdWNrAAgEaG9sZAAJBHN0ZXAADArIDg0KACAAQQJ0KgIACwwAIABBAnQgATgCAAssACMAIwBBDXRzJAAjACMAQRF2cyQAIwAjAEEFdHMkACMAQQh2s0MAAIBLlQsLACAAQQcgABskAAtcAEEAQwAAAAAQAUEBQ2ZmxkAQAUECQwAAIEIQAUEDQwAAAAAQAUEEQwAAAAAQAUEFQwAAAAAQAUEGQwAAAAAQAUEHQwAAAAAQAUEKQwAAAAAQAUELQwAAAAAQAQsRAEGAAiAAQQN0IAFqQQJ0agsRAEGACCAAQQN0IAFqQQJ0agsxAEEDEABDAAAAAGBBBhAAQwAAAABbcQR/QQRDAAB4wRABQQdDAACAPxABQQEFQQALCycAQQYgALMQASAAQQMQAEMAAAAAXXEEQEEEQQQQAEMAAMBAkhABCwsJAEEHIACzEAEL8gICAX8FfUEKEACpIQAgAEEYTwRADwtBABAAIQQQAiEBIARDAACvQ14gAUMpXI8+XXEEQCAAQQAQBUMAAIA/OAIAIABBAxAFQwAAMEI4AgAgAEEEEAVDAADQQTgCABACQwAAQECUjiECIABBBRAFQwAAAABDAAAYQkMAAIxCIAJDAACAP1sbIAJDAAAAAFsbOAIAIABBBxAFQwAAAAA4AgAFQwAAgD8QAkMAAEBAQwAAAEAgBEMAAEhDXhuUjpIhAyAAQQAQBUMAAAAAOAIAIABBAxAFIANDAACwQZQ4AgAgAEEEEAVDAABoQkMAACBCEAJDzczMPl0bOAIAIABBBRAFQwAAAAA4AgAgAEEHEAUgAzgCAAtBCRAAQwAAIEKSIQUgAEEBEAUgBTgCACAAQQIQBSAFOAIAIABBBhAFQwAAAAA4AgBBCiAAQQFqsxABQQJDAAAAQkMAAIxCEAJDAABwQpSSQQEQAEPNzAxAlJOXEAELywECAn8BfUELEACpIQFBACEAAkADQCAAIAFPDQEgAEEFEAYgAEEAEAYqAgA4AgAgAEEGEAYgAEEBEAYqAgA4AgAgAEEAEAYgAEEAEAYqAgAgAEECEAYqAgCSOAIAIABBARAGIABBARAGKgIAIABBAxAGKgIAkjgCACAAQQQQBioCAEMK1yM9kyECIABBBBAGIAI4AgAgAkMAAAAAXwRAIAFBAWshASAAQQAQBiABQQAQBkEg/AoAAAUgAEEBaiEACwwACwtBCyABsxABC84HBAN9An8JfQJ/QQVBAxAAEAFBDkEIEAAQAUENQQwQABABQQAhBEEKEACpIQUCQANAIAQgBU8NASAEQQIQBSAEQQEQBSoCADgCACAEQQFqIQQMAAsLEAtBAxAAIQFBBBAAIQIgAEUEQEEIQQgQAEMK16M9khABQQxBDBAAQwAAAD+SEAEgAUMAAAAAXQRAIAJDZmaGP5IhAkMAAAAAIAEgApKWIQEgAUMAAAAAYARAQwAAAAAhAgtBAyABEAFBBCACEAELQQAPC0MAAIBBQ2ZmxkBBABAAQwAAgkOVkpYhA0EBIAMQAUEAQQAQACADQ4/CdT2UkhABQQxBDBAAIAOSEAEgAkNSuB4/Q2Zmhj9BBxAAQwAAAABcIAJDAAAAAF1xG5IhAiABIAKSIQEgAUMAAAAAXgRAQwAAAAAhAUMAAAAAIQILQQMgARABQQQgAhABQQhBCBAAQzMzsz5DzcwMPyABQwAAAABgG5IQAUECQQIQAEMAAIA/kxABQQIQAEMAAAAAXwRAEAoLQQoQAKkhBUEAIQQCQANAIAQgBU8NASAEQQEQBSoCACADQylcjz9DAACAPyAEQQAQBSoCAEMAAIA/WxuUkyEGIARBARAFIAY4AgAgBEEGEAUgBEEGEAUqAgBDAACAPpI4AgAgBiAEQQMQBSoCAJJDAABwwl0EQCAFQQFrIQUgBEEAEAUgBUEAEAVBIPwKAAAFIARBAWohBAsMAAsLQQogBbMQAUEGEABDAAAAAFwhD0EJEABDj8L1PZQhB0MAAEhCQwAAGEIgDxshCEMAALBBQwAAGEIgDxshCSABIAmTIQpBACEEAkADQCAEIAVPDQEgBEEBEAUqAgAhCyAEQQMQBSoCACEMIARBBBAFKgIAIQ0gBEEAEAUqAgBDAACAP1sEfSAEQQUQBSoCAEMAAPBBkowgDUMAAAA/lJMFIA2MCyEOIAdDAADAQJIgCyAMkkMAAIBAk10gByAIkkMAAMBAkyALQwAAgECSXnEgCkMAAKBAkiAOIA2SQwAAQECTXSAKIAmSQwAAAECTIA5DAABAQJJecXEEQEEBDwsgBEEBaiEEDAALC0ELEACpIRAQAkMAAIA+XSAQQeAASXEEQCAQQQAQBiAHQwAAgECSOAIAIBBBARAGIAogCUPNzAw/lJI4AgAgEEECEAZDAACAvxACQwAAAECUkzgCACAQQQMQBhACjDgCACAQQQQQBkMAAIA/OAIAIBBBBRAGIBBBABAGKgIAOAIAIBBBBhAGIBBBARAGKgIAOAIAQQsgEEEBarMQAQtBAAs=';
var sim=null,M=null;
try{var bin=Uint8Array.from(atob(WASM),function(c){return c.charCodeAt(0)});var inst=new WebAssembly.Instance(new WebAssembly.Module(bin),{});sim=inst.exports;M=new Float32Array(sim.mem.buffer);sim.seed((Date.now()^(Math.random()*1e9))|0);sim.reset()}catch(e){big.textContent='Ember Hop';small.textContent='This browser cannot run the game core (WebAssembly is off).';return}
var W=0,H=0,U=1,G=0,dpr=1;
function size(){var r=root.getBoundingClientRect();var w=Math.round(r.width)||innerWidth,h=Math.round(r.height)||innerHeight;if(!w||!h)return;
 dpr=Math.min(window.devicePixelRatio||1,2);W=w;H=h;var bw=Math.round(W*dpr),bh=Math.round(H*dpr);if(cv.width!==bw||cv.height!==bh){cv.width=bw;cv.height=bh}
 U=Math.max(.55,Math.min(W/900,H/520,1.6));G=Math.round(H*.72);M[9]=W/U}
size();addEventListener('resize',size);try{new ResizeObserver(size).observe(root)}catch(e){}
var st='ready',t=0,flash=0;
function onGround(){return M[3]>=0}
function jump(){if(st!=='play'){start();return}if(sim.jump())sJump()}
function start(){wake();if(st==='over'&&t<25)return;if(st==='paused'){st='play';root.classList.add('playing');return}sim.reset();t=0;flash=0;st='play';root.classList.add('playing')}
function over(){st='over';t=0;flash=1;sCrash();sim.hold(0);root.classList.remove('playing');var s=Math.floor(M[0]),nb=s>hi;
 if(nb){hi=s;try{localStorage.setItem(KEY,String(hi))}catch(e){}hiEl.textContent=pad(hi)}
 big.textContent='Singed!';small.textContent='Score '+pad(s)+(nb?' · new high score':'')+' · tap or Space to fly again'}
function typing(e){var tg=e.target&&e.target.tagName;return tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT'||(e.target&&e.target.isContentEditable)}
function isJump(e){return e.code==='Space'||e.key===' '||e.code==='ArrowUp'||e.key==='ArrowUp'||e.code==='KeyW'}
function isDuck(e){return e.code==='ArrowDown'||e.key==='ArrowDown'||e.code==='KeyS'}
function plain(e){return !e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey}
function kd(e){if(!root.isConnected||typing(e))return;
 if((e.code==='KeyM'||e.key==='m'||e.key==='M')&&plain(e)){e.preventDefault();setMute(!muted);return}
 if((e.code==='KeyF'||e.key==='f'||e.key==='F')&&plain(e)){e.preventDefault();setFps(!showFps);return}
 if(isJump(e)){e.preventDefault();if(!e.repeat)jump()}
 else if(isDuck(e)){e.preventDefault();if(st==='play')sim.duck(1)}}
function ku(e){if(isJump(e))sim.hold(0);if(isDuck(e))sim.duck(0)}
addEventListener('keydown',kd,{passive:false,capture:true});addEventListener('keyup',ku,{capture:true});
var ty=null;
function up(){ty=null;sim.hold(0);sim.duck(0)}
function pd(e){if(e.button>0)return;e.preventDefault();try{root.focus({preventScroll:true})}catch(_){}ty=e.clientY;jump()}
if(window.PointerEvent){root.addEventListener('pointerdown',pd);root.addEventListener('pointermove',function(e){if(ty!==null&&st==='play')sim.duck(e.clientY-ty>40?1:0)});addEventListener('pointerup',up);addEventListener('pointercancel',up)}
else{root.addEventListener('touchstart',function(e){pd({button:0,clientY:e.touches[0].clientY,preventDefault:function(){e.preventDefault()}})},{passive:false});root.addEventListener('mousedown',pd);addEventListener('touchend',up);addEventListener('mouseup',up)}
root.addEventListener('contextmenu',function(e){e.preventDefault()});
try{root.focus({preventScroll:true})}catch(e){}
// ---- shapes: one instanced draw call a frame. 16 floats each: a(4) b(4: x,y,kind,radius) colour(4) spare(4)
var CAP=6000,F=new Float32Array(CAP*16),N=0;
function put(a0,a1,a2,a3,b0,b1,k,r,c,al){if(N>=CAP||al<=0)return;var o=N*16;F[o]=a0;F[o+1]=a1;F[o+2]=a2;F[o+3]=a3;F[o+4]=b0;F[o+5]=b1;F[o+6]=k;F[o+7]=r;F[o+8]=c[0];F[o+9]=c[1];F[o+10]=c[2];F[o+11]=al;N++}
function R(x,y,hw,hh,rot,rad,c,a){put(x,y,hw,hh,rot||0,0,0,Math.min(rad,hw,hh),c,a==null?1:a)}
function E(x,y,rx,ry,rot,c,a){put(x,y,rx,ry,rot||0,0,1,0,c,a==null?1:a)}
function T(x1,y1,x2,y2,x3,y3,c,a){put(x1,y1,x2,y2,x3,y3,2,0,c,a==null?1:a)}
function L(x1,y1,x2,y2,r,c,a){put(x1,y1,x2,y2,0,0,3,r,c,a==null?1:a)}
var WGSL=[
'struct Uf{res:vec2f,pad:vec2f};struct I{a:vec4f,b:vec4f,c:vec4f,d:vec4f};',
'@group(0) @binding(0) var<uniform> u:Uf;@group(0) @binding(1) var<storage,read> inst:array<I>;',
'struct O{@builtin(position) pos:vec4f,@location(0) p:vec2f,@location(1) @interpolate(flat) id:u32};',
'@vertex fn vs(@builtin(vertex_index) vi:u32,@builtin(instance_index) ii:u32)->O{',
' var cs=array<vec2f,6>(vec2f(-1.,-1.),vec2f(1.,-1.),vec2f(-1.,1.),vec2f(-1.,1.),vec2f(1.,-1.),vec2f(1.,1.));',
' let c=cs[vi];let it=inst[ii];let k=it.b.z;var w:vec2f;var p:vec2f;',
' if(k<1.5){let q=c*(it.a.zw+vec2f(2.));let cr=cos(it.b.x);let sr=sin(it.b.x);w=it.a.xy+vec2f(q.x*cr-q.y*sr,q.x*sr+q.y*cr);p=q;}',
' else{var mn=min(it.a.xy,it.a.zw);var mx=max(it.a.xy,it.a.zw);if(k<2.5){mn=min(mn,it.b.xy);mx=max(mx,it.b.xy);}',
'  let e=select(0.,it.b.w,k>2.5)+2.;w=mix(mn-vec2f(e),mx+vec2f(e),c*.5+vec2f(.5));p=w;}',
' var o:O;o.pos=vec4f(w.x/u.res.x*2.-1.,1.-w.y/u.res.y*2.,0.,1.);o.p=p;o.id=ii;return o;}',
'fn tri(p:vec2f,p0:vec2f,p1:vec2f,p2:vec2f)->f32{let e0=p1-p0;let e1=p2-p1;let e2=p0-p2;let v0=p-p0;let v1=p-p1;let v2=p-p2;',
' let q0=v0-e0*clamp(dot(v0,e0)/max(dot(e0,e0),1e-6),0.,1.);let q1=v1-e1*clamp(dot(v1,e1)/max(dot(e1,e1),1e-6),0.,1.);let q2=v2-e2*clamp(dot(v2,e2)/max(dot(e2,e2),1e-6),0.,1.);',
' var s=sign(e0.x*e2.y-e0.y*e2.x);s=select(s,1.,s==0.);',
' let d=min(min(vec2f(dot(q0,q0),s*(v0.x*e0.y-v0.y*e0.x)),vec2f(dot(q1,q1),s*(v1.x*e1.y-v1.y*e1.x))),vec2f(dot(q2,q2),s*(v2.x*e2.y-v2.y*e2.x)));',
' return -sqrt(d.x)*sign(d.y);}',
'@fragment fn fs(i:O)->@location(0) vec4f{let aa=max(length(fwidth(i.p))*.7,1e-4);let it=inst[i.id];let k=it.b.z;let p=i.p;var d:f32;',
' if(k<.5){let q=abs(p)-it.a.zw+vec2f(it.b.w);d=length(max(q,vec2f(0.)))+min(max(q.x,q.y),0.)-it.b.w;}',
' else if(k<1.5){let r=max(it.a.zw,vec2f(.01));let k0=length(p/r);let k1=length(p/(r*r));d=k0*(k0-1.)/max(k1,1e-4);}',
' else if(k<2.5){d=tri(p,it.a.xy,it.a.zw,it.b.xy);}',
' else{let pa=p-it.a.xy;let ba=it.a.zw-it.a.xy;let h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-4),0.,1.);d=length(pa-ba*h)-it.b.w;}',
' let al=clamp(.5-d/aa,0.,1.)*it.c.a;return vec4f(it.c.rgb*al,al);}'].join('\n');
var VS=['#version 300 es','precision highp float;','layout(location=0) in vec4 ia;layout(location=1) in vec4 ib;layout(location=2) in vec4 ic;uniform vec2 res;',
'out vec2 vp;flat out vec4 fa;flat out vec4 fb;flat out vec4 fc;',
'const vec2 cs[6]=vec2[6](vec2(-1.,-1.),vec2(1.,-1.),vec2(-1.,1.),vec2(-1.,1.),vec2(1.,-1.),vec2(1.,1.));',
'void main(){vec2 c=cs[gl_VertexID];float k=ib.z;vec2 w;vec2 p;',
' if(k<1.5){vec2 q=c*(ia.zw+2.);float cr=cos(ib.x),sr=sin(ib.x);w=ia.xy+vec2(q.x*cr-q.y*sr,q.x*sr+q.y*cr);p=q;}',
' else{vec2 mn=min(ia.xy,ia.zw),mx=max(ia.xy,ia.zw);if(k<2.5){mn=min(mn,ib.xy);mx=max(mx,ib.xy);}float e=(k>2.5?ib.w:0.)+2.;w=mix(mn-e,mx+e,c*.5+.5);p=w;}',
' gl_Position=vec4(w.x/res.x*2.-1.,1.-w.y/res.y*2.,0.,1.);vp=p;fa=ia;fb=ib;fc=ic;}'].join('\n');
var FS=['#version 300 es','precision highp float;','in vec2 vp;flat in vec4 fa;flat in vec4 fb;flat in vec4 fc;out vec4 o;',
'float tri(vec2 p,vec2 p0,vec2 p1,vec2 p2){vec2 e0=p1-p0,e1=p2-p1,e2=p0-p2,v0=p-p0,v1=p-p1,v2=p-p2;',
' vec2 q0=v0-e0*clamp(dot(v0,e0)/max(dot(e0,e0),1e-6),0.,1.),q1=v1-e1*clamp(dot(v1,e1)/max(dot(e1,e1),1e-6),0.,1.),q2=v2-e2*clamp(dot(v2,e2)/max(dot(e2,e2),1e-6),0.,1.);',
' float s=sign(e0.x*e2.y-e0.y*e2.x);if(s==0.)s=1.;',
' vec2 d=min(min(vec2(dot(q0,q0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(q1,q1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(q2,q2),s*(v2.x*e2.y-v2.y*e2.x)));',
' return -sqrt(d.x)*sign(d.y);}',
'void main(){float aa=max(length(fwidth(vp))*.7,1e-4);float k=fb.z;vec2 p=vp;float d;',
' if(k<.5){vec2 q=abs(p)-fa.zw+fb.w;d=length(max(q,0.))+min(max(q.x,q.y),0.)-fb.w;}',
' else if(k<1.5){vec2 r=max(fa.zw,.01);float k0=length(p/r),k1=length(p/(r*r));d=k0*(k0-1.)/max(k1,1e-4);}',
' else if(k<2.5){d=tri(p,fa.xy,fa.zw,fb.xy);}',
' else{vec2 pa=p-fa.xy,ba=fa.zw-fa.xy;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-4),0.,1.);d=length(pa-ba*h)-fb.w;}',
' float al=clamp(.5-d/aa,0.,1.)*fc.a;o=vec4(fc.rgb*al,al);}'].join('\n');
var R0=null,rname='',gpuTry=0;
function freshCanvas(){var n=cv.cloneNode(false);cv.parentNode.replaceChild(n,cv);cv=n;cv.width=Math.round(W*dpr)||1;cv.height=Math.round(H*dpr)||1}
function initGPU(){if(!navigator.gpu)return Promise.reject(new Error('no webgpu'));
 return Promise.race([navigator.gpu.requestAdapter({powerPreference:'high-performance'}),new Promise(function(_,j){setTimeout(function(){j(new Error('slow'))},2500)})]).then(function(ad){if(!ad)throw new Error('no adapter');return ad.requestDevice()}).then(function(dev){
  var ctx=cv.getContext('webgpu');if(!ctx)throw new Error('no ctx');var fmt=navigator.gpu.getPreferredCanvasFormat();ctx.configure({device:dev,format:fmt,alphaMode:'opaque'});
  var mod=dev.createShaderModule({code:WGSL});var bl={color:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'},alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'}};
  var pipe=dev.createRenderPipeline({layout:'auto',vertex:{module:mod,entryPoint:'vs'},fragment:{module:mod,entryPoint:'fs',targets:[{format:fmt,blend:bl}]},primitive:{topology:'triangle-list'}});
  var ub=dev.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),sb=dev.createBuffer({size:CAP*64,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});
  var bg=dev.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:ub}},{binding:1,resource:{buffer:sb}}]});var uv=new Float32Array(4);
  dev.lost.then(function(i){if(R0&&R0.dev===dev){R0=null;if(i.reason!=='destroyed')useGL()}});
  return {dev:dev,name:'WebGPU',draw:function(bgc){uv[0]=W;uv[1]=H;dev.queue.writeBuffer(ub,0,uv);if(N)dev.queue.writeBuffer(sb,0,F.buffer,0,N*64);
   var enc=dev.createCommandEncoder();var p=enc.beginRenderPass({colorAttachments:[{view:ctx.getCurrentTexture().createView(),clearValue:{r:bgc[0],g:bgc[1],b:bgc[2],a:1},loadOp:'clear',storeOp:'store'}]});
   p.setPipeline(pipe);p.setBindGroup(0,bg);if(N)p.draw(6,N);p.end();dev.queue.submit([enc.finish()])}}})}
function initGL(){var gl=cv.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'high-performance',desynchronized:true,preserveDrawingBuffer:true});if(!gl)throw new Error('no webgl2');
 function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o}
 var pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pr));
 var va=gl.createVertexArray();gl.bindVertexArray(va);var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,CAP*64,gl.DYNAMIC_DRAW);
 for(var i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,64,i*16);gl.vertexAttribDivisor(i,1)}
 var ur=gl.getUniformLocation(pr,'res');gl.useProgram(pr);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 cv.addEventListener('webglcontextlost',function(e){e.preventDefault();R0=null});cv.addEventListener('webglcontextrestored',function(){try{R0=initGL()}catch(_){}});
 return {name:'WebGL2',draw:function(bgc){gl.viewport(0,0,cv.width,cv.height);gl.clearColor(bgc[0],bgc[1],bgc[2],1);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform2f(ur,W,H);if(N){gl.bufferSubData(gl.ARRAY_BUFFER,0,F,0,N*16);gl.drawArraysInstanced(gl.TRIANGLES,0,6,N)}}}}
function useGL(){try{freshCanvas();R0=initGL();rname=R0.name}catch(e){R0=null;rname='none';small.textContent='This browser cannot draw the game (no WebGPU or WebGL2).'}}
initGPU().then(function(r){R0=r;rname=r.name}).catch(function(){useGL()});
// ---- scenery
var chips=[],sparks=[];for(var i=0;i<70;i++)chips.push({x:Math.random(),y:Math.random(),r:1+Math.random()*3.2,c:i%4,a:Math.random()*6.28});
for(i=0;i<26;i++)sparks.push({x:Math.random(),y:Math.random(),v:.02+Math.random()*.05,r:.8+Math.random()*1.8,p:Math.random()*6.28});
function lerp(a,b,k){return a+(b-a)*k}
function drawDragon(k){var u=U,x=W*.12,dy=lerp(M[5],M[3],k),y=G+dy*u,ground=dy>=0,duck=M[6]!==0&&ground,w=Math.sin(lerp(M[14],M[8],k)),dead=st==='over';
 function X(v){return x+v*u}function Y(v){return y+v*u}
 var run=ground&&st==='play'?Math.sin(lerp(M[14],M[8],k)*2):0,body=C.accent,sh=C.shade,ink=C.ink;
 if(!duck){
  // tail: tapering links ending in a leaf-shaped ember tip
  var tx=[4,-8,-19,-28],tyy=[-16,-12+w*2,-15+w*3,-23+w*2];
  L(X(tx[0]),Y(tyy[0]),X(tx[1]),Y(tyy[1]),6*u,body);L(X(tx[1]),Y(tyy[1]),X(tx[2]),Y(tyy[2]),4.6*u,body);L(X(tx[2]),Y(tyy[2]),X(tx[3]),Y(tyy[3]),3.4*u,body);
  T(X(tx[3]),Y(tyy[3]),X(tx[3]-12),Y(tyy[3]-9),X(tx[3]-3),Y(tyy[3]+7),C.warn);
  L(X(10),Y(-8),X(10+run*3),Y(-1),3.4*u,sh);L(X(27),Y(-8),X(27-run*3),Y(-1),3.4*u,sh);
  E(X(19),Y(-20),18*u,15*u,-.15,body);E(X(24),Y(-15),10*u,8*u,-.25,C.warn,.9);
  T(X(5),Y(-27),X(8),Y(-37),X(12),Y(-30),sh);T(X(12),Y(-31),X(16),Y(-41),X(20),Y(-33),sh);
  L(X(28),Y(-26),X(36),Y(-38),7.5*u,body);E(X(40),Y(-41),11*u,9*u,-.2,body);E(X(50),Y(-37),7.5*u,5.5*u,.12,body);
  T(X(33),Y(-47),X(22),Y(-57),X(38),Y(-49),ink);T(X(38),Y(-49),X(32),Y(-62),X(43),Y(-49),ink,.85);
  E(X(55),Y(-38),1.2*u,1.2*u,0,ink,.7);
  var ex=43,ey=-42;
  // wing: two membrane panels and a bone, flapping
  var sx=16,sy=-29,tpx=sx-18,tpy=sy-(18+w*16),mx=sx+16,my=sy-(10+w*12);
  T(X(sx),Y(sy),X(tpx),Y(tpy),X(mx),Y(my),sh,.92);T(X(sx),Y(sy),X(tpx),Y(tpy),X(sx-12),Y(sy+3+w*2),sh,.8);
  L(X(sx),Y(sy),X(mx),Y(my),1.6*u,ink,.7);L(X(mx),Y(my),X(tpx),Y(tpy),1.4*u,ink,.7);
 }else{
  L(X(4),Y(-9),X(-12),Y(-7+w),4.8*u,body);L(X(-12),Y(-7+w),X(-24),Y(-9+w*2),3.4*u,body);T(X(-24),Y(-9+w*2),X(-36),Y(-14),X(-28),Y(-2),C.warn);
  E(X(26),Y(-11),26*u,10*u,0,body);E(X(30),Y(-6),15*u,4*u,0,C.warn,.9);
  T(X(10),Y(-18),X(22),Y(-25),X(34),Y(-19),sh,.92);
  E(X(52),Y(-13),10*u,8*u,0,body);E(X(61),Y(-11),6.5*u,4.5*u,.1,body);
  T(X(46),Y(-18),X(33),Y(-25),X(48),Y(-20),ink);T(X(50),Y(-19),X(40),Y(-28),X(53),Y(-19),ink,.85);
  var ex=55,ey=-15;
 }
 E(X(ex),Y(ey),3.8*u,3.8*u,0,C.bg);
 if(dead){L(X(ex-2.6),Y(ey-2.6),X(ex+2.6),Y(ey+2.6),.8*u,ink);L(X(ex+2.6),Y(ey-2.6),X(ex-2.6),Y(ey+2.6),.8*u,ink)}
 else{E(X(ex+1),Y(ey),1.5*u,2.7*u,0,ink);E(X(ex+1.6),Y(ey-1.2),.6*u,.6*u,0,C.bg)}}
function drawStone(o,k){var u=U,x=lerp(M[o+2],M[o+1],k)*u,h=M[o+4]*u,cw=22*u,n=M[o+7];for(var i=0;i<n;i++){var hh=h*(i%2?.8:1),sx=x+i*cw;
 R(sx+cw/2,G-hh/2,cw/2-1,hh/2,0,6*u,C.muted);R(sx+cw/2,G-hh+3*u,cw/2-3*u,2*u,0,2*u,C.bg,.18);
 for(var q=0;q<4;q++)E(sx+((q*7+i*5)%16+3)*u,G-hh+((q*13+i*9)%Math.max(8,hh/u-6)+4)*u,1.6*u,1.6*u,0,C.bg,.55);
 E(sx+cw/2,G-hh+7*u,2*u,2*u,0,C.accent)}}
function drawMoth(o,k){var u=U,x=lerp(M[o+2],M[o+1],k)*u,y=G-(M[o+5]+30)*u,f=Math.sin(M[o+6]+k*.25);
 E(x+22*u,y,14*u,6*u,0,C.ink);T(x+18*u,y,x+8*u,y-(14*f+2)*u,x+30*u,y-(10*f+1)*u,C.bad);T(x+20*u,y,x+12*u,y+(6*f+2)*u,x+28*u,y+(4*f+1)*u,C.bad,.6);
 E(x+10*u,y-1*u,2*u,2*u,0,C.bg)}
function build(k,now){N=0;var u=U,off=lerp(M[13],M[12],k)*u,o2=((off%W)+W)%W,tm=RM?0:now/1000;
 for(var i=0;i<sparks.length;i++){var s=sparks[i],sy=(1-((s.y+tm*s.v)%1))*G,sx=((s.x*W-off*.08)%W+W)%W+Math.sin(tm+s.p)*6;E(sx,sy,s.r*u,s.r*u,0,C.glow,.22*Math.min(1,sy/(G*.3)))}
 var span=W*.6,ho=((off*.25)%span+span)%span;for(var h=-1;h<4;h++){var hx=h*span-ho;E(hx+W*.15,G,W*.15,35*u,0,C.line,.6)}
 R(W/2,G+(H-G)/2,W/2+2,(H-G)/2+1,0,0,C.surface);R(W/2,G+1,W/2+2,1,0,0,C.ink);
 var pal=[C.accent,C.muted,C.warn,C.good];
 for(i=0;i<chips.length;i++){var c=chips[i],x=((c.x*W-o2)%W+W)%W,y=G+8+c.y*Math.max(0,H-G-14),r=c.r*u,ca=Math.cos(c.a),sa=Math.sin(c.a);
  var p0x=x-1.4*r*ca,p0y=y-1.4*r*sa,p1x=x+r*sa,p1y=y-r*ca,p2x=x+1.2*r*ca-.4*r*sa,p2y=y+1.2*r*sa+.4*r*ca,p3x=x-r*sa,p3y=y+r*ca;
  T(p0x,p0y,p1x,p1y,p2x,p2y,pal[c.c],.7);T(p0x,p0y,p2x,p2y,p3x,p3y,pal[c.c],.7)}
 var nf=M[11];for(i=0;i<nf;i++){var b=256+i*8,l=M[b+4];E(lerp(M[b+5],M[b],k)*u,G+lerp(M[b+6],M[b+1],k)*u,2.2*u*l,2.2*u*l,0,C.accent,l*.7)}
 var no=M[10];for(i=0;i<no;i++){var ob=64+i*8;if(M[ob]===1)drawMoth(ob,k);else drawStone(ob,k)}
 drawDragon(k);
 if(flash>0)R(W/2,H/2,W/2+2,H/2+2,0,0,C.bad,flash*.18)}
// ---- loop: fixed 60 Hz steps in WebAssembly, every display frame drawn (120/144 Hz screens too)
var seen=false,lastScore=-1,hostSeen=false,fc=0,last=0,acc=0,frames=0,fpsAt=0;
function pin(){if(host===document||!document.body)return;
 if(host.isConnected)hostSeen=true;else if(hostSeen){root.remove();return}
 if(hostSeen&&root.parentNode!==document.body){var r=root.getBoundingClientRect();if(Math.abs(r.left)>1||Math.abs(r.top)>1||Math.abs(r.width-innerWidth)>2||Math.abs(r.height-innerHeight)>2){document.body.appendChild(root);size()}}}
var STEP=1000/60;
function frame(ts){
 pin();
 if(root.isConnected){if(!seen||++fc%90===0)cols();seen=true}else if(seen)return;
 if(!W||!H||G<=0)size();
 if(W&&H){if(!last)last=ts;var dt=ts-last;last=ts;if(dt>250||dt<0)dt=STEP;acc+=dt;var n=0;
  while(acc>=STEP&&n<5){t++;if(flash>0)flash-=.05;if(sim.step(st==='play'?1:0)&&st==='play')over();acc-=STEP;n++}if(n>=5)acc=0;
  var s=Math.floor(M[0]);if(st==='play'&&s!==lastScore){lastScore=s;nowEl.textContent=pad(s)}
  if(R0){try{build(acc/STEP,ts);R0.draw(C.bg)}catch(e){}}
  frames++;if(ts-fpsAt>=500){if(showFps)fpsEl.textContent=(rname||'…')+' · '+Math.round(frames*1000/(ts-fpsAt||1))+' fps';frames=0;fpsAt=ts}}
 requestAnimationFrame(frame)}
requestAnimationFrame(frame);
document.addEventListener('visibilitychange',function(){if(document.hidden&&st==='play'){st='paused';sim.hold(0);root.classList.remove('playing');big.textContent='Paused';small.textContent='Tap or press Space to keep flying'}});
})();


})();
