/* Éditeur de cartes : dessin (crayon, remplissage, gomme), événements, départ, propriétés, palette. Souris + tactile. */
const TS=32,M={id:null,tool:'pen',li:0,ch:'g',undo:[],z:1,hide:{}};
/* li : -1 = sol, 0..n-1 = couches d'objets (0 = « Couche objet 1 », la plus basse). Les couches d'objets sont empilées dans l'ordre. */
const cur=()=>P.maps[M.id];
const lrows=(m,li)=>li<0?m.ground:(m.layers[li]||m.layers[0]).rows,lname=(m,li)=>li<0?'Sol':(m.layers[li]||{}).n;
const clampLi=m=>{if(M.li>=m.layers.length)M.li=m.layers.length-1;if(M.li<-2)M.li=-2};
const allRows=m=>[m.ground,...m.layers.map(l=>l.rows)];
/* découpe d'une feuille : 8 colonnes si largeur ≤ 384, sinon 16 (256→32 px, 384→48 px, 512→32 px, 768→48 px) ; dessinée en 32 px */
const sheetCols=w=>w<=384?8:16;
function tile(g,t,x,y){if(!t)return;const im=P.img('Graphics/Tilesets/'+P.sys.sheets[t[0]]);if(!im)return;const c=sheetCols(im.naturalWidth),s=im.naturalWidth/c;g.drawImage(im,(t[1]%c)*s,(t[1]/c|0)*s,s,s,x,y,TS,TS)}
/* sprite d'événement, exactement comme Script/map.js du jeu : ombre (sauf feuille « ! »), feuille « $ » = 1 personnage, direction de l'événement */
const DIRN=['down','left','right','up'];
function spr(g,s,f,x,y,dir){const im=P.img('Graphics/Characters/'+s[0]);if(!im)return;const one=s[0].includes('$'),cw=im.naturalWidth/(one?3:12),ch=im.naturalHeight/(one?4:8),ix=one?0:((s[1]|0)%4)*3,iy=one?0:((s[1]|0)>>2)*4,d=Math.max(0,DIRN.indexOf(dir||'down'));
 if(s[0][0]!=='!'){const rx=one?18:11;g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(x+16,y+29,rx,rx*.36,0,0,7);g.fill()}
 g.drawImage(im,(ix+(f??1))*cw,(iy+d)*ch,cw,ch,Math.round(x+16-cw/2),Math.round(y+32-ch),cw,ch)}
/* dessin d'une carte entière dans g : o.dim = couche active seule en pleine intensité, o.hide = couches masquées, o.ev = événements */
function drawTiles(g,m,o={}){
 const w=m.ground[0].length,hh=m.ground.length,rowsDraw=(L,a)=>{g.globalAlpha=a;L.forEach((row,y)=>[...row].forEach((c,x)=>tile(g,P.sys.legend[c],x*TS,y*TS)));g.globalAlpha=1};
 if(!(m.par&&m.par.i)){g.fillStyle='#000';g.fillRect(0,0,w*TS,hh*TS)}
 if(m.par&&m.par.i){const im=P.img('Graphics/Parallaxes/'+m.par.i),gp=$('cv').parentElement;if(gp){if(im&&im.naturalWidth){gp.style.backgroundImage='linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)),url('+im.src+')';gp.style.backgroundSize='auto,'+im.naturalWidth+'px '+im.naturalHeight+'px';gp.style.backgroundRepeat='repeat';gp.style.backgroundAttachment='local'}}}
 const al=li=>o.dim&&M.li!==li?.4:1;
 if(!(o.hide&&o.hide.g))rowsDraw(m.ground,al(-1));
 const evAt=m.evAt==null?m.layers.length:Math.min(m.evAt,m.layers.length);m.layers.forEach((l,i)=>{if(!(l.top||i>=evAt)&&!(o.hide&&o.hide[i]))rowsDraw(l.rows,al(i))});
 return()=>m.layers.forEach((l,i)=>{if((l.top||i>=evAt)&&!(o.hide&&o.hide[i]))rowsDraw(l.rows,al(i))}); // couches « au-dessus des personnages » : à dessiner après les événements
}
const routeColor='#ffd23a';
function drawRoute(g,rt,alpha=1,sel){if(!rt||!rt.length)return;g.save();g.globalAlpha=alpha;
 for(const[x,y,d]of rt){const cx=x*TS+16,cy=y*TS+16,ang=[Math.PI/2,Math.PI,0,-Math.PI/2][d];
  g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.arc(cx,cy,12,0,7);g.fill();g.fillStyle=routeColor;g.strokeStyle='#000';g.lineWidth=2;
  g.save();g.translate(cx,cy);g.rotate(ang);g.beginPath();g.moveTo(9,0);g.lineTo(-5,-8);g.lineTo(-2,0);g.lineTo(-5,8);g.closePath();g.stroke();g.fill();g.restore()}
 g.restore()}
function draw(){
 const m=cur(),cv=$('cv'),g=cv.getContext('2d');if(!m){cv.width=cv.height=1;return}
 clampLi(m);const w=m.ground[0].length,hh=m.ground.length;cv.width=w*TS;cv.height=hh*TS;cv.style.width=w*TS*M.z+'px';cv.style.height=hh*TS*M.z+'px';
 const top=drawTiles(g,m,{dim:M.dimOn,hide:M.hide});
 const evPage=ev=>{const base=ev.pages.filter(p=>!p.if||!Object.keys(p.if).length);return base.length?base[base.length-1]:null}; // page affichée au début de la partie (aucune condition remplie)
 (M.hide.e?[]:(m.events||[])).forEach((ev,i)=>{const x=ev.x*TS,y=ev.y*TS,p=M.pv===false?ev.pages.find(p=>p.s):evPage(ev),vis=p&&p.s;
  if(vis)spr(g,p.s,p.f,x,y,ev.d);
  if(M.pv===false||!vis){g.fillStyle='rgba(60,140,255,.25)';g.fillRect(x+1,y+1,TS-2,TS-2);g.strokeStyle='#4af';g.lineWidth=2;g.strokeRect(x+1,y+1,TS-2,TS-2);g.fillStyle='#fff';g.font='10px Seg,sans-serif';g.fillText(i+1,x+3,y+11);}
  else{g.fillStyle='rgba(20,60,160,.85)';g.fillRect(x,y,12,10);g.fillStyle='#fff';g.font='9px Seg,sans-serif';g.fillText(i+1,x+2,y+8);}});
 top();
 g.strokeStyle='rgba(150,150,150,.8)';g.lineWidth=1;g.beginPath();
 for(let x=0;x<=w;x++){g.moveTo(x*TS+.5,0);g.lineTo(x*TS+.5,hh*TS)}for(let y=0;y<=hh;y++){g.moveTo(0,y*TS+.5);g.lineTo(w*TS,y*TS+.5)}g.stroke();
 if(!M.hide.e)for(const ev of m.events||[])for(const p of ev.pages)if(p.wander&&p.wm==='path')drawRoute(g,p.rt,.55); // chemins prédéfinis des événements
 const s=P.sys.start;if(s.map===M.id&&(M.li===-2||M.tool==='start')){g.fillStyle='rgba(255,221,51,.28)';g.fillRect(s.x*TS+1,s.y*TS+1,TS-2,TS-2);g.strokeStyle='#fd3';g.lineWidth=2;g.strokeRect(s.x*TS+1,s.y*TS+1,TS-2,TS-2);g.fillStyle='#fd3';g.font='bold 20px Seg,sans-serif';g.fillText('\u2605',s.x*TS+8,s.y*TS+24)} // le joueur n'apparaît que sur la couche spéciale (ou avec l'outil Départ) ; ses réglages sont dans Propriétés
 if(M.rs){const[a,b]=M.rs,[c,d]=M.re||M.rs;g.strokeStyle='#ff0';g.lineWidth=2;g.strokeRect(Math.min(a,c)*TS+1,Math.min(b,d)*TS+1,(Math.abs(a-c)+1)*TS-2,(Math.abs(b-d)+1)*TS-2)}
}
const RO=()=>{if(!document.body.classList.contains('ro'))return false;P.say&&P.say(' Lecture seule : cliquez sur le cadenas pour modifier');return true};
/* ================= Palette : liste des RÉCENTS =================
   Chaque récent = {s:feuille, w, h, cells:[{x,y,n}], b:0/1 (bloquant), d:dégâts par pas}. Gardés dans le navigateur (localStorage), indépendants du projet.
   Trois sortes, avec une icône chacune :  simple (1 tuile),  groupe (2 à 6 tuiles),  grand (7 tuiles et plus). */
const REC_KEY='rpged_recent',REC_MAX=80;
const recKind=r=>r.cells.length<2?'s':r.cells.length<7?'g':'b';
const KIND={s:['','Simple'],g:['','Groupe'],b:['','Grand']};
const recSig=r=>r.s+'|'+(r.b?1:0)+'|'+(r.d|0)+'|'+r.cells.map(c=>c.x+','+c.y+','+c.n).join(';');
function recSave(){try{localStorage.setItem(REC_KEY,JSON.stringify(M.rec))}catch{}}
function recLoad(){let a=null;try{a=JSON.parse(localStorage.getItem(REC_KEY)||'null')}catch{}return Array.isArray(a)?a.filter(r=>r&&r.s&&Array.isArray(r.cells)&&r.cells.length):null}
function recAdd(r){M.rec=M.rec||[];const sg=recSig(r),i=M.rec.findIndex(x=>recSig(x)===sg);if(i>=0)M.rec.splice(i,1);M.rec.unshift(r);if(M.rec.length>REC_MAX)M.rec.length=REC_MAX;recSave();return r}
/* tuiles déjà posées sur la carte courante (les plus utilisées d'abord) -> récents « simples » */
function recFromMap(max=40){const m=cur(),n={};if(!m)return 0;
 for(const L of allRows(m))for(const row of L)for(const c of row)if(c!=='.'&&P.sys.legend[c])n[c]=(n[c]||0)+1;
 const ks=Object.keys(n).sort((a,b)=>n[b]-n[a]).slice(0,max).reverse();let k=0;
 for(const c of ks){const t=P.sys.legend[c],s=P.sys.sheets[t[0]];if(!s)continue;recAdd({s,w:1,h:1,cells:[{x:0,y:0,n:t[1]}],b:t[2]?1:0,d:t[3]|0});k++}return k}
function recInit(){M.rec=recLoad();if(!M.rec){M.rec=[];recFromMap(24)}M.rid=null}
/* clé de légende (caractère) d'une tuile avec le bon réglage bloquant / dégâts. Une entrée existante n'est JAMAIS modifiée (les cartes déjà dessinées gardent leur comportement). */
function legKey(sheet,n,b,d){
 const Lg=P.sys.legend;let si=P.sys.sheets.indexOf(sheet);if(si<0)si=P.sys.sheets.push(sheet)-1;d=d|0;
 let k=Object.keys(Lg).find(k=>Lg[k][0]===si&&Lg[k][1]===n&&!!Lg[k][2]===!!b&&(Lg[k][3]|0)===d);
 if(!k){let cp=0x3a0;while(Lg[String.fromCharCode(cp)])cp++;k=String.fromCharCode(cp);Lg[k]=d?[si,n,b?1:0,d]:b?[si,n,1]:[si,n]}
 return k}
/* dessine un récent dans un canvas carré (cases réduites pour tenir) ; badge = icône de la sorte */
function drawRec(cv,r,badge){const z=cv.width,g=cv.getContext('2d');g.clearRect(0,0,z,z);g.fillStyle='#000';g.fillRect(0,0,z,z);
 const im=P.img('Graphics/Tilesets/'+r.s);
 if(im){const cols=sheetCols(im.naturalWidth),sz=im.naturalWidth/cols,cs=Math.max(3,Math.floor((z-4)/Math.max(r.w,r.h))),ox=Math.floor((z-cs*r.w)/2),oy=Math.floor((z-cs*r.h)/2);g.imageSmoothingEnabled=false;
  for(const c of r.cells)g.drawImage(im,(c.n%cols)*sz,(c.n/cols|0)*sz,sz,sz,ox+c.x*cs,oy+c.y*cs,cs,cs)}
 if(r.b){g.strokeStyle='#f33';g.lineWidth=3;g.strokeRect(1.5,1.5,z-3,z-3)}
 if(badge){g.font=(z>60?'20px':'12px')+' sans-serif';g.textBaseline='bottom';g.fillStyle='rgba(0,0,0,.65)';g.fillRect(z-(z>60?26:15),z-(z>60?26:15),z>60?26:15,z>60?26:15);g.fillStyle='#fff';g.fillText(KIND[recKind(r)][0],z-(z>60?24:14),z-1);
  if(r.d){g.font='bold 11px Seg,sans-serif';g.textBaseline='top';g.fillStyle='#fa0';g.fillText(''+r.d,2,2)}}}
const recInfo=r=>KIND[recKind(r)][1]+' '+r.w+'×'+r.h+' — '+(r.b?'bloquant':'traversable')+(r.d?' —  '+r.d+' dégâts/pas':'');
/* utiliser un récent comme pinceau (le remonte en tête de liste) */
function recUse(r){
 const n0=Object.keys(P.sys.legend).length+P.sys.sheets.length,keys=r.cells.map(c=>legKey(r.s,c.n,r.b,r.d));
 if(r.cells.length===1){M.stamp=null;M.ch=keys[0]}else{M.stamp={w:r.w,h:r.h,cells:r.cells.map((c,i)=>[c.x,c.y,keys[i]])};M.ch=keys[0]}
 M.rid=recSig(r);if(M.rec[0]!==r){M.rec=M.rec.filter(x=>x!==r);M.rec.unshift(r)}recSave();
 if(Object.keys(P.sys.legend).length+P.sys.sheets.length!==n0)P.touch()}
/* MENU de la sélection : solidité (traversable / bloquant), dégâts, puis  Valider */
function recProps(r,ok,cancel){
 let b=r.b?1:0,dm=r.d|0;const d=h('dialog',{class:'pp free'}),close=()=>{d.close();d.remove()};
 const pv=h('canvas',{width:96,height:96,class:'pv'}),dr=()=>drawRec(pv,{...r,b,d:dm},true);
 const bP=h('button',{onclick:()=>{b=0;upd()}},' Traversable'),bB=h('button',{onclick:()=>{b=1;upd()}},' Bloquant');
 const amt=h('input',{type:'number',min:1,step:1,class:'num',value:dm||5,oninput:e=>{dm=Math.max(1,Math.round(+e.target.value)||1);upd()}});
 const chk=h('input',{type:'checkbox',checked:dm>0,onchange:e=>{dm=e.target.checked?Math.max(1,Math.round(+amt.value)||5):0;upd()}});
 const upd=()=>{bP.classList.toggle('on',!b);bB.classList.toggle('on',!!b);amt.disabled=!dm;dr()};
 d.append(h('div',{class:'row'},h('b',{},'Propriétés de la sélection')),
  h('div',{class:'row'},pv,h('div',{},h('div',{},KIND[recKind(r)][0]+' '+KIND[recKind(r)][1]+' — '+r.w+'×'+r.h+' ('+r.cells.length+' tuile'+(r.cells.length>1?'s':'')+')'),h('small',{},r.s))),
  h('div',{class:'row'},h('span',{},'Solidité'),bP,bB),
  h('div',{class:'row'},h('label',{},chk,'  Fait des dégâts à chaque pas : '),amt,h('span',{},'PV')),
  h('div',{class:'row'},h('button',{class:'on',onclick:()=>{r.b=b;r.d=dm;close();ok(r)}},' Valider'),h('button',{onclick:()=>{close();cancel&&cancel()}},'Annuler')));
 document.body.append(d);d.showModal();upd();setTimeout(dr,300)}
/* Choisir des tuiles : toucher une tuile, ou glisser un rectangle -> le menu de solidité s'ouvre */
function tilePicker(){
 const d=$('dlg'),sheets=P.list('Graphics/Tilesets/','.png');let sn=M.ps&&sheets.includes(M.ps)?M.ps:(P.sys.sheets[0]||sheets[0]),a=null,b=null,dn=false;
 const cv=h('canvas'),geo=()=>{const c=sheetCols(cv.width);return{c,s:cv.width/c}};
 const show=()=>{const im=P.img('Graphics/Tilesets/'+sn);if(!im){cv.width=cv.height=1;return}cv.width=im.naturalWidth;cv.height=im.naturalHeight;const g=cv.getContext('2d'),{c,s}=geo();g.drawImage(im,0,0);g.strokeStyle='rgba(255,255,255,.18)';g.lineWidth=1;g.beginPath();for(let k=1;k<c;k++){g.moveTo(k*s+.5,0);g.lineTo(k*s+.5,cv.height)}for(let k=1;k<cv.height/s;k++){g.moveTo(0,k*s+.5);g.lineTo(cv.width,k*s+.5)}g.stroke();
  if(a){const x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]),y0=Math.min(a[1],b[1]),y1=Math.max(a[1],b[1]);g.strokeStyle='#fd3';g.lineWidth=3;g.strokeRect(x0*s+1,y0*s+1,(x1-x0+1)*s-2,(y1-y0+1)*s-2)}};
 const cell=e=>{const r=cv.getBoundingClientRect(),{c,s}=geo();return[Math.max(0,Math.min(c-1,Math.floor((e.clientX-r.left)*cv.width/r.width/s))),Math.max(0,Math.min(Math.ceil(cv.height/s)-1,Math.floor((e.clientY-r.top)*cv.height/r.height/s)))]};
 /* tuiles entièrement transparentes ignorées (évite de poser des cases vides bloquantes) */
 const filled=(x,y)=>{const im=P.img('Graphics/Tilesets/'+sn);if(!im)return true;const{c,s}=geo(),t=document.createElement('canvas');t.width=t.height=Math.round(s);
  try{const g=t.getContext('2d');g.drawImage(im,x*s,y*s,s,s,0,0,t.width,t.height);const px=g.getImageData(0,0,t.width,t.height).data;for(let i=3;i<px.length;i+=4)if(px[i]>8)return true;return false}catch{return true}};
 const finish=()=>{if(!a)return;const{c}=geo(),x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]),y0=Math.min(a[1],b[1]),y1=Math.max(a[1],b[1]);let cells=[];
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if((x0===x1&&y0===y1)||filled(x,y))cells.push({x,y,n:y*c+x});
  a=b=null;show();if(!cells.length)return P.say('Sélection vide (tuiles transparentes)');
  const mx=Math.min(...cells.map(q=>q.x)),my=Math.min(...cells.map(q=>q.y));cells=cells.map(q=>({x:q.x-mx,y:q.y-my,n:q.n}));
  const r={s:sn,w:Math.max(...cells.map(q=>q.x))+1,h:Math.max(...cells.map(q=>q.y))+1,cells,b:M.lb?1:0,d:0};
  recProps(r,v=>{M.lb=v.b;recUse(recAdd(v));d.close();pal();draw()})};
 /* Sélection comme la planche des événements : TOUCHER une tuile = elle est choisie tout de suite (la planche défile au doigt / à la molette). Rectangle : case cochée, ou Maj + glisser à la souris. */
 let selOn=false,tap=null;const chk=h('input',{type:'checkbox',onchange:e=>{selOn=e.target.checked;cv.style.touchAction=selOn?'none':'auto';cv.style.cursor=selOn?'crosshair':'';a=b=null;show()}});
 cv.style.touchAction='auto';
 cv.onpointerdown=e=>{if(selOn||e.shiftKey){e.preventDefault();cv.setPointerCapture(e.pointerId);dn=true;a=b=cell(e);show();return}tap={x:e.clientX,y:e.clientY,id:e.pointerId}};
 cv.onpointermove=e=>{if(dn){b=cell(e);show()}else if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>8)tap=null};
 cv.onpointerup=e=>{if(dn){dn=false;finish();return}if(tap&&tap.id===e.pointerId){tap=null;a=b=cell(e);show();finish()}};
 cv.onpointercancel=()=>{dn=false;tap=null;a=b=null;show()};
 d.onclose=()=>{P.hook=null};P.hook=show;
 d.replaceChildren(h('h3',{},'Choisir des tuiles'),h('div',{class:'row'},sel(sheets,sn,v=>{sn=v;M.ps=v;a=b=null;show()}),h('button',{onclick:()=>d.close()},'Fermer')),
  h('label',{class:'row selchk'},chk,h('b',{},' Mode rectangle'),h('small',{},'décoché : toucher = choisir une tuile, glisser = faire défiler')),h('small',{},'Touchez une tuile pour la choisir (ou cochez « Mode rectangle » / Maj + glisser pour un groupe) : un menu règle ensuite la solidité et les dégâts.'),h('div',{class:'sheet'},cv));
 show();d.showModal()}
function pal(){
 const box=$('pal'),fl=M.rf||'all',L=(M.rec||[]).filter(r=>fl==='all'||recKind(r)===fl),cr=(M.rec||[]).find(r=>recSig(r)===M.rid);
 const grid=h('div',{class:'rcgrid'});
 const none=h('button',{class:M.ch==='.'&&!M.stamp?'on':'',title:'Vide : efface (calque objets)',onclick:()=>{M.ch='.';M.stamp=null;M.rid=null;pal()}},h('span',{class:'vd'},'vide'));grid.append(none);
 for(const r of L){const cv=h('canvas',{width:40,height:40});drawRec(cv,r,true);grid.append(h('button',{class:recSig(r)===M.rid?'on':'',title:recInfo(r),onclick:()=>{recUse(r);pal();draw()}},cv))}
 fillBox(box,h('div',{class:'row'},h('b',{},' Récents ('+(M.rec||[]).length+')'),h('button',{class:'on',title:'Choisir des tuiles dans une planche',onclick:tilePicker},' Tuiles…'),h('button',{title:'Ajouter les tuiles déjà utilisées sur cette carte',onclick:()=>{const n=recFromMap();P.say(n+' tuile(s) de la carte ajoutée(s) aux récents');pal()}},' De la carte')),
  h('div',{class:'row'},...[['all','Tous'],['s',' Simples'],['g',' Groupes'],['b',' Grands']].map(([k,l])=>h('button',{class:fl===k?'on':'',onclick:()=>{M.rf=k;pal()}},l))),
  cr&&h('div',{class:'row'},h('small',{},recInfo(cr)),h('button',{title:'Régler la solidité et les dégâts',onclick:()=>{if(RO())return;recProps({...cr,cells:cr.cells},v=>{const sg=recSig(cr),i=M.rec.findIndex(x=>recSig(x)===sg);if(i>=0)M.rec.splice(i,1);recUse(recAdd(v));pal();draw()})}},' Solidité / dégâts'),h('button',{class:'x',title:'Retirer des récents',onclick:()=>{M.rec=M.rec.filter(x=>x!==cr);M.rid=null;recSave();pal()}},'')),
  grid,!L.length&&h('small',{},'Aucun récent ici : cliquez sur «  Tuiles… » pour choisir dans une planche.'))}
function evList(){const m=cur();if(!m)return;const d=$('dlg'),ev=m.events||[],ck=[];
 const lb=e=>{const r=/"say","([^"]*)","([^"]{0,40})/.exec(JSON.stringify(e.pages));return'('+e.x+','+e.y+') '+(r?(r[1]||'…')+' : '+r[2]:'(sans texte)')};
 const rows=ev.map((e,i)=>{const c=h('input',{type:'checkbox'});ck.push(c);return h('label',{class:'row'},c,(i+1)+'. '+lb(e))});
 const pick=()=>ev.filter((_,i)=>ck[i].checked);
 d.replaceChildren(h('div',{class:'row'},h('b',{},'Événements de la carte'),h('button',{onclick:()=>ck.forEach(c=>c.checked=true)},'Tout'),h('button',{onclick:()=>ck.forEach(c=>c.checked=false)},'Rien')),
  h('div',{style:'max-height:55vh;overflow:auto'},...rows),
  h('div',{class:'row'},h('button',{onclick:()=>{const s=pick();if(!s.length)return;P.evClip=JSON.parse(JSON.stringify(s));P.say&&P.say(s.length+' événement(s) copié(s)')}},' Copier'),
   h('button',{onclick:()=>{if(RO())return;if(!P.evClip||!P.evClip.length)return P.say&&P.say('Rien à coller');const o=(prompt('Décalage x,y (0,0 = mêmes cases)','0,0')||'').split(/[,.;\s]+/).map(Number);snap();for(const e of P.evClip){const c=JSON.parse(JSON.stringify(e));c.x+=Math.round(o[0]||0);c.y+=Math.round(o[1]||0);(m.events=m.events||[]).push(c)}P.touch();draw();d.close()}},' Coller'),
   h('button',{onclick:()=>{const s=pick();if(!s.length||RO())return;if(!confirm('Supprimer '+s.length+' événement(s) ?'))return;snap();m.events=ev.filter(e=>!s.includes(e));P.touch();draw();d.close()}},' Supprimer'),
   h('button',{onclick:()=>d.close()},'Fermer')));d.showModal()}
let raf=0;P.onimg=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{draw();pal()})};
const cap=m=>({g:[...m.ground],l:JSON.stringify(m.layers),e:JSON.stringify(m.events||[])});
const snap=()=>{M.redo=[];const m=cur();M.undo.push(cap(m));if(M.undo.length>60)M.undo.shift()};
const restore=(s,m)=>{m.ground=s.g;m.layers=JSON.parse(s.l);m.events=JSON.parse(s.e);clampLi(m);P.touch();layersChanged();draw()};
const redo=()=>{const s=(M.redo||[]).pop(),m=cur();if(!s||!m)return;M.undo.push(cap(m));restore(s,m)};
const undo=()=>{const s=M.undo.pop(),m=cur();if(!s)return;(M.redo=M.redo||[]).push(cap(m));restore(s,m)};
function stamp(x,y){if(M.stamp){for(const[dx,dy,c]of M.stamp.cells)put(x+dx,y+dy,c);return}put(x,y,M.ch)}
function put(x,y,c,li){if((li==null?M.li:li)===-2)return;const m=cur(),L=lrows(m,li==null?M.li:li);if(!L[y]||x<0||x>=L[y].length)return;L[y]=L[y].slice(0,x)+c+L[y].slice(x+1)}
function fill(x,y,c){const m=cur(),L=lrows(m,M.li),w=L[0].length,t=L[y][x];if(t===c)return;const st=[[x,y]];while(st.length){const[a,b]=st.pop();if(a<0||b<0||a>=w||b>=L.length||L[b][a]!==t)continue;L[b]=L[b].slice(0,a)+c+L[b].slice(a+1);st.push([a+1,b],[a-1,b],[a,b+1],[a,b-1])}}
function cellOf(e){const m=cur(),cv=$('cv'),r=cv.getBoundingClientRect(),cl=(v,n)=>Math.max(0,Math.min(n-1,v));M.cx=cl(Math.floor((e.clientX-r.left)*cv.width/r.width/TS),m.ground[0].length);M.cy=cl(Math.floor((e.clientY-r.top)*cv.height/r.height/TS),m.ground.length);return[M.cx,M.cy]}
function rect(){if(M.li===-2){M.rs=M.re=null;draw();return}const[a,b]=M.rs,[c,d]=M.re,x0=Math.min(a,c),x1=Math.max(a,c),y0=Math.min(b,d),y1=Math.max(b,d);M.rs=M.re=null;if(!(M.li<0&&M.ch==='.'))for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(M.mode!=='edge'||x===x0||x===x1||y===y0||y===y1)put(x,y,M.ch);P.touch();draw()}
function border(){const m=cur();if(!m||M.li===-2||(M.li<0&&M.ch==='.'))return;snap();const w=m.ground[0].length,hh=m.ground.length;for(let y=0;y<hh;y++)for(let x=0;x<w;x++)if(x===0||y===0||x===w-1||y===hh-1)put(x,y,M.ch);P.touch();draw()}
function act(e,first){
 const m=cur();if(!m)return;const cv=$('cv'),r=cv.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)*cv.width/r.width/TS),y=Math.floor((e.clientY-r.top)*cv.height/r.height/TS);
 if(x<0||y<0||y>=m.ground.length||x>=m.ground[0].length)return;const t=M.tool;
 if(M.li===-2&&t!=='ev'&&t!=='start'){if(first)P.say&&P.say('Couche spéciale : on y place et déplace les événements et le joueur. Choisissez une couche de tuiles pour dessiner.');return}
 if(t==='ev'){if(!first)return;m.events=m.events||[];const st=P.sys.start;
  if(st.map===M.id&&st.x===x&&st.y===y){M.dr={pl:1,moved:0};return} // le joueur : seulement déplaçable
  let ev=m.events.find(v=>v.x===x&&v.y===y);if(ev){M.dr={ev,moved:0};return}
  snap();ev={x,y,pages:[{c:[]}]};m.events.push(ev);P.touch();draw();openEvent(m,ev);return}
 if(t==='start'){if(first){P.sys.start={...P.sys.start,map:M.id,x,y};P.touch();draw()}return}
 if(first)snap();
 if(t==='fill'){if(first&&!(M.li<0&&M.ch==='.'))fill(x,y,M.ch)}
 else if(t==='erase'){if(M.li>=0)put(x,y,'.',M.li)}
 else if(t==='pen'&&!(M.li<0&&M.ch==='.'))stamp(x,y);
 P.touch();
}
/* ================= Couches ================= */
let layersDlg=null;
function layersChanged(){if(layersDlg&&layersDlg.open)layersDlg.redraw();layerSel();props()}
function newLayerName(m){let n=m.layers.length+1;const used=new Set(m.layers.map(l=>l.n));while(used.has('Couche objet '+n))n++;return'Couche objet '+n}
function addLayer(m,at){const w=m.ground[0].length,hh=m.ground.length;snap();m.layers.splice(at==null?m.layers.length:at,0,{n:newLayerName(m),rows:Array(hh).fill('.'.repeat(w))});M.li=at==null?m.layers.length-1:at;P.touch();layersChanged();draw()}
function moveLayer(m,i,d){const j=i+d;if(j<0||j>=m.layers.length)return;snap();[m.layers[i],m.layers[j]]=[m.layers[j],m.layers[i]];if(M.li===i)M.li=j;else if(M.li===j)M.li=i;P.touch();layersChanged();draw()}
/* hauteur de la ligne « Événements & Joueur » : nombre de couches dessinées sous les personnages */
function setEvAt(m,v){m.evAt=Math.max(0,Math.min(m.layers.length,v));P.touch();layersChanged();draw()}
function delLayer(m,i){if(m.layers.length<2)return Big.show('Impossible','Une carte garde toujours au moins une couche d’objets.',{icon:'\uE7BA',cls:'warn',buttons:[{t:'OK',cls:'on'}]});
 const used=m.layers[i].rows.some(r=>/[^.]/.test(r));const go=()=>{snap();m.layers.splice(i,1);if(M.li>=i)M.li=Math.max(-1,M.li-1);if(M.li<0&&M.li!==-1)M.li=0;P.touch();layersChanged();draw()};
 if(used)Big.ask('Supprimer la couche','« '+m.layers[i].n+' » contient des tuiles. La supprimer quand même ?','Supprimer','Garder').then(y=>y&&go());else go()}
/* panneau déplaçable par son titre (bureau uniquement) */
function dragDlg(d){d.addEventListener('pointerdown',e=>{if(!e.target.closest('.row.top')||e.target.closest('button,input,select,textarea')||innerWidth<700)return;
 const r=d.getBoundingClientRect(),ox=e.clientX-r.left,oy=e.clientY-r.top;Object.assign(d.style,{position:'fixed',margin:'0',left:r.left+'px',top:r.top+'px'});
 const mv=ev=>{d.style.left=Math.max(0,Math.min(innerWidth-120,ev.clientX-ox))+'px';d.style.top=Math.max(0,Math.min(innerHeight-40,ev.clientY-oy))+'px'};
 const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up)};addEventListener('pointermove',mv);addEventListener('pointerup',up)})}
function layersDialog(){
 const m=cur();if(!m)return;
 if(!layersDlg){layersDlg=h('dialog',{class:'pp free ly'});document.body.append(layersDlg);dragDlg(layersDlg)}
 const d=layersDlg,box=h('div',{class:'lylist'});
 d.redraw=()=>{const m=cur();if(!m)return;clampLi(m);
  const row=(li,name,fixed)=>{const act=M.li===li,key=li<0?'g':li;
   return h('div',{class:'lyrow'+(act?' on':'')},
    h('button',{class:'ico'+(act?' on':''),title:'Dessiner sur cette couche',onclick:()=>useLayer(li)},act?'\uE73E':'\uE739'),
    h('button',{class:'ico',title:M.hide[key]?'Afficher dans l’éditeur':'Masquer dans l’éditeur (le jeu n’est pas modifié)',onclick:()=>{M.hide[key]=!M.hide[key];layersChanged();draw()}},M.hide[key]?'\uE7B3\u2715':'\uE7B3'),
    fixed?h('b',{class:'lyname'},name):h('input',{class:'lyname',value:name,onchange:e=>{m.layers[li].n=e.target.value.trim()||newLayerName(m);P.touch();layersChanged()}}),
    !fixed&&h('button',{class:'ico'+(m.layers[li].top?' on':''),title:'Dessinée AU-DESSUS des personnages (toits, cimes d’arbres…)',onclick:()=>{m.layers[li].top=m.layers[li].top?0:1;if(!m.layers[li].top)delete m.layers[li].top;P.touch();layersChanged();draw()}},'\uE74A\uE7B8'),
    !fixed&&h('button',{class:'ico',title:'Monter (affichée plus haut)',disabled:li>=m.layers.length-1,onclick:()=>moveLayer(m,li,1)},'\uE74A'),
    !fixed&&h('button',{class:'ico',title:'Descendre',disabled:li<=0,onclick:()=>moveLayer(m,li,-1)},'\uE74B'),
    !fixed&&h('button',{class:'ico x',title:'Supprimer la couche',onclick:()=>delLayer(m,li)},'\uE74D'),
    fixed&&h('small',{},'toujours en bas'))};
  const n=(m.events||[]).length,evAt=m.evAt==null?m.layers.length:Math.min(m.evAt,m.layers.length),act=M.li===-2;
   const evRow=h('div',{class:'lyrow sp'+(act?' on':'')},h('button',{class:'ico'+(act?' on':''),title:'Placer et déplacer les événements et le joueur',onclick:()=>useLayer(-2)},act?'\uE73E':'\uE739'),h('button',{class:'ico',title:M.hide.e?'Afficher les événements dans l’éditeur':'Masquer les événements dans l’éditeur (le jeu n’est pas modifié)',onclick:()=>{M.hide.e=!M.hide.e;layersChanged();draw()}},M.hide.e?'\uE7B3\u2715':'\uE7B3'),h('b',{class:'lyname'},'Événements & Joueur'),h('small',{},n+' événement'+(n>1?'s':'')),h('button',{class:'ico',title:'Monter : passer au-dessus de la couche suivante',disabled:evAt>=m.layers.length,onclick:()=>setEvAt(m,evAt+1)},'\uE74A'),h('button',{class:'ico',title:'Descendre : passer sous la couche précédente',disabled:evAt<=0,onclick:()=>setEvAt(m,evAt-1)},'\uE74B'));
   const rows=[];if(evAt>=m.layers.length)rows.push(evRow);
   for(let i=m.layers.length-1;i>=0;i--){rows.push(row(i,m.layers[i].n,false));if(i===evAt)rows.push(evRow)}
  rows.push(row(-1,'Sol',true));
  fillBox(box,...rows)};
 d.replaceChildren(h('div',{class:'row top'},h('b',{},'\uE81E Couches de la carte'),h('button',{class:'on',onclick:()=>addLayer(cur())},'\uE710 Couche d’objets'),h('button',{onclick:()=>d.close()},'\uE73E Fermer')),
  h('small',{},'Du dessus (haut de la liste) vers le dessous. Utilisez les flèches pour changer l’ordre de superposition. La couche cochée est celle où l’on dessine. La couche spéciale « Événements & Joueur » (toujours au-dessus) sert à placer et déplacer les événements et le point de départ du joueur.'),
  box,h('label',{class:'row'},h('input',{type:'checkbox',checked:!!M.dimOn,onchange:e=>{M.dimOn=e.target.checked;draw()}}),' Estomper les autres couches pendant le dessin'));
 d.redraw();d.showModal()}
function useLayer(li){M.li=li;const bt=n=>document.querySelector('[data-tool="'+n+'"]');if(li===-2&&M.tool!=='ev'&&M.tool!=='start'){bt('ev')&&bt('ev').click()}else if(li!==-2&&(M.tool==='ev'||M.tool==='start')){bt('pen')&&bt('pen').click()}layersChanged();draw()}
function layerSel(){const el=$('lysel');if(!el)return;const m=cur();if(!m)return;clampLi(m);
 const o=[[-2,'Événements & Joueur']];for(let i=m.layers.length-1;i>=0;i--)o.push([i,m.layers[i].n+(m.layers[i].top?' (dessus)':'')]);o.push([-1,'Sol']);
 el.replaceChildren(...o.map(([v,t])=>h('option',{value:v},t)));el.value=M.li}

/* ================= Propriétés de la carte (comme dans RPG Maker) ================= */
function mapProps(){
 const m=cur();if(!m)return;let tab=M.ptab||'gen';
 const d=h('dialog',{class:'pp free mp'}),close=()=>{d.close();d.remove();props();maplist();draw()};
 const set=(k,v)=>{if(v===''||v==null||v===false||v===0)delete m[k];else m[k]=v;P.touch()},row=(l,el)=>h('label',{class:'mrow'},h('span',{},l),el);
 const body=h('div',{class:'mpbody'}),tabs=h('div',{class:'row mptabs'});
 const TABS=[['gen','\uE713 Général'],['aud','\uE8D6 Audio'],['bat','\uE7FC Combat'],['vis','\uE8B9 Visuel']];
 const tr=Object.entries(P.db.troops||{}).map(([k,v])=>[k,k+' — '+(v.e||[]).join(', ')]);
 const bbSet=(i,v)=>{const b=(m.bb||['','']).slice();b[i]=v;if(!b[0]&&!b[1])delete m.bb;else m.bb=[b[0]||'Grassland',b[1]||'Grassland'];P.touch()};
 const draw=()=>{
  tabs.replaceChildren(...TABS.map(([k,l])=>h('button',{class:k===tab?'on':'',onclick:()=>{tab=M.ptab=k;draw()}},l)));
  const W=m.ground[0].length,H=m.ground.length,wi=num(W,()=>{},{min:1,step:1}),hi=num(H,()=>{},{min:1,step:1});
  if(tab==='gen')fillBox(body,
   row('Identifiant',h('span',{class:'row'},h('b',{},M.id),h('button',{onclick:()=>{const n=(prompt('Nouvel identifiant (lettres, chiffres, _) — toutes les références sont mises à jour',M.id)||'').trim();if(n&&n!==M.id){const r=renameId('maps',M.id,n);if(r)return Big.show('Impossible',r,{icon:'\uE7BA',cls:'warn',buttons:[{t:'OK',cls:'on'}]});d.close();d.remove();props();maplist();mapProps()}}},'\uE70F Renommer'))),
   row('Nom (dans l’éditeur)',h('input',{value:m.name||'',onchange:e=>{m.name=e.target.value;P.touch()}})),
   row('Nom affiché dans le jeu',h('input',{value:m.dn||'',placeholder:m.name||'',onchange:e=>set('dn',e.target.value)})),
   h('label',{class:'mrow'},h('span',{}),h('span',{},h('input',{type:'checkbox',checked:!m.nopop,onchange:e=>set('nopop',e.target.checked?0:1)}),' Afficher le nom en entrant sur la carte')),
   row('Taille (cases)',h('span',{class:'row'},wi,'×',hi,h('button',{onclick:()=>{const w=Math.max(1,Math.round(+wi.value)),hh=Math.max(1,Math.round(+hi.value));if(w===W&&hh===H)return;if((w<W||hh<H)&&!confirm('Réduire la carte supprime les cases et événements hors de la nouvelle taille. Continuer ?'))return;resizeTo(w,hh);draw()}},'Appliquer'))),
   (()=>{const st=P.sys.start,here=st.map===M.id,xi=num(st.x,()=>{},{min:0,step:1}),yi=num(st.y,()=>{},{min:0,step:1}),ap=()=>{P.sys.start={...P.sys.start,map:M.id,x:Math.max(0,Math.min(m.ground[0].length-1,Math.round(+xi.value)||0)),y:Math.max(0,Math.min(m.ground.length-1,Math.round(+yi.value)||0))};P.touch();window.draw();P.say&&P.say('Départ du joueur : '+M.id+' ('+P.sys.start.x+','+P.sys.start.y+')')};xi.onchange=yi.onchange=ap;
    return h('div',{class:'sub'},h('b',{},'Joueur (point de départ de la partie)'),h('small',{},here?'Le joueur commence sur cette carte. Il se déplace sur la couche « Événements & Joueur » (glisser l’★) ou ici.':'Le joueur commence sur la carte « '+st.map+' ». Cliquez sur « Départ ici » pour le placer sur cette carte.'),
     h('div',{class:'row'},'Colonne x',xi,'Ligne y',yi,sel([[0,'Bas'],[1,'Gauche'],[2,'Droite'],[3,'Haut']],st.dir|0,v=>{P.sys.start={...P.sys.start,dir:+v};P.touch()}),h('button',{class:here?'':'on',onclick:()=>{ap();draw()}},here?'Appliquer':'Départ ici')))})(),
   row('Note',h('textarea',{rows:3,value:m.note||'',placeholder:'Pense-bête pour vous (non affiché dans le jeu)',oninput:e=>set('note',e.target.value)})));
  else if(tab==='aud')fillBox(body,row('Musique (BGM)',selA('Audio/BGM/',m.bgm||'',v=>set('bgm',v),'(aucune)')),row('Ambiance (BGS)',selA('Audio/BGS/',m.bgs||'',v=>set('bgs',v),'(aucune)')),h('small',{},'Jouées automatiquement à l’arrivée sur la carte. Les sons se testent avec ▶.'));
  else if(tab==='bat'){const encBox=h('div',{class:'list'}),encDraw=()=>{fillBox(encBox);if(!m.enc)return;const t=m.enc.t=m.enc.t||[];
    addKids(encBox,row('Pas minimum avant une rencontre',num(m.enc.min??5,v=>{m.enc.min=Math.max(0,Math.round(v));P.touch()})),row('Une rencontre tous les ~ (pas)',num(m.enc.r,v=>{m.enc.r=Math.max(1,Math.round(v));P.touch()})),h('b',{},'Groupes d’ennemis possibles'),t.map((g,i)=>h('div',{class:'row'},sel(tr,g,v=>{t[i]=v;P.touch()}),XB(()=>{t.splice(i,1);P.touch();encDraw()}))),h('button',{onclick:()=>{t.push(tr[0]?.[0]);P.touch();encDraw()}},'\uE710 Groupe ennemi'))};
   fillBox(body,row('Décor de combat — haut',selI('Battlebacks1/',(m.bb||[])[0]||'',v=>bbSet(0,v),'(par défaut)')),row('Décor de combat — bas',selI('Battlebacks2/',(m.bb||[])[1]||'',v=>bbSet(1,v),'(par défaut)')),
    h('label',{class:'mrow'},h('span',{}),h('span',{},h('input',{type:'checkbox',checked:!!m.enc,onchange:e=>{if(e.target.checked)m.enc={r:16,t:[]};else delete m.enc;P.touch();encDraw()}}),' Rencontres aléatoires')),encBox);encDraw()}
  else{const par=m.par||{},up=(k,v)=>{m.par=m.par||{};if(v===''||v==null)delete m.par[k];else m.par[k]=v;if(!m.par.i)delete m.par;P.touch();draw0()},draw0=()=>{};
   fillBox(body,row('Météo',sel([['rain','Pluie'],['snow','Neige'],['leaves','Feuilles']],m.weather||'',v=>set('weather',v),'(aucune)')),
    h('label',{class:'mrow'},h('span',{}),h('span',{},h('input',{type:'checkbox',checked:!!m.dark,onchange:e=>set('dark',e.target.checked?1:0)}),' Ambiance sombre')),
    h('b',{},'Image de sous-carte (arrière-plan, visible sous les tuiles transparentes)'),
    row('Image',selI('Parallaxes/',par.i||'',v=>{if(!v)delete m.par;else{m.par=m.par||{};m.par.i=v}P.touch();draw()},'(aucune)')),
    par.i&&row('Mode',sel([[0,'Remplit l’écran (suit doucement la caméra)'],[1,'Répétée en boucle (mosaïque)']],par.loop?1:0,v=>{up('loop',+v?1:undefined);}),),
    par.i&&row('Suivi de la caméra (0 = fixe, 1 = comme la carte)',num(par.f==null?.5:par.f,v=>up('f',Math.max(0,Math.min(1,v))),{step:.1,min:0,max:1})),
    par.i&&row('Défilement auto horizontal / vertical (px/s)',h('span',{class:'row'},num(par.sx||0,v=>up('sx',v||undefined)),num(par.sy||0,v=>up('sy',v||undefined)))))}
 };
 d.append(h('div',{class:'row top'},h('b',{},'\uE713 Propriétés de la carte — '+M.id),h('button',{class:'on',onclick:close},'\uE73E Fermer')),tabs,body);
 document.body.append(d);d.onclose=()=>{d.remove();props();maplist();draw()};draw();d.showModal()}
function props(){
 const m=cur(),b=$('props');fillBox(b);if(!m)return;
 b.append(h('div',{class:'mcard'},h('b',{},m.name||M.id),h('small',{},m.ground[0].length+'×'+m.ground.length+' — '+(m.layers.length)+' couche'+(m.layers.length>1?'s':'')+' d’objets'+(m.bgm?' — \uEC4F '+m.bgm:'')),
  h('div',{class:'row'},h('button',{class:'on',onclick:mapProps},'\uE713 Propriétés…'),h('button',{onclick:layersDialog},'\uE81E Couches…'))));
}
function maplist(){
 const b=$('list');fillBox(b,h('div',{class:'row'},h('button',{onclick:newMap},' Carte'),h('button',{onclick:()=>newMap(1)},' Dupliquer'),h('button',{onclick:delMap},'')));
 for(const id of P.sys.maps)if(P.maps[id])b.append(h('button',{class:id===M.id?'on':'',onclick:()=>selMap(id)},(P.sys.start.map===id?'★ ':'')+id+' — '+(P.maps[id].name||'')));
}
function selMap(id){M.id=id;M.undo=[];M.hide={};if(M.li==null)M.li=0;if(!M.rec)recInit();const m=P.maps[id];if(m)clampLi(m);maplist();props();layerSel();draw();pal()}
function newMap(dup){
 const id=(prompt('Identifiant de la carte (lettres, chiffres, _)')||'').trim();if(!/^\w+$/.test(id)||P.maps[id])return id&&alert('Identifiant invalide ou déjà utilisé.');
 let m;if(dup===1&&cur())m=structuredClone(cur());else{
  const[w,hh]=(prompt('Taille largeur,hauteur','20,15')||'20,15').split(',').map(n=>Math.max(1,+n||15)),g=Object.keys(P.sys.legend)[0];
  m={name:id,bgm:'Town1',ground:Array(hh).fill(g.repeat(w)),layers:[{n:'Couche objet 1',rows:Array(hh).fill('.'.repeat(w))}],events:[]}}
 P.maps[id]=m;P.sys.maps.push(id);P.touch();selMap(id);
}
function delMap(){if(!M.id||!confirm('Supprimer la carte '+M.id+' ?'))return;P.sys.maps=P.sys.maps.filter(i=>i!==M.id);delete P.maps[M.id];P.touch();selMap(P.sys.maps[0]);}
function resizeTo(w,hh){
 const m=cur();if(!m)return;snap();const f=(L,pad)=>Array.from({length:hh},(_,y)=>(L[y]??pad.repeat(w)).slice(0,w).padEnd(w,pad));
 m.ground=f(m.ground,m.ground[0][0]);m.layers.forEach(l=>l.rows=f(l.rows,'.'));m.events=(m.events||[]).filter(e=>e.x<w&&e.y<hh);P.touch();draw();props()}
function resize(){const m=cur();if(!m)return;const[w,hh]=(prompt('Nouvelle taille largeur,hauteur',m.ground[0].length+','+m.ground.length)||'').split(',').map(n=>+n);if(!w||!hh)return;resizeTo(w,hh)}
function buildMaps(){
 const bar=$('bar'),cv=$('cv'),tb=(t,l)=>h('button',{'data-tool':t,class:t===M.tool?'on':'',onclick:()=>{M.tool=t;cv.classList.toggle('nopan',t!=='pan');[...bar.querySelectorAll('[data-tool]')].forEach(b=>b.classList.toggle('on',b.dataset.tool===t))}},l);
 bar.append(tb('pen',' Crayon'),tb('fill',' Remplir'),tb('erase',' Gomme'),tb('rect',' Rectangle'),h('select',{onchange:e=>{M.mode=e.target.value}},h('option',{value:'fill'},'Rectangle plein'),h('option',{value:'edge'},'Contour seul')),h('button',{onclick:border},' Bordure de carte'),tb('ev',' Événement'),tb('start',' Départ'),tb('pan',' Déplacer'),
  h('select',{id:'lysel',title:'Couche où l’on dessine',onchange:e=>useLayer(+e.target.value)}),h('button',{title:'Gérer les couches (ordre, noms, visibilité)',onclick:layersDialog},'\uE81E'),h('button',{title:'Propriétés de la carte (audio, combats, image de sous-carte…)',onclick:mapProps},'\uE713'),
  h('button',{onclick:evList,title:'Copier / coller / supprimer plusieurs événements'},' Événements'),h('button',{onclick:()=>{M.z=Math.max(.25,M.z/1.5);draw()}},''),h('button',{onclick:()=>{M.z=Math.min(4,M.z*1.5);draw()}},''),
  h('button',{class:'on',title:'Événements affichés comme dans le jeu (sans cadre)',onclick:e=>{M.pv=M.pv===false;e.target.classList.toggle('on',M.pv!==false);draw()}},' Aperçu jeu'),h('button',{onclick:resize,title:'Taille de la carte'},'\uE7A8'));
 let down=false;
 cv.addEventListener('pointerdown',e=>{if(M.tool==='pan'||!cur())return;e.preventDefault();down=true;cv.setPointerCapture(e.pointerId);const c=cellOf(e);if(M.tool==='rect'){snap();M.rs=M.re=c;draw();return}act(e,true);draw()});
 cv.addEventListener('pointermove',e=>{if(!down)return;if(M.dr){const[x,y]=cellOf(e),d=M.dr,o=d.pl?P.sys.start:d.ev;if(x===o.x&&y===o.y)return;if(!d.pl&&(cur().events||[]).some(v=>v!==d.ev&&v.x===x&&v.y===y))return;if(!d.snapped){snap();d.snapped=1}
  if(d.pl)P.sys.start={...P.sys.start,map:M.id,x,y};else{o.x=x;o.y=y}d.moved=1;P.touch();draw();return}if(M.tool==='rect'&&M.rs){M.re=cellOf(e);draw()}else if(M.tool==='pen'||M.tool==='erase'){act(e,false);draw()}});
 cv.addEventListener('pointerup',()=>{down=false;if(M.dr){const d=M.dr;M.dr=null;if(!d.moved&&d.ev)openEvent(cur(),d.ev);draw();return}if(M.rs)rect()});cv.addEventListener('pointercancel',()=>{down=false;M.dr=null});
 $('side').addEventListener('click',()=>{});
}
function refreshMaps(){M.ch=Object.keys(P.sys.legend)[0]||'.';M.stamp=null;maplist();selMap(P.maps[P.sys.start.map]?P.sys.start.map:P.sys.maps[0])}

{const u=document.getElementById('un'),r=document.getElementById('rd');if(u)u.onclick=undo;if(r)r.onclick=redo}
