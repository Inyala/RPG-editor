/* État du projet : fichiers de l'archive, base de données, cartes. Import / export. */
const $=id=>document.getElementById(id);
const h=(t,a={},...k)=>{const e=document.createElement(t);let v0;for(const[n,v]of Object.entries(a)){if(n.startsWith('on'))e.addEventListener(n.slice(2),v);else if(n==='value')v0=v;else if(n==='checked')e.checked=!!v;else if(v!==false&&v!=null)e.setAttribute(n,v===true?'':v)}e.append(...k.flat(9).filter(c=>c!=null&&c!==false));if(v0!==undefined)e.value=v0;return e};
const P={name:'projet',root:'',files:new Map(),sys:null,maps:{},db:{},cache:{},dirty:false,hook:null,onimg:null};
P.say=t=>{$('st').textContent=t};
const fillBox=(b,...k)=>b.replaceChildren(...k.flat(9).filter(c=>c!=null&&c!==false&&c!==0));
const addKids=(b,...k)=>b.append(...k.flat(9).filter(c=>c!=null&&c!==false&&c!==0));
/* mémoire du navigateur : projet de base + brouillon des modifications (rouvert automatiquement) */
const IDB=(()=>{const o=()=>new Promise((ok,ko)=>{const q=indexedDB.open('rpged',1);q.onupgradeneeded=()=>q.result.createObjectStore('s');q.onsuccess=()=>ok(q.result);q.onerror=()=>ko(q.error)});
 return{get:async k=>{try{const d=await o();return await new Promise(r=>{const g=d.transaction('s').objectStore('s').get(k);g.onsuccess=()=>r(g.result);g.onerror=()=>r()})}catch{}},
 set:async(k,v)=>{try{const d=await o();await new Promise(r=>{const t=d.transaction('s','readwrite');t.objectStore('s').put(v,k);t.oncomplete=r;t.onerror=r})}catch{}}}})();
let dtm=0;
P.touch=()=>{P.dirty=true;P.say('Modifications non exportées (brouillon sauvegardé automatiquement)');clearTimeout(dtm);dtm=setTimeout(()=>IDB.set('draft',{key:P.key,sys:P.sys,db:P.db,maps:P.maps,sw:[...(P.extraSw||[])],added:[...P.added].map(([k,b])=>[k,b]),removed:[...P.removed]}),1500)};
P.DB=['actors','items','skills','enemies','troops','quests'];
/* ===== Versions des données : une ancienne version est mise à jour automatiquement, SANS rien perdre : on garde le contenu existant et on ajoute les nouveautés. ===== */
const DATA_VER=3;
const MAPDEF={nopop:0},SYSDEF={titleFg:'',titleFgMode:'stretch',full:0,sfx:{},ui:{style:'modern',preset:'bleu'},gid:'',money:'po'};
const DEFSFX={cursor:'Cursor1',ok:'Decision1',cancel:'Cancel1',buzzer:'Buzzer1',escape:'Run',damage:'Damage1',heal:'Heal1',item:'Item1',levelup:'Up1',coin:'Coin',teleport:'Teleport',victory:'Victory1',gameover:'Gameover1'};
const newGid=()=>Math.random().toString(36).slice(2,8)+Date.now().toString(36).slice(-4);
const UI_PRESETS=[{id:"bleu",name:"Bleu nuit",top:"#22305a",bottom:"#0c122a"},{id:"bleu-violet",name:"Bleu vers violet",top:"#2f4fb8",bottom:"#6a2fb0"},{id:"violet",name:"Violet profond",top:"#5b2a9e",bottom:"#1d0f40"},{id:"ocean",name:"Océan",top:"#0f7a9a",bottom:"#072536"},{id:"vert",name:"Forêt",top:"#1f6b4a",bottom:"#0a2418"},{id:"rouge",name:"Rubis",top:"#8a1f2b",bottom:"#2a0a10"},{id:"or",name:"Or ancien",top:"#8a6a1f",bottom:"#2a1d07"},{id:"aurore",name:"Aurore (rose vers violet)",top:"#d0566a",bottom:"#4a1a6b"},{id:"gris",name:"Ardoise",top:"#3a3f4d",bottom:"#15171e"}];
function layerRows(l){return l.rows}
P.migrate=()=>{
 const s=P.sys;let ch=0;const was=s.ver||1;
 for(const k in SYSDEF)if(s[k]===undefined){s[k]=JSON.parse(JSON.stringify(SYSDEF[k]));ch=1}
 for(const id of Object.keys(P.maps)){const m=P.maps[id],w=m.ground[0].length,hh=m.ground.length;
  if(!m.layers){m.layers=[{n:'Couche objet 1',rows:m.objects||Array(hh).fill('.'.repeat(w))}];ch=1}
  if('objects' in m){delete m.objects;ch=1}
  m.layers.forEach((l,i)=>{if(!l.n){l.n='Couche objet '+(i+1);ch=1}if(!Array.isArray(l.rows)){l.rows=Array(hh).fill('.'.repeat(w));ch=1}});
  if(!m.layers.length){m.layers.push({n:'Couche objet 1',rows:Array(hh).fill('.'.repeat(w))});ch=1}
  m.events=m.events||[];m.events.forEach(e=>{if(!e.pages||!e.pages.length){e.pages=[{c:[]}];ch=1}})}
 if(!s.gid){s.gid=newGid();ch=1}
 s.sfx=s.sfx||{};for(const k in DEFSFX)if(!s.sfx[k]){s.sfx[k]=DEFSFX[k];ch=1}
 if(s.money===undefined){s.money='po';ch=1}
 if(was<DATA_VER){s.ver=DATA_VER;ch=1}
 if(ch){P.migrated=was;}return ch};
/* ===== Ressources ajoutées / supprimées dans l'éditeur (en plus des fichiers du projet d'origine) ===== */
P.added=new Map();P.removed=new Set();
P.addFile=(path,blob)=>{const k=P.root+path;P.files.set(k,{name:k,m:0,data:blob});P.added.set(k,blob);P.removed.delete(k);delete P.cache[path.replace(/\.png$/i,'')];delete FSU[path];P.touch()};
P.delFile=path=>{const k=P.root+path;P.files.delete(k);P.added.delete(k);P.removed.add(k);delete P.cache[path.replace(/\.png$/i,'')];delete FSU[path];P.touch()};
P.load=async(blob,fn)=>{
 const f=await Zip.open(blob),sk=[...f.keys()].find(k=>/(^|\/)Data\/system\.json$/.test(k));
 if(!sk)throw Error('Data/system.json introuvable : ce n’est pas un projet RPG-HTML.');
 P.root=sk.slice(0,-'Data/system.json'.length);f.delete('rpgproj.json');
 P.files=f;P.cache={};P.maps={};P.db={};P.dirty=false;
 const J=async k=>JSON.parse(await Zip.text(f.get(P.root+k)));
 P.sys=await J('Data/system.json');P.added=new Map();P.removed=new Set();P.migrated=0;
 for(const n of P.DB)if(f.has(P.root+`Data/${n}.json`))P.db[n]=await J(`Data/${n}.json`);P.db.quests=P.db.quests||{};
 for(const id of P.sys.maps)if(f.has(P.root+`Map/${id}.json`))P.maps[id]=await J(`Map/${id}.json`);
 P.key=fn+':'+blob.size;P.name=fn.replace(/\.(zip|rpgproj)$/i,'');P.migrate();
};
/* liste des ressources d'un dossier, sans extension (ex: P.list('Audio/BGM/')) */
P.list=(pre,ext)=>{const p=P.root+pre;return[...new Set([...P.files.keys()].filter(k=>k.startsWith(p)&&!k.slice(p.length).includes('/')&&(!ext||k.endsWith(ext))).map(k=>k.slice(p.length).replace(/\.[^.]+$/,'')))].sort()};
/* image (null tant qu'elle n'est pas chargée ; P.onimg / P.hook sont appelés ensuite) */
P.img=p=>{
 let c=P.cache[p];if(c)return c.ok?c.im:null;
 const e=P.files.get(P.root+p+'.png'),im=new Image();c=P.cache[p]={im,ok:false};if(!e)return null;
 Zip.read(e).then(b=>{im.onload=()=>{c.ok=true;P.onimg&&P.onimg();P.hook&&P.hook()};im.src=URL.createObjectURL(b)});
 return null;
};
/* carte -> texte (une ligne par rangée, un événement par ligne : lisible et diff-able) */
P.ser=m=>{
 const o={...m},g=o.ground,ly=o.layers||[],ev=o.events||[];delete o.ground;delete o.layers;delete o.objects;delete o.events;
 const L=a=>'[\n'+a.map(x=>'  '+JSON.stringify(x)).join(',\n')+'\n ]';
 return'{\n'+[...Object.entries(o).map(([k,v])=>' '+JSON.stringify(k)+':'+JSON.stringify(v)),' "ground":'+L(g),' "layers":[\n'+ly.map(l=>'  {'+Object.entries(l).filter(([k])=>k!=='rows').map(([k,v])=>JSON.stringify(k)+':'+JSON.stringify(v)).join(',')+',"rows":[\n'+l.rows.map(x=>'   '+JSON.stringify(x)).join(',\n')+'\n  ]}').join(',\n')+'\n ]',' "events":'+L(ev)].join(',\n')+'\n}\n';
};
/* kind : 'zip' (jeu jouable, même structure que l'original) ou 'proj' (idem + manifeste rpgproj.json) */
P.texts=()=>{
 const r=P.root,T={};
 T[r+'Data/system.json']=JSON.stringify(P.sys,null,1);
 for(const n in P.db)T[r+`Data/${n}.json`]=JSON.stringify(P.db[n],null,1);
 for(const id of P.sys.maps)if(P.maps[id])T[r+`Map/${id}.json`]=P.ser(P.maps[id]);
 if(P.files.has(r+'Script/data.js')){ // jeu jouable sans serveur : Data + Map embarqués dans un script
  const D={};for(const k in T)if(/^(Data|Map)\/\w+\.json$/.test(k.slice(r.length)))D[k.slice(r.length)]=JSON.parse(T[k]);
  T[r+'Script/data.js']='/* Généré automatiquement (éditeur / make_manifest.py) : données du jeu pour l\'ouverture sans serveur. Ne pas modifier. */\nwindow.RPG_DATA='+JSON.stringify(D)+';\n';
 }
 return T;
};
P.export=async kind=>{
 const r=P.root,T=P.texts(),out=[];
 for(const[k,e]of P.files){if(P.removed.has(k))continue;if(k.startsWith(r+'Map/')&&k.endsWith('.json')&&!(k in T))continue;out.push(k in T?{name:k,data:T[k]}:e)}
 for(const k in T)if(!P.files.has(k))out.push({name:k,data:T[k]});
 if(kind==='proj')out.unshift({name:'rpgproj.json',data:JSON.stringify({format:'RPGHTML-PROJECT',version:1,name:P.name,root:r,date:new Date().toISOString()})});
 return Zip.write(out);
};
/* Couleur claire dérivée du haut du dégradé (identique à lightOf() du jeu) : sert de contour automatique */
function uiLightOf(top){const c=top.replace("#","");const r=parseInt(c.substr(0,2),16)/255,g=parseInt(c.substr(2,2),16)/255,b=parseInt(c.substr(4,2),16)/255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0,sa=0;const l=.74;if(d){sa=Math.min(1,Math.max(.7,d/(1-Math.abs(2*((mx+mn)/2)-1))));if(mx===r)h=((g-b)/d)%6;else if(mx===g)h=(b-r)/d+2;else h=(r-g)/d+4;h*=60;if(h<0)h+=360}const k=n=>(n+h/30)%12,a=sa*Math.min(l,1-l);const f=n=>l-a*Math.max(-1,Math.min(k(n)-3,9-k(n),1));const hx=x=>Math.round(x*255).toString(16).padStart(2,"0");return"#"+hx(f(0))+hx(f(8))+hx(f(4))}
