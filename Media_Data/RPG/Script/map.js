'use strict';
/* ===== map.js — cartes (tuiles), événements, interpréteur de commandes ===== */
/* ---------- Cartes ---------- */
function loadMap(id,x,y,dir){M=MAPS[id];S.map=id;
 const mk=rows=>rows.map(r=>Array.from(r).map(c=>SYS.legend[c]||null));G0=mk(M.ground);GL=mapLayers(M).map(l=>({t:mk(l.rows),top:!!l.top})); /* plusieurs couches d'objets, dans l'ordre d'empilement */
 evs=M.events.map(e=>({...e,ox:0,oy:0,an:0,dr:Math.max(0,DIRN.indexOf(e.d||"down")),t:rnd(30,120)}));
 P={x,y,ox:0,oy:0,dir:dir||0,an:0};BAL=[];trailInit();bgm(M.bgm);bgs(M.bgs);initWeather();popup=M.nopop?null:{t:200,s:M.dn||M.name};encSteps=0}
/* couches d'objets : nouveau format (layers) ou ancien (objects) */
const mapLayers=m=>m.layers&&m.layers.length?m.layers:(m.objects?[{rows:m.objects}]:[]);
const solidAt=(x,y)=>{if(G0[y][x]&&G0[y][x][2])return true;for(const l of GL)if(l.t[y]&&l.t[y][x]&&l.t[y][x][2])return true;return false};
const cond=c=>!c||(arr(c.sw).every(k=>S.sw[k])&&arr(c.nsw).every(k=>!S.sw[k])&&(!c.item||S.inv[c.item]>0)&&(c.gold==null||S.gold>=c.gold)&&(c.pm==null||S.party.length>=c.pm)&&(!c.has||S.party.some(m=>m.id==c.has))&&(c.lvl==null||Math.max(...S.party.map(m=>m.lv))>=c.lvl)&&(!c.quest||qOn(c.quest))&&(!c.qdone||qFin(c.qdone)));
function pg(e){let r=null;for(const p of e.pages)if(cond(p.if))r=p;return r?{...e,...r}:null}
function pass(x,y,self){if(x<0||y<0||x>=M.w||y>=M.h)return false;if(solidAt(x,y))return false;
 for(const e of evs){if(e===self)continue;const p=pg(e);if(p&&p.s&&!p.thr&&e.x==x&&e.y==y)return false}
 return self===P||!(P.x==x&&P.y==y)}
function tile(t,dx,dy){const im=img("Tilesets/"+SYS.sheets[t[0]]);if(!ok(im))return;const w=im.naturalWidth,c=w<=384?8:16,q=w/c;g.drawImage(im,(t[1]%c)*q,(t[1]/c|0)*q,q,q,dx,dy,32,32)} /* tuiles de 48 px (SF_*, World_C) : découpe par feuille, dessin en 32 px */
function spr(s,dir,fr,px,py,k=1){const im=img("Characters/"+s[0]);if(!ok(im))return;const one=s[0].includes("$"),cw=im.naturalWidth/(one?3:12),ch=im.naturalHeight/(one?4:8),ix=one?0:(s[1]%4)*3,iy=one?0:(s[1]>>2)*4;
 g.drawImage(im,(ix+fr)*cw,(iy+dir)*ch,cw,ch,Math.round(px+16-cw*k/2),Math.round(py+32-ch*k),cw*k,ch*k)}
const frm=o=>(o.ox||o.oy)?[0,1,2,1][(o.an|0)%4]:1;
/* Cortège : les autres membres de l'équipe suivent le héros case par case */
let TR=[],FD=[],DUST=[];
function trailInit(){TR=Array.from({length:6},()=>({x:P.x,y:P.y}));FD=[P.dir,P.dir,P.dir,P.dir,P.dir];DUST=[]}
const dirOf=(dx,dy)=>{for(let d=0;d<4;d++)if(DX[d]==Math.sign(dx)&&DY[d]==Math.sign(dy))return d;return -1};
function shadow(px,py,rx=11){g.fillStyle="rgba(0,0,0,.28)";g.beginPath();g.ellipse(px+16,py+29,rx,rx*.36,0,0,7);g.fill()}
/* Image de fond de la carte (parallaxe / « sous-carte ») : M.par = {i:image, loop:0|1, sx,sy:défilement auto (px/s), f:suivi de la caméra 0..1} */
function drawPar(cx,cy){const p=M.par;if(!p||!p.i)return;const im=img("Parallaxes/"+p.i);if(!ok(im))return;const t=performance.now()/1000,f=p.f==null?.5:p.f,iw=im.naturalWidth,ih=im.naturalHeight;
 if(p.loop){const ox=(((cx*f+t*(p.sx||0))%iw)+iw)%iw,oy=(((cy*f+t*(p.sy||0))%ih)+ih)%ih;for(let y=-oy;y<VH;y+=ih)for(let x=-ox;x<VW;x+=iw)g.drawImage(im,Math.round(x),Math.round(y))}
 else{const s=Math.max(VW/iw,VH/ih)*1.15,dw=iw*s,dh=ih*s,mx=(dw-VW)/2,my=(dh-VH)/2,px=clamp(-cx*f*.2+(t*(p.sx||0))%mx,-mx,mx),py=clamp(-cy*f*.2+(t*(p.sy||0))%my,-my,my);g.drawImage(im,-mx+px,-my+py,dw,dh)}}
function drawMap(){g.fillStyle="#000";g.fillRect(0,0,VW,VH);const mw=M.w*32,mh=M.h*32;
 const cx=mw<=VW?-(VW-mw)/2:clamp((P.x+P.ox)*32+16-VW/2,0,mw-VW),cy=mh<=VH?-(VH-mh)/2:clamp((P.y+P.oy)*32+16-VH/2,0,mh-VH);drawPar(cx,cy);
 SC.x=(P.x+P.ox)*32+16-cx;SC.y=(P.y+P.oy)*32+16-cy;CAM.x=cx;CAM.y=cy;
 g.save();g.imageSmoothingEnabled=false;g.translate(-Math.round(cx),-Math.round(cy));
 const x0=Math.max(0,cx/32|0),x1=Math.min(M.w,x0+Math.ceil(VW/32)+2),y0=Math.max(0,cy/32|0),y1=Math.min(M.h,y0+Math.ceil(VH/32)+2);
 const lay=L=>{for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++)if(L[j]&&L[j][i])tile(L[j][i],i*32,j*32)};const evAt=Math.min(M.evAt==null?GL.length:M.evAt,GL.length); /* couches sous les personnages : indices < evAt (sauf « au-dessus ») */
 lay(G0);GL.forEach((l,i)=>{if(!(l.top||i>=evAt))lay(l.t)});
 const o=[];for(const e of evs){const p=pg(e);if(p&&p.s)o.push([e.y+e.oy,()=>{const ch=p.s[0][0]!="!";if(ch)shadow((e.x+e.ox)*32,(e.y+e.oy)*32,p.s[0].includes("$")?18:11);spr(p.s,e.dr,p.f!=null?p.f:frm(e),(e.x+e.ox)*32,(e.y+e.oy)*32)}])}
 const t=(P.ox||P.oy)?1-(Math.abs(P.ox)+Math.abs(P.oy)):1;
 if(CFG.follow)for(let i=1;i<S.party.length&&i<TR.length-1;i++){const a=TR[i+1],b=TR[i],mv=a.x!=b.x||a.y!=b.y;
  const fx=a.x+(b.x-a.x)*t,fy=a.y+(b.y-a.y)*t,dd=dirOf(b.x-a.x,b.y-a.y);if(dd>=0&&t<1)FD[i]=dd;
  const mvg=(P.ox||P.oy)&&mv;o.push([fy+.01-.001*i,()=>{shadow(fx*32,fy*32);spr(DB.actors[S.party[i].id].ch,FD[i],mvg?[0,1,2,1][(P.an|0)%4]:1,fx*32,fy*32)}])}
 o.push([P.y+P.oy+.01,()=>{shadow((P.x+P.ox)*32,(P.y+P.oy)*32);spr(DB.actors[S.party[0].id].ch,P.dir,frm(P),(P.x+P.ox)*32,(P.y+P.oy)*32)}]);
 o.sort((a,b)=>a[0]-b[0]).forEach(a=>a[1]());GL.forEach((l,i)=>{if(l.top||i>=evAt)lay(l.t)}); /* couches « au-dessus des personnages » */
 drawBalloons();
 for(let i=DUST.length-1;i>=0;i--){const d=DUST[i];d.x+=d.vx;d.y+=d.vy;d.l--;if(d.l<=0){DUST.splice(i,1);continue}g.fillStyle="rgba(225,212,185,"+(d.l/26*.55)+")";g.beginPath();g.arc(d.x,d.y,d.r*(1.4-d.l/26*.6),0,7);g.fill()}
 g.restore()}

/* Ballons (émoticônes) : System/Balloon.png = 8 images × 10 lignes de 32 px. Au-dessus du joueur ou d'un événement. */
const BALN=1000;
function drawBalloons(){if(!BAL.length)return;const im=img("System/Balloon");const now=performance.now();BAL=BAL.filter(q=>now-q.t0<BALN);if(!ok(im))return;
 for(const q of BAL){const el=now-q.t0,fr=el<420?Math.floor(el/70):el<880?6:7,o=q.o;let ch=32;
  const sp=o===P?DB.actors[S.party[0].id].ch:(()=>{const p=pg(o);return p&&p.s})();
  if(sp){const si=img("Characters/"+sp[0]);if(ok(si))ch=si.naturalHeight/(sp[0].includes("$")?4:8)}
  const px=(o.x+(o.ox||0))*32,py=(o.y+(o.oy||0))*32+32-ch-30;g.drawImage(im,fr*32,q.ty*32,32,32,Math.round(px),Math.round(py),32,32)}}
/* ---------- Boucle carte ---------- */
/* Toujours courir : la touche Courir inverse alors le comportement (comme dans RPG Maker) */
const dashing=()=>CFG.always?!cur.dash:!!cur.dash;
function updMap(){
 for(const e of evs){const p=pg(e);if(e.ox||e.oy){e.ox=toward(e.ox,.08);e.oy=toward(e.oy,.08);e.an+=.12}
  else if(p&&p.wander&&--e.t<=0){if(p.wm=="path"&&p.rt&&p.rt.length){pathStep(e,p);continue}e.t=rnd(50,160);const d=rnd(0,3),nx=e.x+DX[d],ny=e.y+DY[d];e.dr=d;if(pass(nx,ny,e)){e.x=nx;e.y=ny;e.ox=-DX[d];e.oy=-DY[d]}}}
 if(P.ox||P.oy){const sp=dashing()?.2:.125;P.ox=toward(P.ox,sp);P.oy=toward(P.oy,sp);P.an+=sp*1.6;if(!P.ox&&!P.oy)arrive();return}
 for(const e of evs){const p=pg(e);if(p&&p.tr=="auto"){runEv(p);return}}
 if(eat("menu")|eat("cancel")){act(fieldMenu);return}
 if(eat("ok")){const n=nearEv();if(n){P.dir=n.d;if(n.e.x!=P.x||n.e.y!=P.y)n.e.dr=OPP[n.d];runEv(n.p)}return}
 let d=-1;if(cur.down)d=0;if(cur.left)d=1;if(cur.right)d=2;if(cur.up)d=3;if(d<0)return;
 P.dir=d;const nx=P.x+DX[d],ny=P.y+DY[d];
 if(pass(nx,ny,P)){P.x=nx;P.y=ny;P.ox=-DX[d];P.oy=-DY[d];TR.unshift({x:nx,y:ny});TR.length=6;
  if(dashing()&&CFG.fx)for(let q=0;q<2;q++)DUST.push({x:(nx-DX[d])*32+16+rnd(-5,5),y:(ny-DY[d])*32+28,vx:-DX[d]*.25+(Math.random()-.5)*.5,vy:-.3-Math.random()*.4,r:2+Math.random()*2,l:26})}
 else for(const e of evs){const p=pg(e);if(p&&p.tr=="touch"&&e.x==nx&&e.y==ny){runEv(p);return}}}
/* Chemin prédéfini : p.rt = [[x,y,dir],…] (une flèche par case). L'événement suit les flèches ; au bout de la ligne il fait demi-tour en remontant les flèches ; hors chemin il rejoint la case la plus proche. */
function pathStep(e,p){e.t=p.wt>0?p.wt:rnd(28,60);const R=p.rt,at=(x,y)=>R.find(q=>q[0]==x&&q[1]==y);let q=at(e.x,e.y),d=-1;
 if(!q){let b=null,bd=1e9;for(const r of R){const dd=Math.abs(r[0]-e.x)+Math.abs(r[1]-e.y);if(dd<bd){bd=dd;b=r}}
  if(b){const dx=b[0]-e.x,dy=b[1]-e.y;d=Math.abs(dx)>=Math.abs(dy)?(dx<0?1:2):(dy<0?3:0);if(!pass(e.x+DX[d],e.y+DY[d],e))d=Math.abs(dx)>=Math.abs(dy)?(dy<0?3:0):(dx<0?1:2)}}
 else{
  if(!e.rv){const nx=e.x+DX[q[2]],ny=e.y+DY[q[2]];if(at(nx,ny))d=q[2];else e.rv=1}
  if(e.rv){const pr=R.find(r=>r[0]+DX[r[2]]==e.x&&r[1]+DY[r[2]]==e.y);if(pr)d=dirOf(pr[0]-e.x,pr[1]-e.y);else{e.rv=0;const nx=e.x+DX[q[2]],ny=e.y+DY[q[2]];if(at(nx,ny))d=q[2]}}}
 if(d<0)return;e.dr=d;const nx=e.x+DX[d],ny=e.y+DY[d];if(pass(nx,ny,e)){e.x=nx;e.y=ny;e.ox=-DX[d];e.oy=-DY[d]}}
function arrive(){const dm=[G0[P.y]&&G0[P.y][P.x],...GL.map(l=>l.t[P.y]&&l.t[P.y][P.x])].reduce((a,t)=>a+((t&&t[3])|0),0);if(dm){for(const m of S.party)if(m.hp>0)m.hp=Math.max(1,m.hp-dm);se(SFX("damage"))} /* tuile à dégâts : légende [feuille,n°,bloque,dégâts] */
 for(const e of evs){const p=pg(e);if(p&&p.tr=="touch"&&e.x==P.x&&e.y==P.y){runEv(p);return}}
 if(M.enc&&++encSteps>(M.enc.min==null?5:M.enc.min)&&rnd(1,M.enc.r)==1){encSteps=0;act(async()=>{await battle(M.enc.t[rnd(0,M.enc.t.length-1)])})}}
let CURE=null,BAL=[];
const runEv=p=>{CURE=evs.find(e=>e.pages===p.pages)||null;return act(()=>run(p.c||[]))};

/* ---------- Interpréteur d’événements ---------- */
async function run(cmds){for(const c of cmds)if(await exec(c)==="stop")return"stop"}
async function exec(c){const[op,a,b,d]=c;
 switch(op){
  case"say":await say(a,b,d);break;
  case"ask":{const i=await pick({items:a,x:W-250,y:H-150-a.length*30-36,w:230,cancel:false});await run(b[i]||[]);break}
  case"sw":S.sw[a]=b!==false;break;
  case"xp":{const up=[];for(const m of S.party){if(b&&m.id!=b)continue;const l0=m.lv;m.exp+=a;while(m.lv<30&&m.exp>=cum(m.lv+1)){m.lv++;m.hp=Math.min(st(m,"hp"),m.hp+DB.actors[m.id].g.hp);m.mp=Math.min(st(m,"mp"),m.mp+DB.actors[m.id].g.mp)}if(m.lv>l0)up.push(nm(m)+" passe au niveau "+m.lv+" !")}se(SFX("levelup"));await say("","Gain d’expérience : "+a+" EXP."+(up.length?"\n"+up.join("\n"):""));break}
  case"openmenu":await fieldMenu(a);break;
  case"qstart":{const q=QS()[a];if(q&&!qOn(a)){qS()[a]=1;se(SFX("item"));toast("Nouvelle quête : "+q.n)}break}
  case"qstep":{const q=QS()[a];if(q){const key=a+":"+b;if(d===0)delete qD()[key];else{qD()[key]=1;if(!qOn(a))qS()[a]=1}se(SFX("item"));toast("Quête mise à jour : "+q.n)}break}
  case"qdone":{const q=QS()[a];if(q){qS()[a]=2;se(SFX("levelup"));toast("Quête terminée : "+q.n)}break}
  case"qreset":{if(QS()[a]){delete qS()[a];for(const k in qD())if(k.startsWith(a+":"))delete qD()[k]}break}
  case"menu":S.mh=S.mh||{};S.mh[a]=!b;break;
  case"gold":S.gold+=a;se(SFX("coin"));await say("",(a>0?"Vous recevez ":"Vous perdez ")+Math.abs(a)+" "+MONEY()+".");break;
  case"item":addItem(a,b||1);se(SFX("item"));await say("","Vous obtenez : "+DB.items[a].n+(b>1?" ×"+b:"")+" !");break;
  case"heal":for(const m of S.party){m.hp=st(m,"hp");m.mp=st(m,"mp");m.psn=0}break;
  case"tp":await tp(a,b,d,c[4]);break;
  case"battle":await battle(a,b||{});break;
  case"shop":await shop(a);break;
  case"if":await run(cond(a)?b:(d||[]));break;
  case"join":if(S.party.length<4){const l=Math.max(...S.party.map(m=>m.lv));S.party.push(mkActor(a,l));me("Item");await say("",DB.actors[a].n+" rejoint l’équipe !")}break;
  case"leave":await leave(a);break;case"bgm":bgm(a);break;case"me":me(a);break;case"se":se(a);break;case"wait":await sleep(a);break;case"fade":await fadeTo(a,500);break;
  case"shake":FX.shake=a||8;break;case"flash":FX.flash=20;break;case"weather":M.weather=a;initWeather();break;
  case"ending":{const E=SYS.end||{};await fadeTo(1,1200);if(E.me)me(E.me);endT=1;await sleep(E.dur||4500);endT=0;await fadeTo(0,800);break}
  case"balloon":{const o=a==="player"?P:a==="this"?CURE:evs[(a|0)-1];if(o){BAL=BAL.filter(q=>q.o!==o);BAL.push({o,ty:clamp(b|0,0,9),t0:performance.now()});if(d!==0)await sleep(1000)}break}
  case"savemenu":await saveMenu(grab());break}}
async function tp(m,x,y,d){se(SFX("teleport"));await fadeTo(1,250);loadMap(m,x,y,d);await sleep(60);await fadeTo(0,250)}


/* Retirer un héros de l’équipe (ballon optionnel au-dessus du joueur) */
async function leave(id){const m=S.party.find(x=>x.id==id);if(!m||S.party.length<2)return;
 S.party=S.party.filter(x=>x!==m);se(SFX("cancel"));await say("",nm(m)+" quitte l’équipe.")}
/* Événement interactif le plus proche (priorité à celui qu'on regarde) */
function nearEv(){for(const k of[0,1,2,3,4]){const d=k?k-1:P.dir,nx=P.x+DX[d],ny=P.y+DY[d];
 for(const e of evs){const p=pg(e);if(p&&p.tr=="action"&&((e.x==nx&&e.y==ny)||(p.thr&&e.x==P.x&&e.y==P.y)))return{e,p,d}}}return null}
/* Interface carte : bulle d'interaction, stick virtuel, boutons Interagir / Menu */
const hintKey=()=>padMode?padName(CFG.pad.ok[0]):touchMode?"!":keyName(CFG.keys.ok[0]);
function drawHUD(){if(scene!="map"||busy||modals.length||!M)return;const n=nearEv(),z=CFG.tsize/100,tc=touchMode&&!padMode;
 if(n){const bx=n.e.x*32+16-CAM.x,by=n.e.y*32-CAM.y-(n.p.s?26:6),t=hintKey(),w=Math.max(26,t.length*11+16);
  g.save();g.globalAlpha=.55+.25*Math.sin(performance.now()/180);rr(bx-w/2,by-14,w,24,12);g.fillStyle=hexA(UT().deep,.92);g.fill();g.strokeStyle=UT().line;g.lineWidth=2;g.stroke();g.restore();tx(t,bx,by-11,"#fff",15,"center")}
 if(!tc)return;
 btn(VW-SAFE.r-62*z-10,SAFE.t+10,62*z,46*z,"☰","menu",{sq:1,sz:22});
 if(n)btn(VW-SAFE.r-150*z-14,VH-SAFE.b-76*z-16,150*z,56*z,"Interagir","ok",{sq:1});
 if(stick){const R=48*z,dx=stick.x-stick.ox,dy=stick.y-stick.oy,d=Math.min(Math.hypot(dx,dy),R)||1,a=Math.atan2(dy,dx);
  g.save();g.globalAlpha=.35;g.fillStyle=UT().soft;g.beginPath();g.arc(stick.ox,stick.oy,R,0,7);g.fill();g.globalAlpha=.85;g.fillStyle=uiLight();g.beginPath();g.arc(stick.ox+Math.cos(a)*d,stick.oy+Math.sin(a)*d,R*.45,0,7);g.fill();g.restore()}}
