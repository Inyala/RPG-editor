/* Base de données : formulaires (menus déroulants + ) pour acteurs, objets, compétences, ennemis, groupes, quêtes, système. */
const DBS={f:'actors',k:null},PFX={actors:'hero',items:'objet',skills:'sort',enemies:'monstre',troops:'groupe',quests:'quete'};
const dbo=()=>DBS.f==='system'?null:P.db[DBS.f];
function dbList(){
 const L=$('dbl'),o=dbo();L.replaceChildren();
 if(!o){dbShow('*');return}
 for(const k of Object.keys(o))L.append(h('button',{class:k===DBS.k?'on':'',onclick:()=>dbShow(k)},k+(o[k].n?' — '+o[k].n:'')));
 if(!o[DBS.k])DBS.k=null;DBS.k?dbShow(DBS.k):$('dbt').replaceChildren(h('p',{},'Choisissez une entrée ou cliquez sur  Nouveau.'));
}
function dbShow(k){
 DBS.k=k;const o=dbo(),t=()=>P.touch();
 [...$('dbl').children].forEach(b=>b.classList.toggle('on',b.textContent.split(' — ')[0]===k));
 const body=k==='*'?obj(P.sys,['system'],t):DBS.f==='quests'?questForm(o[k],t):DBS.f==='items'?h('div',{},itemForm(o[k],k,t),obj(o[k],[DBS.f,k],t)):obj(o[k],[DBS.f,k],t);
 $('dbt').replaceChildren(h('h3',{},k==='*'?'Système du jeu':k),body);
}

/* ===== Objets : type (consommable / infini / …), utilisable en combat, script (événement) ===== */
const ITYPES=[['c','Consommable (détruit à l’usage)'],['u','Consommable infini (jamais détruit)'],['w','Arme'],['a','Armure'],['x','Accessoire'],['k','Objet clé']];
function itemForm(e,k,t){
 const use=e.t==='c'||e.t==='u',bt=e.bt==null?e.t==='c':!!e.bt,evBox=h('div',{});
 if(use){if(!Array.isArray(e.ev))e.ev=[];fillBox(evBox,cmdList(e.ev,t))}
 return h('div',{class:'card'},
  h('div',{class:'frow'},h('span',{class:'fl'},'Type'),sel(ITYPES,e.t,v=>{e.t=v;t();dbShow(k)})),
  h('div',{class:'frow'},h('span',{class:'fl'},'Vente'),h('label',{},h('input',{type:'checkbox',checked:!e.nv,onchange:ev=>{if(ev.target.checked)delete e.nv;else e.nv=1;t()}}),' Vendable chez le marchand'),h('small',{},'Décochée : le joueur ne peut pas revendre cet objet (il reste achetable).')),
  use&&h('div',{class:'frow'},h('span',{class:'fl'},'Combat'),h('label',{},h('input',{type:'checkbox',checked:bt,onchange:ev=>{e.bt=ev.target.checked;t()}}),' Utilisable en combat'),
   h('small',{},e.t==='u'?'Infini : n’est jamais consommé, ni au menu ni en combat.':'Consommable : détruit à chaque usage.')),
  use&&h('div',{class:'frow'},h('span',{class:'fl'},'Script à l’utilisation'),h('div',{class:'list'},
   h('small',{},'Commandes d’événement exécutées quand l’objet est utilisé (après l’effet PV / PM). En combat, les commandes de téléportation, combat, boutique, menus et fin du jeu sont ignorées.'),evBox)));
}

/* ===== Quêtes : nom, description, interrupteurs facultatifs, étapes ===== */
function questForm(e,t){
 e.steps=Array.isArray(e.steps)?e.steps:[];
 const root=h('div',{class:'obj'}),stBox=h('div',{class:'list'});
 const swPick=(key,none)=>sel(swList(),e[key]||'',v=>{if(v)e[key]=v;else delete e[key];t()},none);
 const drawSteps=()=>fillBox(stBox,...e.steps.map((s,i)=>{
  if(Array.isArray(s)){s={text:s[0],sw:s[1]};e.steps[i]=s}
  const mv=n=>{const j=i+n;if(j<0||j>=e.steps.length)return;[e.steps[i],e.steps[j]]=[e.steps[j],e.steps[i]];t();drawSteps()};
  return h('div',{class:'sub'},h('div',{class:'row'},h('b',{},(i+1)+'.'),h('input',{value:s.text||'',oninput:ev=>{s.text=ev.target.value;t()}}),h('button',{onclick:()=>mv(-1)},''),h('button',{onclick:()=>mv(1)},''),XB(()=>{e.steps.splice(i,1);t();drawSteps()})),
   h('div',{class:'row'},h('span',{},'Cochée quand l’interrupteur est actif'),sel(swList(),s.sw||'',v=>{if(v)s.sw=v;else delete s.sw;t()},'(aucun : cochée par la commande « Quête : mettre à jour »)')))}),
  h('button',{onclick:()=>{e.steps.push({text:'Nouvelle étape'});t();drawSteps()}},' Étape'));
 root.append(
  h('div',{class:'frow'},h('span',{class:'fl'},'Nom'),h('input',{value:e.n||'',oninput:ev=>{e.n=ev.target.value;t()}})),
  h('div',{class:'frow'},h('span',{class:'fl'},'Description'),h('textarea',{rows:3,value:e.d||'',oninput:ev=>{e.d=ev.target.value;t()}})),
  h('div',{class:'frow'},h('span',{class:'fl'},'Visible quand l’interrupteur est actif'),swPick('start','(aucun : commence par la commande « Quête : commencer »)')),
  h('div',{class:'frow'},h('span',{class:'fl'},'Terminée quand l’interrupteur est actif'),swPick('done','(aucun : terminée par la commande « Quête : terminer »)')),
  h('div',{class:'frow'},h('span',{class:'fl'},'Étapes de la quête'),stBox),
  h('small',{},'Dans un événement (ou un objet) : commandes  Quête : commencer / mettre à jour / terminer / retirer. Les interrupteurs restent facultatifs.'));
 drawSteps();return root;
}

function dbNew(dup){
 const o=dbo();if(!o)return;
 if(DBS.f==='quests'&&!dup){let n=1;while(o['quete'+n])n++;const id='quete'+n;o[id]={n:'Nouvelle quête',d:'',steps:[{text:'Première étape'}]};P.touch();DBS.k=id;dbList();return}
 const src=dup?o[DBS.k]:Object.values(o)[0];if(!src)return;
 let n=1;while(o[PFX[DBS.f]+n])n++;const id=PFX[DBS.f]+n,c=structuredClone(src);if('n' in c)c.n=dup?c.n+' (copie)':'Nouveau';
 if(!dup&&c.e)c.e=[dbOpts('enemies')[0]?.[0]];if(!dup&&DBS.f==='items'){delete c.ev;delete c.bt;delete c.go}
 o[id]=c;P.touch();DBS.k=id;dbList();
}
function buildData(){
 $('dbf').onchange=e=>{DBS.f=e.target.value;DBS.k=null;dbList()};
 $('dbb').append(h('button',{class:'on',onclick:()=>dbNew(0)},' Nouveau'),h('button',{onclick:()=>DBS.k&&dbNew(1)},' Dupliquer'),h('button',{title:'Changer l’identifiant (références mises à jour partout)',onclick:()=>{if(!DBS.k||DBS.f==='system')return;const n=prompt('Nouvel identifiant pour « '+DBS.k+' » (lettres, chiffres, _). Toutes les références sont mises à jour.',DBS.k);if(!n||n===DBS.k)return;const r=renameId(DBS.f,DBS.k,n.trim());if(r)return Big.show('Impossible',r,{icon:'\uE7BA',cls:'warn',buttons:[{t:'OK',cls:'on'}]});DBS.k=n.trim();dbList();P.say('Identifiant changé : '+n)}},'\uE70F ID'),
  h('button',{onclick:()=>{const o=dbo();if(o&&DBS.k&&confirm('Supprimer '+DBS.k+' ?')){delete o[DBS.k];P.touch();DBS.k=null;dbList()}}},' Supprimer'));
}
function refreshData(){
 const NM={system:' Système',actors:' Héros',items:' Objets',skills:' Compétences',enemies:' Ennemis',troops:' Groupes d’ennemis',quests:' Quêtes',audio:' Audio',ui:' Interface',save:' Clé de sauvegarde'};
 const s=$('dbf');s.replaceChildren(...['actors','items','skills','enemies','troops','quests','system','audio','ui','save'].filter(n=>n==='system'||n==='quests'||n==='audio'||n==='ui'||n==='save'||P.db[n]).map(n=>h('option',{value:n},NM[n])));if(!P.sys.end)P.sys.end={title:'FIN DE LA DÉMO',sub:'Merci d’avoir joué',c1:'#ffffff',c2:'#ffd966',s1:44,s2:24,y:190,dur:4500,bg:'',me:''};
 s.value=DBS.f='actors';DBS.k=null;dbList();
}

/* ===== Onglets « Audio » et « Interface » (données dans Data/system.json : sfx, bgm, ui) ===== */
const AUDIO_ROWS=[
 ['Musiques (BGM)',[['bgm','title','Musique du titre','Audio/BGM/'],['bgm','battle','Musique de combat','Audio/BGM/'],['bgm','boss','Musique de boss','Audio/BGM/']]],
 ['Effets sonores (SE) — menus et combat',[['sfx','cursor','Curseur (déplacement)','Audio/SE/'],['sfx','ok','Validation','Audio/SE/'],['sfx','cancel','Annulation','Audio/SE/'],['sfx','buzzer','Action impossible','Audio/SE/'],['sfx','escape','Fuite','Audio/SE/'],['sfx','damage','Dégâts','Audio/SE/'],['sfx','heal','Soin','Audio/SE/'],['sfx','item','Utiliser un objet','Audio/SE/'],['sfx','levelup','Montée de niveau','Audio/SE/'],['sfx','coin','Or / pièces','Audio/SE/'],['sfx','teleport','Téléportation','Audio/SE/']]],
 ['Jingles (ME)',[['sfx','victory','Victoire','Audio/ME/'],['sfx','gameover','Game over','Audio/ME/']]]
];
function audioForm(){
 const s=P.sys; s.sfx=s.sfx||{}; s.bgm=s.bgm||{}; const t=()=>P.touch(), kids=[h('small',{},'Ces réglages servent partout dans le jeu. « (par défaut) » = son d’origine du moteur. ▶ écoute.')];
 for(const[title,items]of AUDIO_ROWS){kids.push(h('h4',{},title));
  for(const[grp,key,label,dir]of items){const o=grp==='bgm'?s.bgm:s.sfx;
   kids.push(h('div',{class:'frow'},h('span',{class:'fl'},label),selA(dir,o[key]||'',v=>{o[key]=v;t()},'(par défaut)')))}}
 return h('div',{},...kids);
}
function uiForm(){
 const s=P.sys; s.ui=s.ui||{style:'modern',preset:'bleu'}; const u=s.ui, t=()=>P.touch(), again=()=>{t();specialShow()};
 const base=()=>(u.top&&u.bottom)?{top:u.top,bottom:u.bottom}:(UI_PRESETS.find(p=>p.id===u.preset)||UI_PRESETS[0]);
 const cur=base(), AUTO=()=>uiLightOf(base().top), DEF={hp:'#5cd05c',mp:'#4f8cff',xp:'#c9a227'}, BK=['hp','mp','xp'], BN={hp:'PV',mp:'PM',xp:'XP'};
 const bars=BK.map(k=>h('div',{class:'uibar'},h('span',{},BN[k]),h('b',{},h('i',{style:'width:'+({hp:82,mp:56,xp:34}[k])+'%'}))));
 const prev=h('div',{class:'uiprev2'},h('span',{},'Aperçu des fenêtres'),...bars);
 const paint=()=>{const c=base();prev.style.background=`linear-gradient(${c.top},${c.bottom})`;prev.style.border='2px solid '+(u.line||AUTO());bars.forEach((d,i)=>{d.querySelector('i').style.background=u[BK[i]]||DEF[BK[i]]})};
 const pick=(key,label)=>h('label',{class:'uipick'},h('span',{},label),h('input',{type:'color',value:cur[key],oninput:e=>{u.top=u.top||cur.top;u.bottom=u.bottom||cur.bottom;u[key]=e.target.value;t();paint()}}));
 /* ligne « couleur libre » : sélecteur de n'importe quelle couleur + retour à la valeur automatique */
 const free=(key,label,def,autoTxt)=>{const inp=h('input',{type:'color',value:u[key]||(def&&def())||DEF[key],oninput:e=>{u[key]=e.target.value;t();paint()}});
  return h('div',{class:'frow'},h('label',{class:'uipick'},h('span',{},label),inp),h('button',{onclick:()=>{delete u[key];t();again()}},autoTxt))};
 const el=h('div',{},
  h('div',{class:'frow'},h('span',{class:'fl'},'Style'),sel([['modern','Moderne : fenêtres en dégradé (couleurs ci-dessous)'],['classic','Classique : habillage Window.png du jeu']],u.style||'modern',v=>{u.style=v;again()})),
  h('small',{},'Le style Classique utilise l’habillage d’origine ; les couleurs ne s’appliquent alors pas.'),
  h('h4',{},'Préréglages'),
  h('div',{class:'uigrid'},...UI_PRESETS.map(p=>h('button',{class:(!u.top&&u.preset===p.id)?'on':'',title:p.name,style:`background:linear-gradient(${p.top},${p.bottom})`,onclick:()=>{u.preset=p.id;delete u.top;delete u.bottom;again()}},p.name))),
  h('h4',{},'Couleurs personnalisées (toutes les couleurs possibles)'),
  h('div',{class:'frow'},pick('top','Haut'),pick('bottom','Bas'),h('button',{onclick:()=>{delete u.top;delete u.bottom;again()}},'Revenir au préréglage')),
  h('h4',{},'Contours, sélection, boutons tactiles, barres de défilement et de progression'),
  free('line','Couleur des contours',AUTO,'Automatique (selon le thème)'),
  h('h4',{},'Barres de jauge'),
  free('hp','Barre de PV',null,'Vert par défaut'),
  free('mp','Barre de PM',null,'Bleu par défaut'),
  free('xp','Barre d’XP',null,'Or par défaut'),
  prev);
 paint(); return el;
}
function saveForm(){const s=P.sys, t=()=>P.touch();
 return h('div',{},
  h('small',{},'Chaque RPG a sa propre clé. Ses sauvegardes sont rangées sous cette clé : un autre RPG du même navigateur ne peut donc ni les charger ni les écraser.'),
  h('div',{class:'frow'},h('span',{class:'fl'},'Clé du RPG'),h('input',{value:s.gid||'',maxlength:16,placeholder:'ex : aldéran01',oninput:e=>{const v=e.target.value.replace(/[^A-Za-z0-9_-]/g,'');if(v){s.gid=v;t()}}}),
   h('button',{onclick:()=>{navigator.clipboard&&navigator.clipboard.writeText(s.gid||'')}},'Copier')),
  h('div',{class:'frow'},h('button',{class:'on',onclick:async()=>{if(await Big.ask('Nouvelle clé','Les sauvegardes faites avec l’ancienne clé deviennent inaccessibles. Continuer ?','Générer','Annuler')){s.gid=newGid();t();specialShow()}}},'Générer une nouvelle clé')));
}
function specialShow(){const T={audio:'Audio par défaut',ui:'Interface du jeu',save:'Clé de sauvegarde'};$('dbt').replaceChildren(h('h3',{},T[DBS.f]),DBS.f==='audio'?audioForm():DBS.f==='ui'?uiForm():saveForm())}
const _dbList0=dbList;
dbList=function(){if(['audio','ui','save'].includes(DBS.f)){$('dbl').replaceChildren();$('dbb').replaceChildren();specialShow();return}return _dbList0()};
