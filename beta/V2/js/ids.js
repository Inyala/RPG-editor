/* Renommer l'identifiant d'une entrée (objet, héros, compétence, ennemi, groupe, quête, carte) : TOUTES les références sont mises à jour. */
function eachCmds(list,f){for(const c of list||[]){if(!Array.isArray(c))continue;f(c);if(c[0]==='if'){eachCmds(c[2],f);eachCmds(c[3],f)}if(c[0]==='ask')(c[2]||[]).forEach(l=>eachCmds(l,f))}}
function allCmdLists(){const L=[],conds=[];
 for(const m of Object.values(P.maps))for(const e of m.events||[])for(const p of e.pages||[]){L.push(p.c||[]);if(p.if)conds.push(p.if)}
 for(const it of Object.values(P.db.items||{}))if(Array.isArray(it.ev))L.push(it.ev);
 for(const l of [...L])eachCmds(l,c=>{if(c[0]==='if'&&c[1])conds.push(c[1])});
 return{L,conds}}
function renameId(kind,o,n){
 n=(n||'').trim();if(!/^\w+$/.test(n))return'Identifiant invalide : lettres, chiffres et _ uniquement.';
 if(kind==='maps'){if(P.maps[n])return'Cet identifiant existe déjà.'}else{const t=P.db[kind];if(!t||!(o in t))return'Entrée introuvable.';if(n in t)return'Cet identifiant existe déjà.'}
 const {L,conds}=allCmdLists(),rep=v=>v===o?n:v,repArr=a=>{if(Array.isArray(a))for(let i=0;i<a.length;i++)a[i]=rep(a[i])},repKeys=ob=>{if(ob&&o in ob){const e=Object.entries(ob).map(([k,v])=>[k===o?n:k,v]);Object.keys(ob).forEach(k=>delete ob[k]);e.forEach(([k,v])=>ob[k]=v)}};
 const cmd=f=>{for(const l of L)eachCmds(l,f)};
 if(kind==='maps'){
  P.maps[n]=P.maps[o];delete P.maps[o];P.sys.maps=P.sys.maps.map(rep);if(P.sys.start.map===o)P.sys.start.map=n;
  for(const it of Object.values(P.db.items||{}))if(it.go&&it.go.map===o)it.go.map=n;
  cmd(c=>{if(c[0]==='tp')c[1]=rep(c[1])});if(M.id===o)M.id=n;
 }else{
  const t=P.db[kind];repKeys(t);
  if(kind==='items'){repKeys(P.sys.items);for(const a of Object.values(P.db.actors||{}))if(a.eq)for(const k in a.eq)a.eq[k]=rep(a.eq[k]);
   for(const e of Object.values(P.db.enemies||{}))(e.drops||[]).forEach(d=>d[0]=rep(d[0]));
   cmd(c=>{if(c[0]==='item')c[1]=rep(c[1]);if(c[0]==='shop')repArr(c[1])});for(const q of conds)if(q.item===o)q.item=n}
  if(kind==='actors'){repArr(P.sys.party);cmd(c=>{if(c[0]==='join')c[1]=rep(c[1]);if(c[0]==='xp'&&c[2])c[2]=rep(c[2])});for(const q of conds)if(q.has===o)q.has=n}
  if(kind==='skills'){for(const a of Object.values(P.db.actors||{}))if(a.sk)for(const k in a.sk)a.sk[k]=rep(a.sk[k]);for(const e of Object.values(P.db.enemies||{}))repArr(e.acts)}
  if(kind==='enemies')for(const g of Object.values(P.db.troops||{}))repArr(g.e);
  if(kind==='troops'){for(const m of Object.values(P.maps))if(m.enc)repArr(m.enc.t);cmd(c=>{if(c[0]==='battle')c[1]=rep(c[1])})}
  if(kind==='quests'){cmd(c=>{if(['qstart','qstep','qdone','qreset'].includes(c[0]))c[1]=rep(c[1])});for(const q of conds){if(q.quest===o)q.quest=n;if(q.qdone===o)q.qdone=n}}
 }
 P.touch();return null}
/* Interrupteurs : déjà renommables avec le bouton du sélecteur (swSel). */
