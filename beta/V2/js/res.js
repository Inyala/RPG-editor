/* Gestionnaire de ressources : parcourir, importer (avec contrôle des formats), remplacer, renommer, supprimer ; icône du jeu. */
const RES=[
 {p:'Graphics/Characters',l:'Personnages / sprites',img:1,hint:'Feuille de 8 personnages : 12 colonnes × 8 lignes de cases égales (3 images × 4 orientations par personnage). Nom commençant par $ : un seul personnage, 3 × 4 cases. Préfixe ! : sans ombre (coffres, portes).',chk:(w,h,n)=>n.includes('$')?(w%3||h%4?'Un « $ » doit faire 3 colonnes × 4 lignes (largeur multiple de 3, hauteur multiple de 4).':''):(w%12||h%8?'Une feuille normale doit faire 12 colonnes × 8 lignes (largeur multiple de 12, hauteur multiple de 8).':'')},
 {p:'Graphics/Faces',l:'Visages',img:1,hint:'Feuille de 8 visages : 4 colonnes × 2 lignes de cases carrées (ex. 576 × 288).',chk:(w,h)=>w%4||h%2?'Largeur multiple de 4 et hauteur multiple de 2 attendues (4 × 2 visages).':(w/4!==h/2?'Les visages devraient être carrés (largeur/4 = hauteur/2).':'')},
 {p:'Graphics/Tilesets',l:'Tuiles (planches)',img:1,hint:'Largeur 256 ou 512 (tuiles de 32 px) ou 384 / 768 (tuiles de 48 px, dessinées en 32).',chk:w=>![256,384,512,768].includes(w)?'Largeur conseillée : 256, 384, 512 ou 768 px.':''},
 {p:'Graphics/Battlebacks1',l:'Décors de combat — haut',img:1,hint:'Image large (environ 1000 × 740). Couche du dessus.',chk:(w,h)=>w<400?'Image trop petite pour un décor de combat (≥ 400 px de large).':''},
 {p:'Graphics/Battlebacks2',l:'Décors de combat — bas',img:1,hint:'Image large (environ 1000 × 740), souvent avec transparence.',chk:(w,h)=>w<400?'Image trop petite pour un décor de combat (≥ 400 px de large).':''},
 {p:'Graphics/Battlers',l:'Ennemis (combat)',img:1,hint:'Une image par ennemi, fond transparent.',chk:()=>''},
 {p:'Graphics/Animations',l:'Animations',img:1,hint:'Feuille d’animation de compétence.',chk:()=>''},
 {p:'Graphics/Parallaxes',l:'Images de sous-carte',img:1,hint:'Grande image d’arrière-plan (ciel, montagnes…).',chk:(w,h)=>w<320||h<240?'Image plutôt petite (≥ 640 × 480 conseillé).':''},
 {p:'Graphics/Titles1',l:'Titres — fond',img:1,hint:'Image de fond de l’écran-titre (format 4:3 ou 16:9 conseillé).',chk:(w,h)=>w<400?'Image trop petite (≥ 640 px conseillé).':''},
 {p:'Graphics/Titles2',l:'Titres — par-dessus (transparence)',img:1,hint:'Cadre / bordure en PNG transparent, étiré sur l’écran-titre.',chk:()=>''},
 {p:'Graphics/System',l:'Système (fenêtres, icônes)',img:1,hint:'IconSet : 16 colonnes d’icônes de 24 px (384 px de large). Window, GameOver…',chk:(w,h,n)=>n==='IconSet'&&w!==384?'IconSet doit faire 384 px de large (16 icônes de 24 px).':''},
 {p:'Audio/BGM',l:'Musiques (BGM)',aud:1,hint:'ogg conseillé (m4a / mp3 / wav acceptés).'},
 {p:'Audio/BGS',l:'Ambiances (BGS)',aud:1,hint:'Sons d’ambiance en boucle.'},
 {p:'Audio/ME',l:'Jingles (ME)',aud:1,hint:'Courts jingles (victoire, objet…).'},
 {p:'Audio/SE',l:'Effets sonores (SE)',aud:1,hint:'Sons courts (coups, menus…). Format léger conseillé pour le mobile.'}];
const RS={sel:'Graphics/Characters',q:''};
const AUD_EXT=['ogg','m4a','mp3','wav'];
const fmtKB=n=>n>1048576?(n/1048576).toFixed(1)+' Mo':Math.round(n/1024)+' Ko';
const cleanName=n=>n.replace(/\.[^.]+$/,'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\w!$\-]+/g,'_');
const blobImg=b=>new Promise((ok,ko)=>{const u=URL.createObjectURL(b),i=new Image();i.onload=()=>ok(i);i.onerror=()=>ko(Error('image illisible'));i.src=u});
const toPng=async(b,max)=>{const im=await blobImg(b);let w=im.naturalWidth,hh=im.naturalHeight;const c=document.createElement('canvas');c.width=w;c.height=hh;c.getContext('2d').drawImage(im,0,0);return{w,h:hh,blob:await new Promise(r=>c.toBlob(r,'image/png'))}};
function resUsage(name){const j=JSON.stringify([P.sys,P.db,P.maps]);return j.includes('"'+name+'"')||j.includes('/'+name+'"')}
function resRenameRefs(o,n){const f=v=>{if(typeof v==='string'){if(v===o)return n;const i=v.lastIndexOf('/');if(i>0&&v.slice(i+1)===o)return v.slice(0,i+1)+n}return v},w=x=>{if(Array.isArray(x))x.forEach((v,i)=>x[i]=typeof v==='string'?f(v):(w(v),v));else if(x&&typeof x==='object')for(const k in x){const v=x[k];if(typeof v==='string')x[k]=f(v);else w(v)}};w(P.sys);w(P.db);w(P.maps)}
function resFolderFiles(path){const p=P.root+path+'/';return[...P.files.keys()].filter(k=>k.startsWith(p)&&!k.slice(p.length).includes('/')&&!k.endsWith('.txt')).map(k=>k.slice(p.length)).sort((a,b)=>a.localeCompare(b))}
function buildRes(){
 const root=$('res');root.replaceChildren(h('aside',{id:'resside'}),h('section',{id:'resmain'}));refreshRes()}
function refreshRes(){
 if(!P.sys)return;const side=$('resside'),main=$('resmain');if(!side)return;
 side.replaceChildren(h('button',{class:RS.sel==='icon'?'on':'',onclick:()=>{RS.sel='icon';refreshRes()}},'\uE8B9 Icône du jeu'),...RES.map(r=>h('button',{class:RS.sel===r.p?'on':'',onclick:()=>{RS.sel=r.p;refreshRes()}},(r.aud?'\uE8D6 ':'\uE8B9 ')+r.l+' ('+resFolderFiles(r.p).length+')')));
 if(RS.sel==='icon')return iconPanel(main);
 const R=RES.find(r=>r.p===RS.sel)||RES[0],files=resFolderFiles(R.p).filter(f=>!RS.q||f.toLowerCase().includes(RS.q.toLowerCase()));
 const input=h('input',{type:'file',multiple:true,hidden:true,accept:R.aud?'audio/*,.ogg,.m4a,.mp3,.wav':'image/*',onchange:e=>{importFiles(R,[...e.target.files]);e.target.value=''}});
 main.replaceChildren(h('div',{class:'row top'},h('b',{},R.l),h('button',{class:'on',onclick:()=>input.click()},'\uE710 Importer…'),h('input',{type:'search',placeholder:'Filtrer…',value:RS.q,oninput:e=>{RS.q=e.target.value;clearTimeout(RS.tm);RS.tm=setTimeout(refreshRes,250)}}),input),
  h('small',{},R.hint),h('div',{class:'resgrid'},...files.map(f=>resCard(R,f)),!files.length&&h('p',{},'Aucun fichier.')));
 side.querySelectorAll('button').forEach(b=>{});
}
function resCard(R,f){
 const base=f.replace(/\.[^.]+$/,''),ext=f.split('.').pop().toLowerCase(),key=P.root+R.p+'/'+f,e=P.files.get(key),isNew=P.added.has(key);
 const prev=R.aud?h('button',{class:'rprev',onclick:()=>playSnd(R.p+'/',base)},'\uE768'):thumb(()=>R.p+'/'+base,112,84);
 const size=e?(e.us??e.size??(e.data&&e.data.size)??0):0;
 return h('div',{class:'rescard'+(isNew?' new':'')},prev,h('div',{class:'rname',title:f},base),h('small',{},ext.toUpperCase()+(size?' · '+fmtKB(size):'')+(isNew?' · nouveau':'')),
  h('div',{class:'row rbtn'},h('button',{title:'Renommer',onclick:()=>resRename(R,f)},'\uE70F'),h('button',{title:'Remplacer par un autre fichier',onclick:()=>resReplace(R,f)},'\uE72C'),h('button',{title:'Télécharger',onclick:async()=>dl(await Zip.read(e),f)},'\uE896'),h('button',{class:'x',title:'Supprimer',onclick:()=>resDelete(R,f)},'\uE74D')))}
async function resDelete(R,f){const base=f.replace(/\.[^.]+$/,''),used=resUsage(base);
 if(!await Big.ask('Supprimer la ressource','« '+f+' » sera retirée du projet.'+(used?'\n⚠ Elle semble utilisée dans le jeu (base de données ou cartes).':''),'Supprimer','Garder'))return;
 P.delFile(R.p+'/'+f);refreshRes()}
async function resRename(R,f){const base=f.replace(/\.[^.]+$/,''),ext=f.split('.').pop(),n=cleanName(prompt('Nouveau nom (sans extension)',base)||'');if(!n||n===base)return;
 if(P.files.has(P.root+R.p+'/'+n+'.'+ext))return alert('Ce nom existe déjà.');
 const b=await Zip.read(P.files.get(P.root+R.p+'/'+f));P.addFile(R.p+'/'+n+'.'+ext,b);P.delFile(R.p+'/'+f);P.added.set(P.root+R.p+'/'+n+'.'+ext,b);P.removed.delete(P.root+R.p+'/'+n+'.'+ext);
 if(resUsage(base)&&await Big.ask('Références','Mettre à jour les endroits du jeu qui utilisent « '+base+' » ?','Mettre à jour','Non'))resRenameRefs(base,n);P.touch();refreshRes()}
function resReplace(R,f){const i=h('input',{type:'file',accept:R.aud?'audio/*':'image/*',onchange:async e=>{const file=e.target.files[0];if(file)await importFiles(R,[file],f.replace(/\.[^.]+$/,''))}});i.click()}
/* contrôle d'un fichier : renvoie {name,ext,blob,w,h,msgs:[{lvl:'err'|'warn',t}]} */
async function resCheck(R,file,forceName){
 const o={msgs:[],orig:file.name},ext0=(file.name.split('.').pop()||'').toLowerCase();o.name=forceName||cleanName(file.name);
 if(!o.name)o.msgs.push({lvl:'err',t:'Nom de fichier invalide.'});
 if(R.aud){if(!AUD_EXT.includes(ext0))o.msgs.push({lvl:'err',t:'Format audio non pris en charge (ogg, m4a, mp3, wav).'});o.ext=ext0;o.blob=file;if(file.size>8e6)o.msgs.push({lvl:'warn',t:'Fichier lourd ('+fmtKB(file.size)+') : prévoir plus court / ogg pour le mobile.'});o.size=file.size;return o}
 try{const p=await toPng(file);o.blob=p.blob;o.w=p.w;o.h=p.h;o.ext='png';o.size=p.blob.size;const m=R.chk&&R.chk(p.w,p.h,o.name);if(m)o.msgs.push({lvl:'warn',t:m});if(p.blob.size>6e6)o.msgs.push({lvl:'warn',t:'Image lourde ('+fmtKB(p.blob.size)+').'})}
 catch(x){o.msgs.push({lvl:'err',t:'Image illisible.'})}
 return o}
async function importFiles(R,files,forceName){
 if(!files.length)return;Big.busy('Contrôle des fichiers','Analyse de '+files.length+' fichier(s)…');
 const items=[];for(const f of files)items.push(await resCheck(R,f,forceName));Big.hide();
 const d=h('dialog',{class:'pp free'}),close=()=>{d.close();d.remove()};
 const rows=items.map(it=>{const key=P.root+R.p+'/'+it.name+'.'+it.ext,exists=P.files.has(key),bad=it.msgs.some(m=>m.lvl==='err');it.ok=!bad;it.over=exists;
  const prev=it.blob&&!R.aud?(()=>{const c=h('canvas',{width:96,height:72,class:'pv'});blobImg(it.blob).then(im=>{const g=c.getContext('2d'),k=Math.min(96/im.naturalWidth,72/im.naturalHeight);g.drawImage(im,(96-im.naturalWidth*k)/2,(72-im.naturalHeight*k)/2,im.naturalWidth*k,im.naturalHeight*k)});return c})():h('span',{},'\uE8D6');
  return h('div',{class:'improw'+(bad?' bad':'')},prev,h('div',{},h('b',{},it.name+'.'+it.ext),h('small',{},(it.w?it.w+'×'+it.h+' · ':'')+fmtKB(it.size||0)+(exists?' · remplace le fichier existant':'')),...it.msgs.map(m=>h('small',{class:m.lvl},(m.lvl==='err'?'\uE711 ':'\uE7BA ')+m.t)),!it.msgs.length&&h('small',{class:'okm'},'\uE73E Conforme')),
   !bad&&h('label',{},h('input',{type:'checkbox',checked:true,onchange:e=>it.ok=e.target.checked}),' Importer'))});
 d.append(h('div',{class:'row top'},h('b',{},'Importer dans « '+R.l+' »'),h('button',{class:'on',onclick:()=>{let n=0;for(const it of items)if(it.ok){P.addFile(R.p+'/'+it.name+'.'+it.ext,it.blob);n++}close();refreshRes();P.say(n+' fichier(s) importé(s)')}},'\uE73E Importer'),h('button',{onclick:close},'Annuler')),h('small',{},'Les avertissements ne bloquent pas l’import. Les images JPG / WebP sont converties en PNG.'),...rows);
 document.body.append(d);d.showModal()}
/* Icône du jeu : Icon.png à la racine du jeu (carrée, redimensionnée en 512×512) ; sert aussi d'icône de l'onglet du navigateur dans l'éditeur */
async function setIcon(file){
 const im=await blobImg(file),S=512,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),k=Math.max(S/im.naturalWidth,S/im.naturalHeight);g.drawImage(im,(S-im.naturalWidth*k)/2,(S-im.naturalHeight*k)/2,im.naturalWidth*k,im.naturalHeight*k);
 const b=await new Promise(r=>c.toBlob(r,'image/png'));P.addFile('Icon.png',b);applyFavicon();refreshRes()}
async function applyFavicon(){let url='Icon.png';const e=P.files.get(P.root+'Icon.png');if(e){try{url=URL.createObjectURL(await Zip.read(e))}catch{}}
 let l=document.querySelector('link[rel=icon]');if(!l){l=h('link',{rel:'icon',type:'image/png'});document.head.append(l)}l.href=url}
async function iconPanel(main){
 const e=P.files.get(P.root+'Icon.png'),cv=h('canvas',{width:128,height:128,class:'pv'}),input=h('input',{type:'file',accept:'image/*',hidden:true,onchange:async e=>{const f=e.target.files[0];if(f)try{await setIcon(f)}catch(x){alert(x.message)}}});
 if(e){const b=await Zip.read(e),im=await blobImg(b);cv.getContext('2d').drawImage(im,0,0,128,128)}
 main.replaceChildren(h('div',{class:'row top'},h('b',{},'Icône du jeu')),h('div',{class:'row'},cv,h('div',{},h('p',{},e?'Icon.png (à la racine du jeu)':'Aucune icône : le jeu n’en a pas encore.'),h('button',{class:'on',onclick:()=>input.click()},'\uE8B9 Changer l’icône…'),input)),
  h('small',{},'Image carrée conseillée (512 × 512, PNG). Une image non carrée est recadrée au centre puis redimensionnée à 512 × 512. Elle sert d’icône de l’onglet du jeu et de l’éditeur, et d’icône d’écran d’accueil sur mobile.'))}
