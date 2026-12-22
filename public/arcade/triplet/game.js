(() => { const scene = document.querySelector('.scene');
(function(){
var root=scene.querySelector('.tr');if(!root)return;
function $(s){return root.querySelector(s)}
var tray=$('.tr-tray'),layer=$('.tr-layer'),slots=$('.tr-slots'),overEl=$('.tr-over'),fxEl=$('.tr-fx');
var K={state:'triplet.state.v1',best:'triplet.best',sound:'triplet.sound'};
var ls={get:function(k,d){try{var v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
var reduce=false;try{reduce=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
var T=reduce?0:150;
var D={left:{x:-1,y:0},right:{x:1,y:0},up:{x:0,y:-1},down:{x:0,y:1}};
var grid=[],deck=[],next={v:1,bonus:false},moves=0,max=0,over=false,undo=null,hist=[],busy=false,queued=null,best=ls.get(K.best,0)||0,soundOn=ls.get(K.sound,true)!==false,shown=0,raf=0,timers=[],M={w:60,h:76,g:6,sx:66,sy:82};
function rnd(n){return Math.floor(Math.random()*n)}
function clamp(a,v,b){return Math.max(a,Math.min(b,v))}
function later(f,ms){var id=setTimeout(function(){var k=timers.indexOf(id);if(k>=0)timers.splice(k,1);f()},ms);timers.push(id);return id}
function clearTimers(){timers.forEach(function(id){clearTimeout(id)});timers=[]}
for(var i=0;i<16;i++){var s=document.createElement('div');s.className='tr-slot';s.style.setProperty('--x',i%4);s.style.setProperty('--y',Math.floor(i/4));slots.appendChild(s)}

/* only the game on the page: hide every element around it */
function isolate(){var el=root,n=0;while(el&&el.parentElement&&n<30){var p=el.parentElement;for(var c=p.firstElementChild;c;c=c.nextElementSibling){if(c===el||/^(SCRIPT|STYLE|LINK|META|TITLE|HEAD)$/.test(c.tagName))continue;if(c.style.getPropertyValue('display')!=='none')c.style.setProperty('display','none','important')}
 if(p===document.documentElement)break;el=p;n++}}
isolate();
try{var mo=new MutationObserver(function(){isolate()});for(var a=root.parentElement;a;a=a.parentElement)mo.observe(a,{childList:true})}catch(e){}
/* layout: fill the window, never scroll */
var flow=false;
function layout(){
 if(flow){var top=root.getBoundingClientRect().top+(window.scrollY||0);root.style.setProperty('--fh',Math.max(300,window.innerHeight-Math.max(0,top))+'px')}
 var W=root.clientWidth||window.innerWidth,H=root.clientHeight||window.innerHeight;
 var pad=clamp(8,Math.min(W,H)*.035,30),hud=clamp(56,H*.14,124);
 var aw=W-2*pad,ah=H-2*pad-hud-pad*.5;
 var w1=aw/4.5,ratio=1.28,w=Math.max(20,Math.min(w1,ah/(4*ratio+.5))),h=w*ratio,g=w*.1;
 M={w:w,h:h,g:g,sx:w+g,sy:h+g};
 var st=root.style;st.setProperty('--w',w.toFixed(2)+'px');st.setProperty('--h',h.toFixed(2)+'px');st.setProperty('--g',g.toFixed(2)+'px');st.setProperty('--sx',M.sx.toFixed(2)+'px');st.setProperty('--sy',M.sy.toFixed(2)+'px');st.setProperty('--hud',hud.toFixed(1)+'px');var bw=M.sx*4+g,nh=Math.min(hud,bw*.3),btn=clamp(26,Math.min(hud*.48,(bw-nh*.82)/2/3.6),46);st.setProperty('--nh',nh.toFixed(1)+'px');st.setProperty('--btn',btn.toFixed(1)+'px');
}
function fit(){isolate();var r=root.getBoundingClientRect();
 if(!flow&&(Math.abs(r.width-window.innerWidth)>2||Math.abs(r.height-window.innerHeight)>2||Math.abs(r.top)>2)){flow=true;root.classList.add('tr-flow')}
 if(!flow){try{document.documentElement.style.overflow='hidden';window.scrollTo(0,0)}catch(e){}}
 layout()}
layout();requestAnimationFrame(fit);
window.addEventListener('resize',layout);
try{new ResizeObserver(layout).observe(root)}catch(e){}

/* sound: soft mallets with a little room */
var ac=null,out=null,wet=null,nbuf=null;
function audio(){if(!soundOn)return null;if(!ac){var C=window.AudioContext||window.webkitAudioContext;if(!C)return null;try{ac=new C();var cp=ac.createDynamicsCompressor();cp.threshold.value=-16;cp.ratio.value=4;out=ac.createGain();out.gain.value=.6;out.connect(cp);cp.connect(ac.destination);
 var len=Math.floor(ac.sampleRate*1.3),ir=ac.createBuffer(2,len,ac.sampleRate);for(var c=0;c<2;c++){var d=ir.getChannelData(c);for(var i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6)}
 var cv=ac.createConvolver();cv.buffer=ir;wet=ac.createGain();wet.gain.value=.22;wet.connect(cv);cv.connect(out);
 nbuf=ac.createBuffer(1,Math.floor(ac.sampleRate*.4),ac.sampleRate);var ch=nbuf.getChannelData(0);for(var j=0;j<ch.length;j++)ch[j]=Math.random()*2-1}catch(e){ac=null;return null}}
 if(ac.state==='suspended'){try{ac.resume()}catch(e){}}return ac}
function osc(type,f,s,d,g,slide,send){var o=ac.createOscillator(),v=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,s);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f*slide),s+d);v.gain.setValueAtTime(.0001,s);v.gain.exponentialRampToValueAtTime(g,s+.004);v.gain.exponentialRampToValueAtTime(.0001,s+d);o.connect(v);v.connect(out);if(send)v.connect(wet);o.start(s);o.stop(s+d+.05)}
function mallet(f,t,g,long){var a=audio();if(!a)return;var s=a.currentTime+(t||0);g=g||.2;var d=long||.5;osc('sine',f,s,d,g,0,true);osc('sine',f*2.01,s,d*.45,g*.3,0,true);osc('sine',f*4.02,s,.07,g*.22,0,false);osc('triangle',f*.5,s,d*.6,g*.18,0,false)}
function hiss(t,d,g,f0,f1,q){var a=audio();if(!a)return;var s=a.currentTime+(t||0),src=a.createBufferSource(),f=a.createBiquadFilter(),v=a.createGain();src.buffer=nbuf;f.type='bandpass';f.Q.value=q||.9;f.frequency.setValueAtTime(f0,s);f.frequency.exponentialRampToValueAtTime(f1,s+d);v.gain.setValueAtTime(.0001,s);v.gain.linearRampToValueAtTime(g,s+d*.35);v.gain.exponentialRampToValueAtTime(.0001,s+d);src.connect(f);f.connect(v);v.connect(out);src.start(s,Math.random()*.2);src.stop(s+d+.03)}
function thud(t,g){var a=audio();if(!a)return;osc('sine',170,a.currentTime+(t||0),.1,g||.22,.4,false)}
var SC=[0,2,4,7,9];
function note(r){return 220*Math.pow(2,(SC[r%5]+12*Math.floor(r/5))/12)}
var sfx={
 slide:function(){hiss(0,.13,.07,700,2600)},
 land:function(t){thud(t,.2);hiss(t,.05,.05,1800,900,1.4)},
 merge:function(v,t){var r=v<=3?0:Math.round(Math.log2(v/3));mallet(note(r+2),t,.22);if(r>0)mallet(note(r+4),t+.06,.11);if(r>3)mallet(note(r+7),t+.12,.08)},
 bad:function(){var a=audio();if(!a)return;osc('sine',110,a.currentTime,.09,.16,.6,false);osc('sine',92,a.currentTime+.09,.11,.14,.6,false)},
 tick:function(up){var a=audio();if(!a)return;osc('sine',up?1500:1100,a.currentTime,.03,.06,0,false)},
 cheer:function(r){[0,2,4,5,7].forEach(function(k,i){mallet(note(r+k),.1+i*.075,.16,.7)});hiss(.1,.5,.03,3000,7000,2)},
 over:function(){[9,7,4,2,0].forEach(function(k,i){mallet(note(k),i*.17,.17,1)})},
 ui:function(){var a=audio();if(!a)return;osc('sine',880,a.currentTime,.05,.08,1.3,false)},
 undo:function(){hiss(0,.14,.06,2600,600);mallet(note(3),.02,.1,.3)},
 deal:function(n){for(var i=0;i<n;i++)mallet(note(i+1),.06+i*.045,.07,.3)},
 best:function(){mallet(note(9),0,.12,.6);mallet(note(11),.09,.12,.8)}
};

/* model */
function can(a,b){return a+b===3||(a>=3&&a===b)}
function pts(v){return v<3?0:Math.pow(3,Math.log2(v/3)+1)}
function score(){var s=0;grid.forEach(function(t){if(t)s+=pts(t.v)});return Math.round(s)}
function lines(dir){var o=[],a,b;for(a=0;a<4;a++){var L=[];for(b=0;b<4;b++){var k=(dir==='right'||dir==='down')?3-b:b;L.push(dir==='left'||dir==='right'?a*4+k:k*4+a)}o.push(L)}return o}
function plan(dir){var ops=[],moved=[];lines(dir).forEach(function(L){var arr=L.map(function(i){return grid[i]}),m=false;for(var k=1;k<4;k++){var t=arr[k];if(!t)continue;var p=arr[k-1];if(!p){arr[k-1]=t;arr[k]=null;ops.push({t:t,to:L[k-1]});m=true}else if(can(p.v,t.v)){arr[k]=null;ops.push({t:t,to:L[k-1],into:p,nv:p.v+t.v});m=true}}if(m)moved.push(L)});return{ops:ops,lines:moved}}
function stuck(){return !['left','right','up','down'].some(function(d){return plan(d).ops.length})}
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=rnd(i+1),x=a[i];a[i]=a[j];a[j]=x}return a}
function draw(){if(max>=48&&Math.random()<1/21){var n=Math.round(Math.log2(max/48));return{v:6*Math.pow(2,rnd(n+1)),bonus:true}}if(!deck.length)deck=shuffle([1,1,1,1,2,2,2,2,3,3,3,3]);return{v:deck.pop(),bonus:false}}
function vals(){return grid.map(function(t){return t?t.v:0})}
function snap(){return{g:vals(),deck:deck.slice(),next:{v:next.v,bonus:next.bonus},moves:moves,max:max}}
function save(){var s=snap();s.over=over;s.undo=undo;s.hist=hist;ls.set(K.state,s);var sc=score();if(sc>best){best=sc;ls.set(K.best,best)}}

/* view */
function place(t,i){t.i=i;t.el.style.setProperty('--x',i%4);t.el.style.setProperty('--y',Math.floor(i/4))}
function paint(t){var v=t.v,el=t.el;el.className='tr-card '+(v===1?'k1':v===2?'k2':'k3')+' tr-n'+String(v).length+(v>=12&&v===max?' tr-max':'');t.num.textContent=v;el.style.setProperty('--r',v>=3?Math.round(Math.log2(v/3)):0)}
function mk(v,i){var el=document.createElement('div');el.innerHTML='<div class="tr-face"><div class="tr-top"><span class="tr-num"></span></div></div>';var t={v:v,i:i,el:el,face:el.firstChild,num:el.querySelector('.tr-num')};paint(t);place(t,i);return t}
function fx(el,c){el.classList.remove(c);void el.offsetWidth;el.classList.add(c)}
function marks(){grid.forEach(function(t){if(t)t.el.classList.toggle('tr-max',t.v>=12&&t.v===max)})}
function fmt(n){return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,',')}
function count(el,from,to,ms,done){var t0=performance.now();(function step(now){var p=Math.min(1,(now-t0)/ms),v=from+(to-from)*(1-Math.pow(1-p,3));el.textContent=fmt(v);if(done)done(v);if(p<1)raf=requestAnimationFrame(step)})(t0)}
function renderScore(instant){var target=score(),el=$('.tr-score'),from=shown;cancelAnimationFrame(raf);if(instant||reduce||target===from){shown=target;el.textContent=fmt(target)}else{fx(el,'tr-bump');count(el,from,target,340,function(v){shown=v});shown=target}
 var b=$('.tr-best');if(b.textContent!==fmt(best)){b.textContent=fmt(best);if(!instant)fx(b,'tr-bump')}}
function renderNext(instant){var el=$('.tr-next');el.className='tr-next '+(next.bonus?'kb':next.v===1?'k1':next.v===2?'k2':'k3');el.textContent=next.bonus?'+':next.v;el.setAttribute('aria-label','Next card: '+(next.bonus?'a bonus card':next.v));if(!instant)fx(el,'tr-flip')}
function describe(msg){var rows=[];for(var r=0;r<4;r++)rows.push('Row '+(r+1)+': '+[0,1,2,3].map(function(c){var t=grid[r*4+c];return t?t.v:'empty'}).join(', '));$('.tr-desc').textContent=rows.join('. ')+'. Score '+fmt(score())+'.';if(msg)$('.tr-live').textContent=msg}
function ctl(){$('[data-act="undo"]').disabled=!undo;var sb=$('[data-act="sound"]');sb.setAttribute('aria-pressed',soundOn?'true':'false');sb.setAttribute('aria-label',soundOn?'Sound on':'Sound off')}
function build(g,how){clearTimers();busy=false;queued=null;layer.textContent='';grid=[];var n=0;for(var i=0;i<16;i++){if(g[i]){var t=mk(g[i],i);grid[i]=t;layer.appendChild(t.el);if(how&&!reduce){t.face.classList.add(how);t.face.style.animationDelay=(how==='tr-born'?70+n*45:n*12)+'ms';n++}}else grid[i]=null}return n}
function showOver(instant){overEl.classList.remove('tr-out');overEl.hidden=false;$('.tr-back').hidden=!undo;var sc=score(),el=$('.tr-over-s');$('.tr-over-n').textContent=(sc>=best&&sc>0?'New best':'Best '+fmt(best))+' · top card '+max;if(instant||reduce)el.textContent=fmt(sc);else count(el,0,sc,900);ctl()}

/* little effects */
function centre(t){var a=t.el.getBoundingClientRect(),b=root.getBoundingClientRect();return{x:a.left-b.left+a.width/2,y:a.top-b.top+a.height/2,w:a.width,h:a.height}}
function ring(t){if(reduce||!t.el.animate)return;var c=centre(t),el=document.createElement('i');el.className='tr-ring';el.style.width=c.w+'px';el.style.height=c.h+'px';fxEl.appendChild(el);var x=c.x-c.w/2,y=c.y-c.h/2;el.animate([{transform:'translate('+x+'px,'+y+'px) scale(1)',opacity:.9},{transform:'translate('+x+'px,'+y+'px) scale(1.45)',opacity:0}],{duration:420,easing:'cubic-bezier(.2,.8,.3,1)'}).onfinish=function(){el.remove()}}
function plus(t,n){if(reduce||!t.el.animate||n<=0)return;var c=centre(t),el=document.createElement('i');el.className='tr-plus';el.textContent='+'+fmt(n);fxEl.appendChild(el);var x=c.x-c.w*.3,y=c.y-c.h*.62;el.animate([{transform:'translate('+x+'px,'+y+'px) scale(.6)',opacity:0},{transform:'translate('+x+'px,'+(y-c.h*.18)+'px) scale(1)',opacity:1,offset:.25},{transform:'translate('+x+'px,'+(y-c.h*.6)+'px) scale(1)',opacity:0}],{duration:800,easing:'ease-out'}).onfinish=function(){el.remove()}}
var COL=['#ef6f82','#5fcaf9','#f8d27b','#b7dadb','#4ea7ef','#ffffff'];
function confetti(t,n){if(reduce||!t.el.animate)return;var c=centre(t);for(var i=0;i<n;i++){(function(i){var el=document.createElement('i');el.className='tr-bit';el.style.background=COL[i%COL.length];if(i%3===0)el.style.borderRadius='50%';var s=M.w/9*(.6+Math.random()*.8);el.style.width=s+'px';el.style.height=s*(i%2?1:.55)+'px';fxEl.appendChild(el);var a=Math.random()*Math.PI*2,d=M.w*(.9+Math.random()*1.9),x1=c.x+Math.cos(a)*d,y1=c.y+Math.sin(a)*d-M.h*.3,rot=(Math.random()*720-360);
 el.animate([{transform:'translate('+c.x+'px,'+c.y+'px) rotate(0deg) scale(.4)',opacity:1},{transform:'translate('+x1+'px,'+y1+'px) rotate('+rot*.7+'deg) scale(1)',opacity:1,offset:.55},{transform:'translate('+(x1+Math.cos(a)*8)+'px,'+(y1+M.h*.9)+'px) rotate('+rot+'deg) scale(.8)',opacity:0}],{duration:900+Math.random()*500,easing:'cubic-bezier(.15,.7,.3,1)'}).onfinish=function(){el.remove()}})(i)}}
function nudge(dir){if(reduce||!layer.animate)return;var v=D[dir],a=M.w*.09;layer.animate([{transform:'translate3d(0,0,0)'},{transform:'translate3d('+v.x*a+'px,'+v.y*a+'px,0)',offset:.3},{transform:'translate3d('+(-v.x*a*.4)+'px,'+(-v.y*a*.4)+'px,0)',offset:.65},{transform:'translate3d(0,0,0)'}],{duration:240,easing:'ease-out'})}

/* game flow */
function newGame(){over=false;undo=null;hist=[];moves=0;max=3;deck=shuffle([1,1,1,1,2,2,2,2,3,3,3,3]);var g=[];for(var i=0;i<16;i++)g.push(0);shuffle([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15]).slice(0,9).forEach(function(i){g[i]=deck.pop()});var n=build(g,'tr-born');next=draw();overEl.hidden=true;shown=0;renderScore(true);renderNext();save();ctl();describe('New game.');sfx.deal(n)}
function load(){var s=ls.get(K.state,null);if(!s||!s.g||s.g.length!==16||!s.next){newGame();return}deck=(s.deck||[]).slice();next={v:s.next.v,bonus:!!s.next.bonus};moves=s.moves||0;max=s.max||3;over=!!s.over;undo=s.undo||null;hist=Array.isArray(s.hist)?s.hist:[];build(s.g,'tr-fade');overEl.hidden=true;shown=score();renderScore(true);renderNext(true);ctl();describe();if(over)showOver(true)}
function commit(dir,pl,dur){
 busy=true;if(undo){hist.push(undo);if(hist.length>80)hist.shift()}undo=snap();undo.dir=dir;undo.back=[];var before=score(),oldMax=max,oldBest=best,v=D[dir],merged=[],gone=[];
 root.style.setProperty('--t',Math.max(reduce?0:60,dur)+'ms');
 pl.ops.forEach(function(op){var t=op.t;undo.back.push({f:t.i,to:op.to,m:!!op.into});grid[t.i]=null;t.el.style.removeProperty('--dx');t.el.style.removeProperty('--dy');if(op.into){t.el.classList.add('tr-up');place(t,op.to);op.into.v=op.nv;if(op.nv>max)max=op.nv;merged.push(op.into);gone.push(t)}else{grid[op.to]=t;place(t,op.to)}});
 moves++;
 var L=pl.lines[rnd(pl.lines.length)],cell=L[3];undo.spawn=cell;var nt=mk(next.v,cell);nt.el.classList.add('tr-now');nt.el.style.setProperty('--x',cell%4-v.x);nt.el.style.setProperty('--y',Math.floor(cell/4)-v.y);layer.appendChild(nt.el);void nt.el.offsetWidth;nt.el.classList.remove('tr-now');place(nt,cell);grid[cell]=nt;if(nt.v>max)max=nt.v;
 next=draw();sfx.slide();
 later(function(){
  gone.forEach(function(t){t.el.remove()});
  merged.forEach(function(t,k){paint(t);fx(t.face,'tr-pop');sfx.merge(t.v,k*.045);if(t.v>=6)ring(t)});
  if(!merged.length)sfx.land(0);
  fx(nt.face,'tr-land');marks();
  var sc=score();if(sc>before&&merged.length)plus(merged[merged.length-1],sc-before);
  renderNext();over=stuck();save();renderScore();ctl();
  if(max>oldMax&&max>=12){var top=null;merged.forEach(function(t){if(t.v===max)top=t});if(top){confetti(top,max>=96?34:max>=48?26:18);fx(tray,'tr-cheer');sfx.cheer(Math.round(Math.log2(max/3)))}}
  else if(best>oldBest&&oldBest>0&&before<=oldBest)sfx.best();
  describe(merged.length?'Made '+merged.map(function(t){return t.v}).join(' and ')+'.':'');
  busy=false;
  if(over){queued=null;later(function(){showOver(false);sfx.over();describe('No more moves. Final score '+fmt(score())+'.')},reduce?0:520)}
  else if(queued){var q=queued;queued=null;move(q)}
 },dur+(reduce?0:12));
}
function move(dir){if(over)return;if(busy){queued=dir;return}var pl=plan(dir);if(!pl.ops.length){nudge(dir);sfx.bad();return}commit(dir,pl,T)}
function hideOver(anim){if(overEl.hidden)return;if(!anim){overEl.hidden=true;return}overEl.classList.add('tr-out');setTimeout(function(){overEl.classList.remove('tr-out');if(!over)overEl.hidden=true},270)}
function doUndo(){if(!undo||busy||drag)return;var u=undo,wasOver=over;
 deck=u.deck.slice();next={v:u.next.v,bonus:u.next.bonus};moves=u.moves;max=u.max;undo=hist.length?hist.pop():null;over=false;
 var v=u.dir&&D[u.dir],anim=!reduce&&v&&u.back&&u.back.length&&u.spawn!=null;
 function done(){marks();renderNext();save();renderScore();ctl();describe(wasOver?'Move taken back. You can keep playing.':'Move taken back.')}
 if(!anim){build(u.g,reduce?null:'tr-fade');hideOver(false);done();sfx.undo();return}
 build(u.g,null);busy=true;hideOver(true);sfx.undo();
 var dur=Math.round(T*1.45),moved=[],split=[];
 /* start from the board as it looked after the move */
 u.back.forEach(function(b){var t=grid[b.f];if(!t)return;t.el.classList.add('tr-now');t.el.style.setProperty('--x',b.to%4);t.el.style.setProperty('--y',Math.floor(b.to/4));moved.push(t);
  if(b.m){var s=grid[b.to];if(s){var ov=s.v;s.v=ov+t.v;paint(s);s.v=ov;s.el.classList.add('tr-up');split.push(s)}}});
 var sp=mk(u.next.v,u.spawn);sp.el.classList.add('tr-up','tr-now');layer.appendChild(sp.el);
 void layer.offsetWidth;
 root.style.setProperty('--t',dur+'ms');
 /* then play it backwards */
 moved.forEach(function(t){t.el.classList.remove('tr-now');place(t,t.i)});
 sp.el.classList.remove('tr-now');sp.el.style.setProperty('--x',u.spawn%4-v.x);sp.el.style.setProperty('--y',Math.floor(u.spawn/4)-v.y);
 later(function(){split.forEach(function(s){paint(s);fx(s.face,'tr-pop')})},Math.round(dur*.3));
 later(function(){sp.el.remove();split.forEach(function(s){s.el.classList.remove('tr-up')});root.style.setProperty('--t',T+'ms');busy=false;done();if(queued){var q=queued;queued=null;move(q)}},dur+20);
}

/* drag: cards follow the finger, let go past the middle to play the move */
var drag=null;
function clearDrag(){if(!drag)return;drag.pl&&drag.pl.ops.forEach(function(op){op.t.el.style.removeProperty('--dx');op.t.el.style.removeProperty('--dy');op.t.el.classList.remove('tr-up')});layer.style.removeProperty('--bx');layer.style.removeProperty('--by')}
tray.addEventListener('pointerdown',function(e){if(e.button||over||busy||drag)return;if(e.target.closest&&e.target.closest('button'))return;audio();drag={id:e.pointerId,x0:e.clientX,y0:e.clientY,dir:null,pl:null,p:0,lx:e.clientX,ly:e.clientY,lt:e.timeStamp,vel:0,half:false};try{tray.setPointerCapture(e.pointerId)}catch(x){}});
tray.addEventListener('pointermove',function(e){if(!drag||e.pointerId!==drag.id)return;var dx=e.clientX-drag.x0,dy=e.clientY-drag.y0,ax=Math.abs(dx),ay=Math.abs(dy);
 if(!drag.dir&&Math.max(ax,ay)<7)return;
 var dir=ax>ay?(dx<0?'left':'right'):(dy<0?'up':'down');
 if(drag.dir&&dir!==drag.dir){var keep=(drag.dir==='left'||drag.dir==='right')?(ax>=ay*.7&&((dx<0)===(drag.dir==='left'))):(ay>=ax*.7&&((dy<0)===(drag.dir==='up')));if(keep)dir=drag.dir}
 if(dir!==drag.dir){clearDrag();drag.dir=dir;drag.pl=plan(dir);drag.half=false;root.classList.add('tr-drag');drag.pl.ops.forEach(function(op){if(op.into)op.t.el.classList.add('tr-up')})}
 var v=D[dir],step=v.x?M.sx:M.sy,amt=clamp(0,v.x?dx*v.x:dy*v.y,step);drag.p=amt/step;
 var dt=e.timeStamp-drag.lt;if(dt>0){drag.vel=((e.clientX-drag.lx)*v.x+(e.clientY-drag.ly)*v.y)/dt;drag.lx=e.clientX;drag.ly=e.clientY;drag.lt=e.timeStamp}
 if(drag.pl.ops.length){drag.pl.ops.forEach(function(op){op.t.el.style.setProperty('--dx',v.x*amt+'px');op.t.el.style.setProperty('--dy',v.y*amt+'px')});var h=drag.p>.5;if(h!==drag.half){drag.half=h;sfx.tick(h)}}
 else{var r=M.w*.1*(1-Math.exp(-amt/(M.w*.5)));layer.style.setProperty('--bx',v.x*r+'px');layer.style.setProperty('--by',v.y*r+'px')}
});
function endDrag(e,cancel){if(!drag||e.pointerId!==drag.id)return;var d=drag;root.classList.remove('tr-drag');
 if(!d.dir){drag=null;return}
 var go=!cancel&&d.pl.ops.length&&(d.p>.36||(d.vel>.45&&d.p>.08));
 if(go){layer.style.removeProperty('--bx');layer.style.removeProperty('--by');drag=null;commit(d.dir,d.pl,T*(1-d.p*.6))}
 else{root.style.setProperty('--t',(reduce?0:180)+'ms');var had=d.pl.ops.length;clearDrag();drag=null;if(!had&&!cancel&&d.p>.3)sfx.bad()}
}
tray.addEventListener('pointerup',function(e){endDrag(e,false)});
tray.addEventListener('pointercancel',function(e){endDrag(e,true)});
tray.addEventListener('lostpointercapture',function(e){endDrag(e,true)});
tray.addEventListener('touchmove',function(e){e.preventDefault()},{passive:false});

/* keys and buttons */
var KEY={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',a:'left',d:'right',w:'up',s:'down',h:'left',l:'right',k:'up',j:'down'};
function setSound(on){soundOn=on;ls.set(K.sound,on);ctl();if(on)sfx.ui()}
function onKey(e){if(e.metaKey||e.ctrlKey||e.altKey)return;var t=e.target;if(t&&(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable))return;var k=e.key.length===1?e.key.toLowerCase():e.key,dir=KEY[k];
 if(dir){e.preventDefault();if(drag)return;audio();move(dir)}
 else if(k==='z'||k==='u'||k==='Backspace'){e.preventDefault();doUndo()}
 else if(k==='n'){if(over||!moves||e.repeat===false){sfx.ui();newGame()}}
 else if(k==='m'){setSound(!soundOn)}
 else if((k==='Enter'||k===' ')&&over&&!(t&&t.tagName==='BUTTON')){e.preventDefault();newGame()}}
document.addEventListener('keydown',onKey);
root.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-act]');if(!b)return;var a=b.getAttribute('data-act');if(a==='new'){audio();sfx.ui();newGame();try{tray.focus({preventScroll:true})}catch(x){}}else if(a==='undo'){doUndo()}else if(a==='sound'){setSound(!soundOn)}});
window.addEventListener('storage',function(e){if(e.key===K.best){best=Math.max(best,ls.get(K.best,0)||0);renderScore(true)}else if(e.key===K.sound){soundOn=ls.get(K.sound,true)!==false;ctl()}else if(e.key===K.state&&!busy&&!drag){load()}});
load();
try{tray.focus({preventScroll:true})}catch(e){}
})();


})();
