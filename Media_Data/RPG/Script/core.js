'use strict';
/* ===== core.js — constantes, réglages, audio, entrées (clavier / manette / tactile / souris) ===== */
/* W,H = zone d'interface de référence (640×480, toujours entièrement visible et centrée).
   VW,VH = taille logique réelle du canvas : il épouse l'écran (plus de bandes noires), K = finesse (haute résolution). */
const W=640,H=480,DX=[0,-1,1,0],DY=[1,0,0,-1],DIRN=["down","left","right","up"],OPP=[3,2,1,0];
const cv=document.getElementById("c"),g=cv.getContext("2d");
let VW=W,VH=H,UX=0,UY=0,K=1,OX=0,OY=0;const SAFE={l:0,r:0,t:0,b:0};
cv.width=W;cv.height=H;
const IM={},img=p=>IM[p]||(IM[p]=Object.assign(new Image(),{src:"Graphics/"+p+".png"})),ok=i=>i.complete&&i.naturalWidth>0;
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),sleep=ms=>new Promise(r=>setTimeout(r,ms)),arr=x=>[].concat(x==null?[]:x);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),toward=(v,s)=>v>0?Math.max(0,v-s):Math.min(0,v+s),clone=o=>JSON.parse(JSON.stringify(o));
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}}};

/* ---------- Adaptation à la taille de l'écran (téléphone, tablette, PC, ultra-large, portrait / paysage) ---------- */
const probe=document.createElement("div");
probe.style.cssText="position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)";
document.body.appendChild(probe);
function fit(){
 const vv=window.visualViewport,ww=Math.max(1,Math.round(vv?vv.width:innerWidth)),wh=Math.max(1,Math.round(vv?vv.height:innerHeight));
 const asp=clamp(ww/wh,.5,2.4),cw=Math.min(ww,wh*asp),ch=Math.min(wh,ww/asp);
 if(asp>=W/H){VH=H;VW=Math.round(H*asp)}else{VW=W;VH=Math.round(W/asp)}
 const dpr=window.devicePixelRatio||1;K=clamp(Math.ceil(cw*dpr/VW),1,4);
 while(K>1&&VW*VH*K*K>3.6e6)K--;
 cv.width=VW*K;cv.height=VH*K;cv.style.width=cw+"px";cv.style.height=ch+"px";
 UX=Math.round((VW-W)/2);UY=Math.round((VH-H)/2);
 const cs=getComputedStyle(probe),f=VW/cw;SAFE.t=(parseFloat(cs.paddingTop)||0)*f;SAFE.r=(parseFloat(cs.paddingRight)||0)*f;SAFE.b=(parseFloat(cs.paddingBottom)||0)*f;SAFE.l=(parseFloat(cs.paddingLeft)||0)*f}
fit();
addEventListener("resize",fit);addEventListener("orientationchange",()=>setTimeout(fit,120));
if(window.visualViewport)visualViewport.addEventListener("resize",fit);

/* ---------- Réglages (sauvegardés dans le navigateur) ---------- */
const DEF={master:80,bgm:70,bgs:60,se:70,me:70,full:0,fx:1,classic:0,tsize:100,always:0,remember:0,follow:1,rumble:1,
 keys:{up:["ArrowUp","z","w"],down:["ArrowDown","s"],left:["ArrowLeft","q","a"],right:["ArrowRight","d"],ok:["Enter"," ","e"],cancel:["Escape","x"],menu:["m","Tab"],dash:["Shift"],pgl:["PageUp"],pgr:["PageDown"]},
 pad:{ok:[0],cancel:[1],menu:[3,9],dash:[2,7,6],pgl:[4],pgr:[5]}};
let CFG;try{CFG=Object.assign(clone(DEF),JSON.parse(ls.get("rpgcfg")||"{}"))}catch(e){CFG=clone(DEF)}
for(const s of["keys","pad"]){if(!CFG[s]||typeof CFG[s]!="object")CFG[s]={};for(const a in DEF[s])if(!Array.isArray(CFG[s][a])||!CFG[s][a].length)CFG[s][a]=[...DEF[s][a]]}
const saveCfg=()=>ls.set("rpgcfg",JSON.stringify(CFG));
let KM={};const buildKM=()=>{KM={};for(const a in CFG.keys)for(const k of CFG.keys[a])KM[k]=a};buildKM();
const keyName=k=>({" ":"Espace",ArrowUp:"↑",ArrowDown:"↓",ArrowLeft:"←",ArrowRight:"→",Escape:"Échap",Enter:"Entrée",Shift:"Maj",PageUp:"Page ↑",PageDown:"Page ↓"}[k]||(k.length==1?k.toUpperCase():k));
const PADN=["A","B","X","Y","LB","RB","LT","RT","Select","Start","L3","R3","↑","↓","←","→","Home"];
const padName=i=>PADN[i]||("Bouton "+i),padList=a=>CFG.pad[a].map(padName).join(" / ");

/* ---------- Audio (BGM / BGS / SE / ME + volume général) ----------
   Moteur Web Audio : les effets sonores (SE) et jingles (ME) sont décodés UNE fois puis rejoués à volonté (aucune limite de rejeu, latence minimale, adapté au mobile).
   Les musiques (BGM / BGS) sont lues en flux. Repli automatique sur des balises <audio> réutilisées si Web Audio ou fetch ne sont pas disponibles (ex. double-clic sans serveur).
   Formats essayés dans l'ordre : ogg, m4a, mp3, wav (iOS ancien : pas d'ogg -> m4a). */
const vol=k=>CFG.master/100*CFG[k]/100;
let bgmA=null,bgmN="",bgsA=null,bgsN="",duck=0;
const AEXT=["ogg","m4a","mp3","wav"];let aext=null;
const AXC=window.AudioContext||window.webkitAudioContext;let AC=null,GM=null;const GS={},ABUF={},EPOOL={};let SEV=[];
function actx(){if(!AC&&AXC){try{AC=new AXC({latencyHint:"interactive"});GM=AC.createGain();GM.connect(AC.destination);for(const k of["se","me"]){GS[k]=AC.createGain();GS[k].connect(GM)}applyVol()}catch(e){AC=null}}return AC}
function audioResume(){const c=actx();if(c&&c.state!=="running"&&c.state!=="closed")c.resume().catch(()=>{})}
const exts=()=>aext?[aext,...AEXT.filter(e=>e!==aext)]:AEXT;
/* charge + décode un son (promesse mise en cache, y compris l'échec) ; ABD = tampons déjà décodés, prêts à jouer */
const ABP={},ABD={};
function audioBuf(dir,n){const key=dir+"/"+n;if(ABP[key])return ABP[key];
 return ABP[key]=(async()=>{const c=actx();if(!c)return null;
  for(const e of exts()){let r;try{r=await fetch("Audio/"+dir+"/"+n+"."+e)}catch(x){return null}
   if(!r||!r.ok)continue;
   try{const ab=await r.arrayBuffer(),buf=await new Promise((ok,ko)=>{const p=c.decodeAudioData(ab,ok,ko);if(p&&p.catch)p.catch(ko)});aext=e;ABD[key]=buf;return buf}catch(x){}}
  return null})()}
/* repli : balises <audio> réutilisées (jamais plus de 6 par son) */
function elemPlay(dir,n,v,onend){const key=dir+"/"+n,pool=EPOOL[key]=EPOOL[key]||[];let a=pool.find(x=>x.ended||x.paused);
 if(!a){if(pool.length>=6)a=pool[0];else{a=new Audio();a.preload="auto";a.dataset.ei=0;pool.push(a)}}
 const tryExt=i=>{const l=exts();if(i>=l.length)return;a.onerror=()=>tryExt(i+1);a.src="Audio/"+dir+"/"+n+"."+l[i]};
 if(!a.src||a.error)tryExt(0);a.onended=onend||null;a.volume=Math.min(1,Math.max(0,v));try{a.currentTime=0}catch(e){}a.play().catch(()=>{});return a}
function loopA(n,d){const a=new Audio();a.loop=true;a.preload="auto";const tryExt=i=>{const l=exts();if(i>=l.length)return;a.onerror=()=>tryExt(i+1);a.src="Audio/"+d+"/"+n+"."+l[i];a.play().catch(()=>{})};tryExt(0);return a}
function applyVol(){if(bgmA)bgmA.volume=Math.min(1,vol("bgm")*(duck?.25:1));if(bgsA)bgsA.volume=Math.min(1,vol("bgs")*.8);if(GM)GM.gain.value=1;if(GS.se)GS.se.gain.value=vol("se");if(GS.me)GS.me.gain.value=vol("me")}
function bgm(n){n=n||"";if(n===bgmN)return;bgmN=n;if(bgmA){bgmA.pause();bgmA.removeAttribute("src");bgmA.load&&bgmA.load()}bgmA=n?loopA(n,"BGM"):null;applyVol()}
function bgs(n){n=n||"";if(n===bgsN)return;bgsN=n;if(bgsA){bgsA.pause();bgsA.removeAttribute("src");bgsA.load&&bgsA.load()}bgsA=n?loopA(n,"BGS"):null;applyVol()}
/* effet sonore : jamais bloqué ; plusieurs lectures simultanées du même son autorisées (limite globale 24 voix) */
function se(n){if(!n)return;const c=actx();
 if(c){audioResume();const b=ABD["SE/"+n];if(b){playBuf(b,"se");return}
  const t0=performance.now();audioBuf("SE",n).then(buf=>{if(buf){if(performance.now()-t0<900)playBuf(buf,"se")}else elemPlay("SE",n,vol("se"))});return}
 elemPlay("SE",n,vol("se"))}
function playBuf(buf,bus,onend){const c=AC;if(SEV.length>=24){const o=SEV.shift();try{o.stop()}catch(e){}}
 const s=c.createBufferSource();s.buffer=buf;s.connect(GS[bus]);s.onended=()=>{SEV=SEV.filter(x=>x!==s);onend&&onend()};SEV.push(s);s.start(0);return s}
function me(n){if(!n)return;duck=1;applyVol();const end=()=>{duck=0;applyVol()};const c=actx();
 if(c){audioResume();audioBuf("ME",n).then(buf=>{if(buf)playBuf(buf,"me",end);else elemPlay("ME",n,vol("me"),end)});return}
 elemPlay("ME",n,vol("me"),end)}
/* précharge (décode) une liste de sons en tâche de fond : le premier rejeu est alors instantané */
function preSE(list,dir="SE"){if(!actx())return;for(const n of list)if(n)audioBuf(dir,n)}

/* ---------- Entrées ---------- */
let capture=null,TAP=null,WHEEL=0,DRAGY=0,PD=null,PM=null,ANY=0,padMode=false,PADB=new Set(),RSC=0,touchMode=matchMedia("(pointer:coarse)").matches||navigator.maxTouchPoints>0;
const held={},lat={},buf={},gpS={},tS={},cur={},trg={},cnt={},DIRS=["up","down","left","right"],ALL=[...DIRS,"ok","cancel","menu","dash","pgl","pgr"],HB=[],ptrs={};let stick=null;
const goFull=()=>{const d=document.documentElement;d.requestFullscreen&&d.requestFullscreen().catch(()=>{})};
const setFull=on=>{CFG.full=on?1:0;if(on)goFull();else if(document.fullscreenElement)document.exitFullscreen()};
document.addEventListener("fullscreenchange",()=>{CFG.full=document.fullscreenElement?1:0;fit()});
const unlock=()=>{audioResume();if(bgmA&&bgmA.paused)bgmA.play().catch(()=>{});if(bgsA&&bgsA.paused)bgsA.play().catch(()=>{});if(CFG.full&&!document.fullscreenElement)goFull()};
const norm=k=>k.length==1?k.toLowerCase():k;
addEventListener("keydown",e=>{padMode=false;ANY=1;if(capture){e.preventDefault();capture(norm(e.key));return}const k=KM[norm(e.key)];if(k){held[k]=1;lat[k]=1;e.preventDefault()}unlock()});
addEventListener("keyup",e=>{const k=KM[norm(e.key)];if(k)held[k]=0});
addEventListener("blur",()=>{for(const k in held)held[k]=0});
for(const ev of["touchend","click","pointerup"])addEventListener(ev,audioResume,{passive:true});document.addEventListener("visibilitychange",()=>{if(!document.hidden)audioResume()}); /* iOS / Android : le contexte audio est réveillé à chaque geste */
const cpos=e=>{const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*VW/r.width,y:(e.clientY-r.top)*VH/r.height}};
/* Les appuis sur une fenêtre sont mémorisés en coordonnées d'interface (zone 640×480) : TAP, PD (appui en cours), PM (position courante). */
cv.addEventListener("pointerdown",e=>{e.preventDefault();padMode=false;ANY=1;unlock();cv.setPointerCapture(e.pointerId);const p=cpos(e);if(e.pointerType!="mouse")touchMode=true;
 const hb=HB.find(b=>p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h);
 if(hb){held[hb.k]=1;lat[hb.k]=1;ptrs[e.pointerId]={k:hb.k};return}
 if(modals.length){const u={x:p.x-UX,y:p.y-UY};ptrs[e.pointerId]={tap:1,x:u.x,y:u.y,sx:p.x,sy:p.y,ly:p.y,moved:0};PD=u;PM=u}
 else if(e.pointerType!="mouse"&&scene=="map"&&!busy&&!stick)ptrs[e.pointerId]=stick={ox:p.x,oy:p.y,x:p.x,y:p.y}});
cv.addEventListener("pointermove",e=>{const t=ptrs[e.pointerId];if(!t)return;const p=cpos(e);
 if(t.tap){DRAGY+=p.y-t.ly;t.ly=p.y;PM={x:p.x-UX,y:p.y-UY};if(Math.hypot(p.x-t.sx,p.y-t.sy)>12)t.moved=1}
 if(t===stick){stick.x=p.x;stick.y=p.y}});
const pend=e=>{const t=ptrs[e.pointerId];if(!t)return;if(t.k)held[t.k]=0;if(t.tap){PD=PM=null;if(!t.moved&&e.type=="pointerup")TAP={x:t.x,y:t.y}}if(t===stick)stick=null;delete ptrs[e.pointerId]};
cv.addEventListener("pointerup",pend);cv.addEventListener("pointercancel",pend);
cv.addEventListener("wheel",e=>{WHEEL+=Math.sign(e.deltaY);e.preventDefault()},{passive:false});
cv.addEventListener("contextmenu",e=>{e.preventDefault();held.cancel=1;setTimeout(()=>held.cancel=0,70)});

/* ---------- Manette ---------- */
const pads=()=>{try{return[...(navigator.getGamepads?navigator.getGamepads():[])].filter(p=>p&&p.connected)}catch(e){return[]}};
addEventListener("gamepadconnected",()=>{padMode=true;toast("Manette connectée")});
addEventListener("gamepaddisconnected",()=>{toast("Manette déconnectée");if(!pads().length)padMode=false});
function rumble(ms=120,s=.6,w=.3){if(!CFG.rumble)return;let used=false;
 for(const p of pads()){const v=p.vibrationActuator;if(v&&v.playEffect){used=true;v.playEffect("dual-rumble",{duration:ms,strongMagnitude:s,weakMagnitude:w}).catch(()=>{})}}
 if(!used&&touchMode&&navigator.vibrate)try{navigator.vibrate(Math.min(ms,80))}catch(e){}}
function poll(){
 for(const k in gpS)delete gpS[k];for(const k in tS)delete tS[k];PADB=new Set();let act=false;
 for(const p of pads()){const a=p.axes,b=i=>!!(p.buttons[i]&&(p.buttons[i].pressed||p.buttons[i].value>.6));
  p.buttons.forEach((_,i)=>{if(b(i)){PADB.add(i);act=true}});
  if(b(12))gpS.up=1;if(b(13))gpS.down=1;if(b(14))gpS.left=1;if(b(15))gpS.right=1;
  const lx=a[0]||0,ly=a[1]||0;if(Math.hypot(lx,ly)>.5){act=true;if(Math.abs(ly)>Math.abs(lx))gpS[ly<0?"up":"down"]=1;else gpS[lx<0?"left":"right"]=1}
  const ry=a[3]||0;if(Math.abs(ry)>.6){act=true;if(RSC++%7==0)WHEEL+=Math.sign(ry)}else RSC=0}
 for(const k in CFG.pad)if(CFG.pad[k].some(i=>PADB.has(i)))gpS[k]=1;
 if(act)padMode=true;
 if(stick&&(modals.length||busy))stick=null;
 if(stick){const dx=stick.x-stick.ox,dy=stick.y-stick.oy,d=Math.hypot(dx,dy),R=48*CFG.tsize/100;
  if(d>R*.3){if(Math.abs(dx)>Math.abs(dy))tS[dx<0?"left":"right"]=1;else tS[dy<0?"up":"down"]=1;if(d>R*1.1)tS.dash=1}
  if(d>R*1.6){stick.ox=stick.x-dx/d*R*1.6;stick.oy=stick.y-dy/d*R*1.6}}
 for(const k of ALL){const c=!!(held[k]||lat[k]||gpS[k]||tS[k]);trg[k]=c&&!cur[k];
  if(c&&cur[k]&&DIRS.includes(k)){cnt[k]=(cnt[k]||0)+1;if(cnt[k]>14&&(cnt[k]-14)%4==0)trg[k]=true}else if(!c)cnt[k]=0;cur[k]=c;lat[k]=0}
 /* Tampon d'entrée : une pression pendant un pas ou un fondu n'est pas perdue (mais jamais conservée à travers une fenêtre) */
 for(const k of["ok","menu","cancel"]){if(modals.length||busy)buf[k]=0;else if(trg[k])buf[k]=10;else if(buf[k]>0)buf[k]--}}
const eat=k=>{const v=trg[k]||buf[k]>0;buf[k]=0;return v};

/* ---------- Sons par défaut et interface (réglés dans Base > Système) ---------- */
const SFXDEF={cursor:"Cursor1",ok:"Decision1",cancel:"Cancel1",buzzer:"Buzzer1",victory:"Victory1",gameover:"Gameover1",escape:"Run",damage:"Damage1",heal:"Heal1",item:"Item1",levelup:"Up1",coin:"Coin",teleport:"Teleport"};
function SFX(k){return (SYS.sfx&&SYS.sfx[k])||SFXDEF[k]}
const UI_PRESETS=[{id:"bleu",name:"Bleu nuit",top:"#22305a",bottom:"#0c122a"},{id:"bleu-violet",name:"Bleu vers violet",top:"#2f4fb8",bottom:"#6a2fb0"},{id:"violet",name:"Violet profond",top:"#5b2a9e",bottom:"#1d0f40"},{id:"ocean",name:"Océan",top:"#0f7a9a",bottom:"#072536"},{id:"vert",name:"Forêt",top:"#1f6b4a",bottom:"#0a2418"},{id:"rouge",name:"Rubis",top:"#8a1f2b",bottom:"#2a0a10"},{id:"or",name:"Or ancien",top:"#8a6a1f",bottom:"#2a1d07"},{id:"aurore",name:"Aurore (rose vers violet)",top:"#d0566a",bottom:"#4a1a6b"},{id:"gris",name:"Ardoise",top:"#3a3f4d",bottom:"#15171e"}];
/* Réglages d'interface : ceux du jeu ; avant le chargement des données, ceux de la dernière partie (évite un flash bleu) */
let _uiC=null;
function uiSrc(){if(SYS&&SYS.ui)return SYS.ui;if(!_uiC){try{_uiC=JSON.parse(ls.get("rpgtheme")||"{}").ui||{}}catch(e){_uiC={}}}return _uiC}
function uiPreset(){const u=uiSrc();if(u.top&&u.bottom)return{top:u.top,bottom:u.bottom};return UI_PRESETS.find(p=>p.id===u.preset)||UI_PRESETS[0]}

/* Sauvegardes isolées par RPG : clé unique (Base > Clé de sauvegarde) */
function slotKey(n){return "rpgslot"+(SYS.gid||"x")+"_"+n}

/* Thème : couleur claire dérivée du préréglage (sélection, boutons tactiles, écran de chargement) et nom de la monnaie */
function lightOf(top){const c=top.replace("#","");const r=parseInt(c.substr(0,2),16)/255,g=parseInt(c.substr(2,2),16)/255,b=parseInt(c.substr(4,2),16)/255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0,sa=0;const l=.74;if(d){sa=Math.min(1,Math.max(.7,d/(1-Math.abs(2*((mx+mn)/2)-1))));if(mx===r)h=((g-b)/d)%6;else if(mx===g)h=(b-r)/d+2;else h=(r-g)/d+4;h*=60;if(h<0)h+=360}else sa=.0;const k=(n)=>(n+h/30)%12,a=sa*Math.min(l,1-l);const f=(n)=>l-a*Math.max(-1,Math.min(k(n)-3,9-k(n),1));const hx=x=>Math.round(x*255).toString(16).padStart(2,"0");return "#"+hx(f(0))+hx(f(8))+hx(f(4))}
function uiRgba(a){const c=uiLight().slice(1);return "rgba("+parseInt(c.substr(0,2),16)+","+parseInt(c.substr(2,2),16)+","+parseInt(c.substr(4,2),16)+","+a+")"}
function MONEY(){return (SYS&&SYS.money)||"po"}
function uiLight(){return UT().light}
/* ----- Thème complet : tout ce que le jeu dessine passe par UT() (couleurs de fenêtres, contours, boutons, barres PV / PM / XP) ----- */
const hx2=h=>{h=String(h||"#000000").replace("#","");if(h.length==3)h=h.replace(/./g,"$&$&");return[parseInt(h.substr(0,2),16)||0,parseInt(h.substr(2,2),16)||0,parseInt(h.substr(4,2),16)||0]};
const hexA=(h,a)=>{const c=hx2(h);return"rgba("+c[0]+","+c[1]+","+c[2]+","+a+")"};
const mixHex=(a,b,t)=>{const p=hx2(a),q=hx2(b);return"#"+p.map((v,i)=>clamp(Math.round(v+(q[i]-v)*t),0,255).toString(16).padStart(2,"0")).join("")};
let _utK=null,_utV=null;
function UT(){const u=uiSrc(),k=JSON.stringify(u);if(k===_utK&&_utV)return _utV;_utK=k;
 const p=uiPreset(),light=lightOf(p.top),ok=v=>/^#[0-9a-f]{6}$/i.test(v||"");
 return _utV={top:p.top,bottom:p.bottom,light,line:ok(u.line)?u.line:light,soft:mixHex(light,"#ffffff",.55),text:mixHex(light,"#ffffff",.85),deep:mixHex(p.bottom,"#000000",.45),
  hp:ok(u.hp)?u.hp:"#5cd05c",mp:ok(u.mp)?u.mp:"#4f8cff",xp:ok(u.xp)?u.xp:"#c9a227"}}
