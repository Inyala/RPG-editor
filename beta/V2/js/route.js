/* Sélecteur d'image de personnage (clic sur la feuille entière) et éditeur de chemin prédéfini. */
function charPicker(pg,t,done){
 const sheets=P.list('Graphics/Characters/');let sn=pg.s?pg.s[0]:sheets[0];
 const d=h('dialog',{class:'pp free'}),cv=h('canvas',{class:'big'}),zoom=2;let fixed=pg.f!=null;
 const geo=()=>{const im=P.img('Graphics/Characters/'+sn);if(!im)return null;const one=sn.includes('$'),cw=im.naturalWidth/(one?3:12),ch=im.naturalHeight/(one?4:8);return{im,one,cw,ch}};
 const show=()=>{const G=geo();if(!G){cv.width=cv.height=1;return}const{im,one,cw,ch}=G;cv.width=im.naturalWidth;cv.height=im.naturalHeight;cv.style.width=im.naturalWidth*zoom+'px';
  const g=cv.getContext('2d');g.fillStyle='#223';g.fillRect(0,0,cv.width,cv.height);g.drawImage(im,0,0);g.lineWidth=1;g.strokeStyle='rgba(255,255,255,.18)';
  for(let x=0;x<=im.naturalWidth+1;x+=cw){g.beginPath();g.moveTo(x+.5,0);g.lineTo(x+.5,cv.height);g.stroke()}for(let y=0;y<=im.naturalHeight+1;y+=ch){g.beginPath();g.moveTo(0,y+.5);g.lineTo(cv.width,y+.5);g.stroke()}
  if(pg.s&&pg.s[0]===sn){const i=pg.s[1]|0,ix=one?0:(i%4)*3,iy=one?0:(i>>2)*4,col=ix+(pg.f??1),row=iy+Math.max(0,DIRN.indexOf(pg.d||'down'));g.strokeStyle='#fd3';g.lineWidth=3;g.strokeRect(col*cw+2,row*ch+2,cw-4,ch-4)}};
 cv.onclick=e=>{const G=geo();if(!G)return;const r=cv.getBoundingClientRect(),px=(e.clientX-r.left)*cv.width/r.width,py=(e.clientY-r.top)*cv.height/r.height,c=Math.floor(px/G.cw),rw=Math.floor(py/G.ch);
  const idx=G.one?0:(rw>>2)*4+(c/3|0),fr=c%3,dir=DIRN[rw%4];
  pg.s=[sn,idx];pg.d=dir==='down'?undefined:dir;if(pg.d===undefined)delete pg.d;if(fixed)pg.f=fr;else delete pg.f;t();show();done&&done()};
 d.replaceChildren(h('div',{class:'row top'},h('b',{},'Choisir l’image'),sel(sheets,sn,v=>{sn=v;show()}),h('button',{class:'on',onclick:()=>{d.close();d.remove()}},'\uE73E Fermer')),
  h('label',{class:'row'},h('input',{type:'checkbox',checked:fixed,onchange:e=>{fixed=e.target.checked;if(!fixed&&pg.f!=null){delete pg.f;t();show();done&&done()}}}),' Image fixe (sinon : animation de marche)'),
  h('small',{},'Touchez la case voulue : le personnage (ou coffre), la colonne (image) et la ligne (orientation) sont choisis d’un coup. La ligne dépend de l’orientation.'),h('div',{class:'sheet'},cv));
 P.hook=show;d.onclose=()=>{P.hook=null;d.remove();done&&done()};document.body.append(d);show();d.showModal()}

const CW=[3,2,0,1]; // sens horaire : haut, droite, bas, gauche
function routeEditor(m,ev,pg,t,done){
 const W=m.ground[0].length,H=m.ground.length,rt=pg.rt=pg.rt||[];let tool='put';
 const cv=h('canvas',{width:W*TS,height:H*TS,class:'rtcv'}),g=cv.getContext('2d'),info=h('small',{});
 const rd=()=>{const top=drawTiles(g,m,{});for(const e of m.events||[]){const p=e.pages.find(p=>p.s);if(p)spr(g,p.s,p.f,e.x*TS,e.y*TS,e.d)}top();
  g.strokeStyle='rgba(255,255,255,.15)';g.lineWidth=1;for(let i=0;i<=W;i++)g.strokeRect(i*TS+.5,0,0,H*TS);for(let j=0;j<=H;j++)g.strokeRect(0,j*TS+.5,W*TS,0);
  g.strokeStyle='#4af';g.lineWidth=3;g.strokeRect(ev.x*TS+2,ev.y*TS+2,TS-4,TS-4);drawRoute(g,rt,1);info.textContent=rt.length+' case(s) de chemin';};
 const dirTo=(a,b)=>{for(let d=0;d<4;d++)if(DX[d]===Math.sign(b[0]-a[0])&&DY[d]===Math.sign(b[1]-a[1])&&Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1])===1)return d;return-1};
 const DX=[0,-1,1,0],DY=[1,0,0,-1];
 const click=(x,y)=>{const i=rt.findIndex(q=>q[0]===x&&q[1]===y);
  if(tool==='del'){if(i>=0)rt.splice(i,1)}
  else if(i>=0){const q=rt[i];q[2]=CW[(CW.indexOf(q[2])+1)%4]} // re-cliquer : change le sens de la flèche
  else{const prev=rt[rt.length-1];let d=prev?prev[2]:0;
   if(prev){const k=dirTo(prev,[x,y]);if(k>=0){prev[2]=k;d=k}} // la flèche précédente s'adapte vers la nouvelle case
   rt.push([x,y,d])}
  t();rd()};
 cv.onclick=e=>{const r=cv.getBoundingClientRect();click(Math.max(0,Math.min(W-1,Math.floor((e.clientX-r.left)*W/r.width))),Math.max(0,Math.min(H-1,Math.floor((e.clientY-r.top)*H/r.height))))};
 cv.oncontextmenu=e=>{e.preventDefault();const r=cv.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)*W/r.width),y=Math.floor((e.clientY-r.top)*H/r.height),i=rt.findIndex(q=>q[0]===x&&q[1]===y);if(i>=0){rt.splice(i,1);t();rd()}};
 const d=h('dialog',{class:'pp free rt'}),bP=h('button',{class:'on',onclick:()=>{tool='put';up()}},'\uE70F Placer / tourner'),bD=h('button',{onclick:()=>{tool='del';up()}},'\uE75C Effacer');
 const up=()=>{bP.classList.toggle('on',tool==='put');bD.classList.toggle('on',tool==='del')};
 const close=()=>{if(!rt.length){delete pg.rt;if(pg.wm==='path')delete pg.wm}d.close();d.remove();t();done&&done()};
 d.append(h('div',{class:'row top'},h('b',{},'Chemin de l’événement'),bP,bD,h('button',{onclick:()=>{rt.pop();t();rd()}},'\uE7A7 Annuler le dernier'),h('button',{class:'x',onclick:()=>{rt.length=0;t();rd()}},'\uE74D Tout'),h('button',{class:'on',onclick:close},'\uE73E Valider')),
  h('small',{},'Touchez une case vide : un point avec une flèche apparaît (la flèche précédente se tourne vers lui). Touchez un point existant pour changer le sens de sa flèche. L’événement suit les flèches puis revient en arrière au bout de la ligne ; en boucle fermée il tourne sans fin.'),info,
  h('div',{class:'sheet rtwrap'},cv));
 d.onclose=()=>{d.remove()};P.hook=rd;document.body.append(d);rd();d.showModal()}
