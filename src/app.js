{
/* ---------- utilitaires ---------- */
const P=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d)};
const F=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const add=(d,n)=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()+n);return x};
const U=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate());
const diff=(a,b)=>Math.round((U(a)-U(b))/864e5);
const fmt=(d,o)=>d.toLocaleDateString('fr-FR',o||{day:'numeric',month:'long',year:'numeric'});
const fmtS=d=>d.toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
const TODAY=()=>{const n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate())};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const mmss=s=>{s=Math.max(0,Math.round(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0')};
const hm=iso=>new Date(iso).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
const srtR=(a,b)=>(a.date+(a.time||''))<(b.date+(b.time||''))?-1:1;

/* ---------- état ---------- */
const DEF={ddr:'',conv:41,rang:1,name:'',recDone:{},checks:{},custom:[],poidsAvant:null,taille:null};
let profile={...DEF},rdvs=[],docs=[],journal={},questions=[],prenoms=[],sessions=[];
let mode='init',db=null,assets=null,downloads=null,base=null,profileLoaded=false;
let sel=TODAY(),calMonth=new Date(TODAY().getFullYear(),TODAY().getMonth(),1),calSel=TODAY(),recFilter='tout',docFilter='tout',wkOff=0,listTab='maman',nameFilter='tous';

const ddr=()=>profile.ddr?P(profile.ddr):TODAY();
const termDays=()=>Number(profile.conv)===40?280:287;
const terme=()=>add(ddr(),termDays());
const saOf=d=>{const n=diff(d,ddr());return{n,w:Math.floor(n/7),j:((n%7)+7)%7}};
const saTxt=d=>{const s=saOf(d);return s.n<0?'–':s.w+' SA'+(s.j?' + '+s.j+' j':'')};
const dSA=w=>add(ddr(),Math.round(w*7));

/* ---------- calendrier recommandé (repères France) ---------- */
const REC=[
 {id:'decl',c:'Consultation',t:"1er examen prénatal et déclaration de grossesse",f:6,to:14,d:"Avec un médecin ou une sage-femme, avant la fin du 3e mois. Le praticien transmet la déclaration à la CPAM et à la CAF, et prescrit le bilan sanguin et la 1re échographie."},
 {id:'bio1',c:'Analyses',t:"Bilan sanguin du 1er trimestre",f:6,to:14,d:"Sur prescription : groupe sanguin, recherche d'agglutinines irrégulières, sérologies (toxoplasmose, rubéole, syphilis…) et autres examens selon le praticien. Si vous n'êtes pas immunisée contre la toxoplasmose, une sérologie est refaite chaque mois."},
 {id:'mater',c:'Démarche',t:"Inscription à la maternité",f:6,to:14,d:"Selon les villes, les places partent tôt : à faire dès le 1er trimestre."},
 {id:'echo1',c:'Échographie',t:"Échographie du 1er trimestre",f:11,to:14,d:"Entre 11 SA et 13 SA + 6 j : datation de la grossesse et mesure de la clarté nucale. Le dépistage combiné de la trisomie 21 (avec une prise de sang) vous est proposé."},
 {id:'epp',c:'Préparation',t:"Entretien prénatal précoce",f:10,to:22,d:"Obligatoire depuis 2020, avec une sage-femme ou un médecin, une fois la déclaration faite. Point sur vos besoins, votre projet de naissance et l'organisation du suivi."},
 {id:'grippe',c:'Vaccin',t:"Vaccins grippe et Covid-19 (pendant la saison)",f:4,to:41,season:true,d:"Recommandés à l'automne et en hiver quel que soit le terme. À évoquer à votre prochaine consultation si la campagne est en cours."},
 {id:'c4',c:'Consultation',t:"Consultation prénatale du 4e mois",f:15,to:20,d:"Consultations mensuelles obligatoires à partir du 4e mois (7 au total avec la première). Les SA indiquées sont approximatives."},
 {id:'dent',c:'Consultation',t:"Examen bucco-dentaire de prévention",f:15,to:41,postEnd:26,d:"Ouvert à partir du 4e mois et jusqu'à 6 mois après l'accouchement, pris en charge à 100 % sans avance de frais."},
 {id:'c5',c:'Consultation',t:"Consultation prénatale du 5e mois",f:20,to:24},
 {id:'echo2',c:'Échographie',t:"Échographie du 2e trimestre (morphologique)",f:20,to:25,d:"Vers 22 SA (entre 20 et 24 SA + 6 j) : étude de la morphologie et de la croissance."},
 {id:'coq',c:'Vaccin',t:"Vaccin contre la coqueluche",f:20,to:37,d:"Recommandé à chaque grossesse, de préférence entre 20 et 36 SA, pour protéger le nourrisson."},
 {id:'cent',c:'Info',t:"Prise en charge à 100 % par l'Assurance maladie",f:24,to:24.2,info:true,d:"À partir du 1er jour du 6e mois et jusqu'au 12e jour après l'accouchement, vos soins remboursables sont pris en charge à 100 % (tarif de base). La date exacte figure sur votre calendrier CPAM."},
 {id:'c6',c:'Consultation',t:"Consultation prénatale du 6e mois",f:24,to:29},
 {id:'hgpo',c:'Analyses',t:"Dépistage du diabète gestationnel (si prescrit)",f:24,to:29,d:"HGPO entre 24 et 28 SA, en cas de facteurs de risque, sur prescription."},
 {id:'prep',c:'Préparation',t:"Préparation à la naissance et à la parentalité (7 séances)",f:24,to:39,d:"Séances avec une sage-femme, prises en charge par l'Assurance maladie. À réserver tôt."},
 {id:'c7',c:'Consultation',t:"Consultation prénatale du 7e mois",f:29,to:33},
 {id:'echo3',c:'Échographie',t:"Échographie du 3e trimestre",f:30,to:36,d:"Entre 30 et 35 SA + 6 j : croissance du bébé, position, placenta."},
 {id:'vrs',c:'Vaccin',t:"Vaccin VRS / bronchiolite (selon la saison)",f:32,to:37,d:"Une dose entre 32 et 36 SA, uniquement pendant la campagne saisonnière (ouverte en septembre en 2025). Hors campagne, la protection passe par un traitement donné au nourrisson : à voir avec votre sage-femme."},
 {id:'anest',c:'Consultation',t:"Consultation d'anesthésie",f:32,to:37,d:"Obligatoire avant un accouchement en maternité, en général au 8e mois."},
 {id:'c8',c:'Consultation',t:"Consultation prénatale du 8e mois",f:33,to:37},
 {id:'strep',c:'Analyses',t:"Prélèvement vaginal (streptocoque B)",f:34,to:38,d:"Fin de grossesse, sur prescription."},
 {id:'conge',c:'Démarche',t:"Début du congé maternité (estimation)",info:true,conge:true,d:"6 semaines avant la date présumée d'accouchement pour un 1er ou 2e enfant, 8 semaines à partir du 3e. Une partie du congé prénatal peut être reportée après la naissance sur avis médical. À confirmer avec votre employeur et la CPAM."},
 {id:'c9',c:'Consultation',t:"Consultation prénatale du 9e mois",f:37,to:41},
 {id:'naiss',c:'Démarche',t:"Déclaration de naissance en mairie",post:true,f:0,to:1,d:"Dans les 5 jours qui suivent l'accouchement (souvent faite depuis la maternité)."},
 {id:'epnp',c:'Après la naissance',t:"Entretien postnatal précoce",post:true,f:4,to:9,d:"Obligatoire, avec une sage-femme ou un médecin, entre la 4e et la 8e semaine après l'accouchement."},
 {id:'expost',c:'Après la naissance',t:"Examen postnatal",post:true,f:0,to:9,d:"Dans les 8 semaines qui suivent l'accouchement."}
];
const CATS=['Consultation','Échographie','Analyses','Vaccin','Préparation','Démarche','Après la naissance'];
const win=r=>{
 if(r.conge){const s=add(terme(),-7*(Number(profile.rang)>=3?8:6));return{s,e:s}}
 if(r.post){return{s:add(terme(),r.f*7),e:add(terme(),r.to*7-1)}}
 const s=dSA(r.f);let e=add(dSA(r.to),-1);if(r.postEnd)e=add(terme(),r.postEnd*7);if(e<s)e=s;return{s,e}};
const inSeason=d=>{const m=d.getMonth();return m>=9||m<=1};
function status(r){
 if(r.info)return['info','Repère'];
 if(profile.recDone?.[r.id])return['fait','Fait'];
 const L=rdvs.filter(x=>x.recId===r.id).sort(srtR),t=TODAY();
 if(L.some(x=>P(x.date)<t))return['fait','Fait'];
 if(L.length)return['plan','Planifié le '+fmtS(P(L[0].date))];
 const{s,e}=win(r);
 if(r.season&&!inSeason(t))return['avenir','Hors saison'];
 if(t>e)return['depasse','Période passée'];
 if(diff(s,t)<=21)return['prendre','À prendre'];
 return['avenir','À venir']}

/* ---------- développement du bébé (sante.fr, calendrier de grossesse, 2026) ---------- */
const WEEKS={
4:['0,2 mm','',"Nidation : l'œuf se fixe dans la paroi de l'utérus.","Retard de règles, test positif, premiers symptômes (nausées…)."],
5:['≈ 1 mm','',"L'embryon est désormais fixé à la paroi utérine.",""],
6:['5 mm','1 g',"Il ressemble à un petit têtard. Le développement du crâne et des membres débute ; l'échange sanguin avec le placenta n'est pas encore en place.","La grossesse est visible à l'échographie."],
7:['≈ 10 mm','≈ 1,5 g',"Le cerveau, les yeux et les oreilles se forment, le visage se structure. Le tube cardiaque, futur cœur, bat 2 à 3 fois plus vite que le vôtre.","Seins plus volumineux, essoufflement possible lié à l'augmentation du volume sanguin."],
8:['≈ 15 mm','1,7 g',"Les organes du ventre se mettent en place, les yeux et la bouche se dessinent. Il commence à bouger, de façon encore imperceptible.","Fatigue, constipation, varices possibles : reposez-vous et surélevez vos jambes dans la journée."],
9:['22 mm','2,5 g',"Son appareil digestif est en place, ses doigts et orteils se forment, son squelette et certains muscles se constituent.","Pensez au 1er examen prénatal avant la fin du 1er trimestre s'il n'est pas fait."],
10:['29 à 30 mm','≈ 11 g',"Son système nerveux et sa moelle épinière se structurent ; ses organes vitaux sont en place.","Le ventre s'arrondit : privilégiez une alimentation équilibrée."],
11:['4 cm','18 g',"Son visage continue de se transformer et ses organes génitaux sont formés.","Le ventre commence à se voir."],
12:['≈ 5 cm','28 g',"Il bouge bras et jambes par réflexe. Sa circulation sanguine est autonome et le placenta fonctionne.",""],
13:['≈ 7 cm','45 g',"L'embryon devient un fœtus. Le bassin et les côtes se forment, les os se solidifient ; goût, odorat et toucher s'éveillent.",""],
14:['8,5 cm','65 g',"Son sexe est identifiable. Il plie et déplie bras et jambes et peut sucer son pouce.","Garder une activité physique pendant la grossesse est important."],
15:['11 cm','110 g',"Foie, rate et reins peuvent fonctionner, les intestins s'allongent. Il commence même à bâiller.",""],
16:['13 cm','135 g',"Son cerveau a ses principales structures et son visage est achevé ; le lanugo, duvet protecteur de la peau, apparaît.","Nausées et vomissements disparaissent ; attention aux malaises hypoglycémiques."],
17:['16 cm','160 g',"Il bouge de plus en plus et commence à déglutir ; cheveux, cils et sourcils apparaissent.",""],
18:['18 cm','≈ 200 g',"Ses paupières commencent à bouger et il peut distinguer une lumière vive.",""],
19:['21 cm','255 g',"Son corps est désormais proportionné ; ses reins fonctionnent et le méconium se forme dans son intestin.",""],
20:['23 cm','345 g',"Très mobile, il change facilement de position ; système nerveux et muscles se développent.","Vous sentez bébé bouger ; envies fréquentes d'uriner."],
21:['≈ 25 cm','≈ 420 g',"Son système nerveux, de plus en plus sensible, permet d'interagir avec lui.","Vous pouvez commencer la préparation à la naissance (maternité, PMI ou libéral)."],
22:['27 cm','≈ 500 g',"Il est sensible aux bruits extérieurs, ses sens s'affinent.",""],
23:['29 cm','575 g',"Sa peau se couvre de vernix caseosa, qui la protège.","Dormir sur le côté gauche est souvent plus confortable ; un coussin sous le ventre soulage le dos."],
24:['31 cm','660 g',"Il bâille, suce son pouce, joue avec ses pieds ; ses mouvements deviennent volontaires et coordonnés.",""],
25:['32 cm','765 g',"Ses mensurations suivent désormais son patrimoine génétique ; ses dents de lait se mettent en place dans la mâchoire.","Digestion ralentie, essoufflement et mal de dos possibles."],
26:['33 cm','890 g',"Ses alvéoles pulmonaires sont formées, encore remplies de liquide amniotique.",""],
27:['34 cm','1 030 g',"Il dépasse 1 kg, dort environ 18 h par jour et commence à cligner des yeux.",""],
28:['35 cm','1 130 g',"Ses yeux s'ouvrent ; le liquide amniotique est renouvelé toutes les 3 heures.",""],
29:['37 cm','1,25 kg',"Les connexions entre son cerveau et ses nerfs se mettent en place.","Reposez-vous et buvez de l'eau. Des contractions peuvent survenir après un effort ou le soir : contactez votre médecin ou sage-femme si vous en avez plus de 5 par jour."],
30:['38 cm','≈ 1,4 kg',"Il réagit à la palpation, perçoit les changements de lumière ; son ouïe est développée.",""],
31:['≈ 40 cm','> 1,5 kg',"Il grossit plus vite et découvre le goût à travers le liquide amniotique.",""],
32:['41,5 cm','1,7 kg',"Ses reins et son intestin fonctionnent ; ses poumons ne sont pas encore totalement matures.",""],
33:['43 cm','≈ 2 kg',"Plus à l'étroit, il bouge moins facilement et se place peut-être déjà tête en bas.","Envies d'uriner et insomnies plus fréquentes."],
34:['≈ 45 cm','> 2 kg',"Ses principaux organes fonctionnent ; il produit des enzymes utiles à la digestion.","S'il n'a pas encore la tête en bas, votre sage-femme peut vous montrer des exercices."],
35:['46 cm','2,38 kg',"Le réflexe de succion se met en place.",""],
36:['47 cm','2,68 kg',"Il a pris du poids et est prêt à vivre hors de l'utérus.",""],
37:['49 cm','> 2,9 kg',"Dans 95 % des cas il a la tête en bas et descend dans le bassin ; il ne serait plus prématuré.","Pesanteur pelvienne : préparez votre sac pour la maternité."],
38:['50 cm','≈ 3 kg',"Il bouge un peu moins mais vous percevez ses mouvements.","Contractions plus fréquentes mais irrégulières, sommeil difficile."],
39:['50 cm','3,3 kg',"La maturation pulmonaire est terminée.","Vous pouvez perdre le bouchon muqueux."],
40:['51,5 cm','≈ 3,4 kg',"Son squelette est terminé ; cerveau et système nerveux continueront de mûrir après la naissance.",""],
41:['52 cm','≈ 3,5 kg',"Dépassement du terme : la sage-femme ou le médecin vous surveille de près.",""]};

/* ---------- listes à cocher ---------- */
const LISTS={
 maman:{t:'Valise maman',n:"La maternité donne souvent sa propre liste : elle prime.",i:["Dossier médical, échographies et résultats","Carte Vitale, carte de mutuelle, pièce d'identité","Carte de groupe sanguin","Chemises de nuit ou t-shirts amples","Soutiens-gorge d'allaitement","Culottes jetables ou en filet","Serviettes hygiéniques spéciales maternité","Trousse de toilette, serviette","Chaussons, gilet chaud","Chargeur de téléphone","Eau et petites collations","Tenue confortable pour la sortie"]},
 bebe:{t:'Valise bébé',n:"Prévoir des tailles naissance et 1 mois.",i:["Bodies","Pyjamas","Bonnet et chaussettes","Gigoteuse","Langes en tissu","Couverture ou nid d'ange pour la sortie","Siège auto (cosy) pour le retour"]},
 equip:{t:'Équipement',n:"",i:["Lit ou berceau avec matelas ferme et adapté","Siège auto","Poussette","Table ou matelas à langer","Baignoire","Porte-bébé ou écharpe","Thermomètre","Babyphone"]},
 demarches:{t:'Démarches',n:"",i:["Déclaration de grossesse faite (CPAM et CAF)","Inscription à la maternité","Prévenir l'employeur","Se renseigner sur le mode de garde (crèche, assistante maternelle) auprès de la mairie, à faire tôt","Reconnaissance anticipée en mairie (si parents non mariés)","Congés du conjoint : prévenir son employeur","Choisir le médecin ou le pédiatre de bébé","Mutuelle : prévoir l'ajout de bébé","Après la naissance : déclaration en mairie dans les 5 jours","Après la naissance : déclarer la naissance à la CAF et à la CPAM"]}};
const listItems=k=>[...LISTS[k].i.map((t,j)=>({id:k+'-'+j,t})),...(profile.custom||[]).filter(c=>c.l===k).map(c=>({id:c.id,t:c.t,custom:true}))];

/* ---------- stockage ---------- */
const LS='neuflunes-v1';
function lsLoad(){try{const o=JSON.parse(localStorage.getItem(LS)||'null');if(o){profile={...DEF,...o.profile};rdvs=o.rdvs||[];journal=o.journal||{};questions=o.questions||[];prenoms=o.prenoms||[];sessions=o.sessions||[]}}catch(e){}}
function lsSave(){try{localStorage.setItem(LS,JSON.stringify({profile,rdvs,journal,questions,prenoms,sessions}))}catch(e){toast("Stockage du téléphone plein ou indisponible")}}
const clean=o=>JSON.parse(JSON.stringify(o));
const pref=()=>db.doc(base+'/profile');
const ARR={rdv:[()=>rdvs,v=>rdvs=v],questions:[()=>questions,v=>questions=v],prenoms:[()=>prenoms,v=>prenoms=v],sessions:[()=>sessions,v=>sessions=v]};
async function putItem(c,o){if(mode==='db'){const{id,...b}=o;await pref().collection(c).doc(id).set(clean(b))}else{const a=[...ARR[c][0]()],i=a.findIndex(x=>x.id===o.id);i<0?a.push(o):a[i]=o;ARR[c][1](a);lsSave();renderAll()}}
async function delItem(c,id){if(mode==='db')await pref().collection(c).doc(id).delete();else{ARR[c][1](ARR[c][0]().filter(x=>x.id!==id));lsSave();renderAll()}}
async function saveProfile(){if(mode==='db')await pref().set(clean(profile));else{lsSave();renderAll()}}
async function setProfile(p){profile={...profile,...p};renderAll();try{await saveProfile()}catch(err){toast('Échec : '+(err?.message||err))}}
async function putJournal(date,o){if(mode==='db')await pref().collection('journal').doc(date).set(clean(o));else{journal[date]=o;lsSave();renderAll()}}
const IDB={h:null,
 open(){return this.h||(this.h=new Promise((res,rej)=>{const r=indexedDB.open('neuflunes',1);r.onupgradeneeded=()=>r.result.createObjectStore('docs',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}))},
 async tx(m,f){const d=await this.open();return new Promise((res,rej)=>{const t=d.transaction('docs',m),q=f(t.objectStore('docs'));t.oncomplete=()=>res(q?.result);t.onerror=()=>rej(t.error)})},
 all(){return this.tx('readonly',o=>o.getAll())},put(x){return this.tx('readwrite',o=>o.put(x))},del(id){return this.tx('readwrite',o=>o.delete(id))}};
let idbOk=false;const blobUrls=new Map();
const blobUrl=d=>{if(!d.blob)return'';if(!blobUrls.has(d.id))blobUrls.set(d.id,URL.createObjectURL(d.blob));return blobUrls.get(d.id)};
const fileUrl=d=>d.assetId?'/_blob/'+encodeURIComponent(d.assetId):blobUrl(d);
const canUpload=()=>mode==='db'?!!assets:idbOk;
async function putDoc(d){if(mode==='db'){const{id,...b}=d;await pref().collection('docs').doc(id).set(clean(b))}else{await IDB.put(d);docs=await IDB.all();renderAll()}}
async function removeDoc(d){if(mode==='db'){if(d.assetId&&assets)await assets.delete(d.assetId);await pref().collection('docs').doc(d.id).delete()}else{await IDB.del(d.id);docs=await IDB.all();renderAll()}}
async function storeFile(f,meta){const a=mode==='db'?await assets.upload(f):null;await putDoc({id:newId(),...(a?{assetId:a.id}:{blob:f}),name:f.name,type:(a&&a.contentType)||f.type,size:(a&&a.sizeBytes)||f.size,added:new Date().toISOString(),...meta})}

function toast(t){const e=$('toast');e.textContent=t;e.classList.remove('hide');clearTimeout(toast.h);toast.h=setTimeout(()=>e.classList.add('hide'),3200)}
function banner(t){$('bannerTxt').textContent=t||'';$('banner').classList.toggle('hide',!t)}

/* ---------- fichiers : calendrier .ics, partage, téléchargement ---------- */
const icsEsc=s=>String(s||'').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
const icsD=d=>F(d).replace(/-/g,'');
function ics(list){
 const now=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
 const pend=questions.filter(q=>!q.done).map(q=>'- '+q.text).join('\n');
 const next=rdvs.filter(x=>P(x.date)>=TODAY()).sort(srtR)[0];
 const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Neuf lunes//FR','CALSCALE:GREGORIAN','METHOD:PUBLISH'];
 for(const x of list){const d=P(x.date);L.push('BEGIN:VEVENT','UID:'+x.id+'@neuflunes','DTSTAMP:'+now);
  if(x.time){const[h,m]=x.time.split(':').map(Number),e=new Date(d.getFullYear(),d.getMonth(),d.getDate(),h+1,m),t=s=>String(s).padStart(2,'0');L.push('DTSTART:'+icsD(d)+'T'+t(h)+t(m)+'00','DTEND:'+icsD(e)+'T'+t(e.getHours())+t(e.getMinutes())+'00')}
  else L.push('DTSTART;VALUE=DATE:'+icsD(d),'DTEND;VALUE=DATE:'+icsD(add(d,1)));
  L.push('SUMMARY:'+icsEsc(x.label),'LOCATION:'+icsEsc(x.where),'DESCRIPTION:'+icsEsc([x.who,x.notes,next&&next.id===x.id&&pend?'Questions à poser :\n'+pend:''].filter(Boolean).join('\n')));
  L.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+icsEsc(x.label),'TRIGGER:-P1D','END:VALARM');
  if(x.time)L.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+icsEsc(x.label),'TRIGGER:-PT2H','END:VALARM');
  L.push('END:VEVENT')}
 L.push('END:VCALENDAR');return L.join('\r\n')}
async function saveFile(name,blob){
 if(downloads){try{await downloads.save({filename:name,data:blob});return true}catch(e){toast('Téléchargement refusé ou impossible');return false}}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);return true}
async function shareFile(name,blob,text){
 const f=new File([blob],name,{type:blob.type});
 if(!window.claude&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f],title:name,text});return}catch(e){if(e.name==='AbortError')return}}
 await saveFile(name,blob)}
const addToCal=list=>{if(!list.length){toast('Aucun rendez-vous à ajouter');return}saveFile(list.length===1?'rdv-'+list[0].date+'.ics':'rendez-vous-grossesse.ics',new Blob([ics(list)],{type:'text/calendar'}))};

/* ---------- rendu : anneau ---------- */
function ring(d){
 const svg=$('ring'),cx=130,cy=130,r=96,tot=termDays(),n=Math.max(0,Math.min(tot,saOf(d).n));
 const pt=(a,rr)=>[cx+rr*Math.sin(a),cy-rr*Math.cos(a)];
 const arc=(a0,a1,rr)=>{const[x0,y0]=pt(a0,rr),[x1,y1]=pt(a1,rr);return`M${x0.toFixed(1)} ${y0.toFixed(1)}A${rr} ${rr} 0 ${a1-a0>Math.PI?1:0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`};
 const A=days=>2*Math.PI*days/tot;
 let s='';
 [[0,105],[105,203],[203,tot]].forEach(([a,b],i)=>s+=`<path d="${arc(A(a)+.02,A(b)-.02,r)}" fill="none" stroke="rgba(255,244,248,${.16+i*.06})" stroke-width="18" stroke-linecap="round"/>`);
 if(n>0)s+=`<path d="${arc(0,Math.max(A(n),.04),r)}" fill="none" stroke="#f2a33a" stroke-width="18" stroke-linecap="round"/>`;
 for(let w=0;w<=Math.floor(tot/7);w++){const[x0,y0]=pt(A(w*7),r-14),[x1,y1]=pt(A(w*7),r-(w%4?18:22));s+=`<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="rgba(255,244,248,.5)" stroke-width="1.5"/>`}
 [[12,'Écho 1'],[22,'Écho 2'],[32,'Écho 3']].forEach(([w,l])=>{const[x,y]=pt(A(w*7),r),[tx,ty]=pt(A(w*7),r+24);s+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="#fff4f8" stroke="#8a2a52" stroke-width="2"/><text x="${tx.toFixed(1)}" y="${(ty+4).toFixed(1)}" text-anchor="middle" font-size="12" fill="#fff4f8" font-family="Outfit">${l}</text>`});
 const[mx,my]=pt(A(n),r);s+=`<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="11" fill="#fff4f8"/><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="5" fill="#8a2a52"/>`;
 const g=Math.min(1,.35+n/tot*.75);
 s+=`<g transform="translate(130 122) scale(${g.toFixed(2)})"><circle r="44" fill="rgba(255,244,248,.1)"/><path d="M-6-26c16-6 32 6 30 22-1 12-10 18-16 26-6 8-20 10-28 2-6-6-4-14 2-18-12-2-16-18-6-26 4-4 12-6 18-6z" fill="#f7c6a8"/><circle cx="4" cy="-14" r="13" fill="#f7c6a8"/><circle cx="8" cy="-16" r="2" fill="#5c1a37"/></g>`;
 s+=`<text x="130" y="196" text-anchor="middle" font-size="15" fill="#fff4f8" font-family="Outfit">${Math.round(n/tot*100)} % du chemin</text>`;
 svg.innerHTML=s}

/* ---------- rendu : aujourd'hui ---------- */
const SYM=['Nausées','Fatigue','Seins sensibles','Maux de tête','Crampes','Ballonnements','Constipation','Envies','Insomnie','Vertiges','Mal de dos','Humeur changeante','Pertes','Saignements'];
let jSym=new Set();
function rdvLi(x){
 const d=P(x.date),next=rdvs.filter(r=>P(r.date)>=TODAY()).sort(srtR)[0],pend=next&&next.id===x.id?questions.filter(q=>!q.done).length:0;
 return`<li><div class="date"><b>${d.getDate()}</b><small>${d.toLocaleDateString('fr-FR',{month:'short'})}</small></div><div class="grow"><b>${esc(x.label)}</b><div class="muted">${[x.time,x.who,x.where].filter(Boolean).map(esc).join(' · ')}${x.time||x.who||x.where?' · ':''}${esc(saTxt(d))}</div>${pend?`<div class="muted">${pend} question${pend>1?'s':''} à poser</div>`:''}${x.notes?`<div class="muted" style="white-space:pre-wrap">${esc(x.notes)}</div>`:''}</div><div style="display:flex;flex-direction:column;gap:6px"><button class="btn sm ghost" type="button" data-edit="${esc(x.id)}">Modifier</button>${P(x.date)>=TODAY()?`<button class="btn sm alt" type="button" data-ics="${esc(x.id)}">Calendrier</button>`:''}</div></li>`}
function renderWeek(){
 const base=Math.max(4,Math.min(41,saOf(sel).w)),w=Math.max(4,Math.min(41,base+wkOff)),x=WEEKS[w];
 $('wkCard').innerHTML=`<div class="wk"><button class="btn ghost sm" type="button" id="wkPrev" aria-label="Semaine précédente" ${w<=4?'disabled':''}>‹</button><h3 style="margin:0;text-align:center">${profile.name?esc(profile.name):'Votre bébé'} à ${w} SA${wkOff?'':' · cette semaine'}</h3><button class="btn ghost sm" type="button" id="wkNext" aria-label="Semaine suivante" ${w>=41?'disabled':''}>›</button></div>
 <div class="size">${x[0]?`<div><b>${x[0]}</b><span>taille</span></div>`:''}${x[1]?`<div><b>${x[1]}</b><span>poids</span></div>`:''}</div>
 <p style="margin:4px 0">${esc(x[2])}</p>${x[3]?`<p class="muted" style="margin:6px 0 0">Pour vous : ${esc(x[3])}</p>`:''}
 <p class="src">Source : <a href="https://www.sante.fr/le-calendrier-de-grossesse">sante.fr, calendrier de grossesse</a> (AFPA d'après le CNGOF). Mesures moyennes indicatives.</p>`}
function renderQuestions(){
 const pend=questions.filter(q=>!q.done).sort((a,b)=>a.created<b.created?-1:1),done=questions.filter(q=>q.done).sort((a,b)=>a.done<b.done?1:-1);
 const next=rdvs.filter(r=>P(r.date)>=TODAY()).sort(srtR)[0];
 $('qList').innerHTML=(next?`<p class="muted" style="margin:0 0 6px">Prochain RDV : ${esc(next.label)}, le ${esc(fmt(P(next.date),{day:'numeric',month:'long'}))}</p>`:'')+(pend.length?pend.map(q=>`<label class="q"><input type="checkbox" data-q="${esc(q.id)}"><span>${esc(q.text)}</span></label>`).join(''):'<p class="muted" style="margin:0">Aucune question en attente.</p>');
 $('qDone').innerHTML=done.length?done.slice(0,30).map(q=>`<div class="q done"><input type="checkbox" checked data-q="${esc(q.id)}" aria-label="Remettre en attente"><span>${esc(q.text)}</span><button class="btn sm ghost" type="button" data-qdel="${esc(q.id)}" style="margin-inline-start:auto">Suppr.</button></div>`).join(''):'<p class="muted">Aucune pour l\'instant.</p>'}
function renderToday(){
 const t=TODAY(),d=sel,s=saOf(d),T=terme(),left=diff(T,t);
 $('hDate').textContent=(diff(d,t)===0?"Aujourd'hui, ":'')+fmt(d,{weekday:'long',day:'numeric',month:'long'});
 $('hSA').textContent=!profile.ddr?'Bienvenue':s.n<0?'Avant la grossesse':s.w+' SA'+(s.j?' + '+s.j+' j':'');
 const tri=s.w<15?'1er trimestre':s.w<29?'2e trimestre':'3e trimestre';
 $('hSub').textContent=!profile.ddr?'Indiquez votre date de début de grossesse dans « Ma grossesse ».':s.n<0?'':`Jour ${s.n} depuis les dernières règles · ${tri}`+(profile.name?` · ${profile.name}`:'');
 $('hTri').innerHTML=`<i style="width:${Math.max(0,Math.min(100,s.n/termDays()*100))}%"></i>`;
 const nx=rdvs.filter(x=>P(x.date)>=t).sort(srtR)[0];
 $('hKpi').innerHTML=profile.ddr?`<div><b>${esc(fmt(T,{day:'numeric',month:'short',year:'numeric'}))}</b><span>terme prévu (${profile.conv} SA)</span></div><div><b>${left>=0?left+' j':'–'}</b><span>avant le terme</span></div>`+(nx?`<div><b>${esc(fmtS(P(nx.date)))}</b><span>prochain RDV</span></div>`:''):'';
 ring(d);
 const mon=add(d,-((d.getDay()+6)%7));let h=`<button class="nav" type="button" id="sPrev" aria-label="Semaine précédente">‹</button>`;
 for(let i=0;i<7;i++){const x=add(mon,i),q=saOf(x);h+=`<button class="d${diff(x,t)===0?' today':''}" type="button" data-day="${F(x)}" aria-pressed="${diff(x,d)===0}"><small>${x.toLocaleDateString('fr-FR',{weekday:'short'}).replace('.','')}</small><b>${x.getDate()}</b><small>${profile.ddr&&q.n>=0?q.w+'+'+q.j:''}</small></button>`}
 $('strip').innerHTML=h+`<button class="nav" type="button" id="sNext" aria-label="Semaine suivante">›</button>`;
 renderWeek();
 const todo=profile.ddr?REC.filter(r=>{const k=status(r)[0];return k==='prendre'||k==='depasse'}).sort((a,b)=>win(a).s-win(b).s):[];
 $('tTodo').innerHTML=todo.length?`<ul class="list">${todo.slice(0,6).map(r=>{const[k,l]=status(r),w=win(r);return`<li><div class="grow"><b>${esc(r.t)}</b><div class="muted">${esc(fmtS(w.s))} → ${esc(fmtS(w.e))}</div></div><div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end"><span class="tag st-${k}">${l}</span><button class="btn sm alt" type="button" data-plan="${r.id}">Planifier</button></div></li>`}).join('')}</ul>`+(todo.length>6?`<p class="muted"><a href="#rendez-vous">Voir les ${todo.length} éléments</a></p>`:''):`<p class="muted">Rien d'urgent : tout ce qui est ouvert est planifié ou fait.</p>`;
 const up=rdvs.filter(x=>P(x.date)>=t).sort(srtR).slice(0,4);
 $('tNext').innerHTML=up.length?up.map(rdvLi).join(''):`<li class="muted">Aucun rendez-vous à venir.</li>`;
 renderQuestions();
 const jd=F(d),j=journal[jd]||{};
 $('jTitle').textContent='Journal du '+fmt(d,{day:'numeric',month:'long'});
 if(renderToday.jFor!==jd||!document.activeElement?.closest?.('#v-aujourdhui .card')){renderToday.jFor=jd;jSym=new Set(j.sym||[]);$('jPoids').value=j.poids??'';$('jHumeur').value=j.humeur||'';$('jNote').value=j.note||''}
 $('jSym').innerHTML=SYM.map(x=>`<button class="chip" type="button" data-sym="${esc(x)}" aria-pressed="${jSym.has(x)}">${esc(x)}</button>`).join('');
 const ws=Object.entries(journal).filter(([k,v])=>v.poids).sort();
 $('jPoidsTrend').textContent=ws.length>=2?`Poids : ${ws[0][1].poids} kg le ${fmtS(P(ws[0][0]))} → ${ws.at(-1)[1].poids} kg le ${fmtS(P(ws.at(-1)[0]))}`:ws.length?`Dernier poids : ${ws[0][1].poids} kg`:'';
 const ld=realDocs().sort((a,b)=>(b.added||'')<(a.added||'')?-1:1).slice(0,3);
 $('tDocs').innerHTML=ld.length?ld.map(docRow).join(''):`<p class="muted">Aucun document pour l'instant.</p>`}

/* ---------- rendu : calendrier ---------- */
function renderCal(){
 const m=calMonth,t=TODAY();
 $('cMonth').textContent=m.toLocaleDateString('fr-FR',{month:'long',year:'numeric'}).replace(/^./,c=>c.toUpperCase());
 const start=add(m,-((m.getDay()+6)%7)),opens={};
 if(profile.ddr)REC.forEach(r=>{const k=F(win(r).s);(opens[k]=opens[k]||[]).push(r)});
 let h=['L','M','M','J','V','S','D'].map(x=>`<div class="h">${x}</div>`).join('');
 for(let i=0;i<42;i++){const d=add(start,i),k=F(d),q=saOf(d),nr=rdvs.filter(x=>x.date===k).length,no=(opens[k]||[]).length;
  if(i===35&&d.getMonth()!==m.getMonth())break;
  h+=`<button type="button" data-cal="${k}" class="${d.getMonth()!==m.getMonth()?'out ':''}${diff(d,t)===0?'today':''}" aria-pressed="${diff(d,calSel)===0}"><b>${d.getDate()}</b><small>${profile.ddr&&q.n>=0&&q.n<=termDays()+60?q.w+'+'+q.j:''}</small><span class="dots">${'<i class="r"></i>'.repeat(Math.min(nr,3))}${'<i></i>'.repeat(Math.min(no,2))}</span></button>`}
 $('cal').innerHTML=h;
 const k=F(calSel),list=rdvs.filter(x=>x.date===k),op=opens[k]||[],j=journal[k];
 const open=profile.ddr?REC.filter(r=>{const w=win(r);return!r.info&&calSel>=w.s&&calSel<=w.e}):[];
 $('cDay').innerHTML=`<h3>${esc(fmt(calSel,{weekday:'long',day:'numeric',month:'long'}))}</h3><p class="muted" style="margin-top:-4px">${esc(saTxt(calSel))}</p>
 <ul class="list">${list.length?list.map(rdvLi).join(''):'<li class="muted">Pas de rendez-vous ce jour.</li>'}</ul>
 <button class="btn" type="button" data-addrdv="${k}" style="margin:8px 0 14px">Ajouter un rendez-vous ce jour</button>
 ${op.length?`<h3>Ce jour s'ouvre</h3><ul class="list">${op.map(r=>`<li><span class="grow">${esc(r.t)}</span></li>`).join('')}</ul>`:''}
 ${open.length?`<h3 style="margin-top:12px">Périodes en cours</h3><ul class="list">${open.map(r=>{const[s,l]=status(r);return`<li><span class="grow">${esc(r.t)}</span><span class="tag st-${s}">${l}</span></li>`}).join('')}</ul>`:''}
 ${j?`<h3 style="margin-top:12px">Journal</h3><p class="muted">${[j.poids?j.poids+' kg':'',j.humeur,(j.sym||[]).join(', '),j.note].filter(Boolean).map(esc).join(' · ')}</p>`:''}`}

/* ---------- rendu : rendez-vous ---------- */
function renderRdv(){
 $('rFilter').innerHTML=['tout','à prendre','planifié','fait'].map(x=>`<button class="chip" type="button" data-rf="${x}" aria-pressed="${recFilter===x}">${x[0].toUpperCase()+x.slice(1)}</button>`).join('');
 const phases=[['1er trimestre',0,15],['2e trimestre',15,29],['3e trimestre',29,99],['Après la naissance',-1,-1]];
 const keep=r=>{const k=status(r)[0];return recFilter==='tout'||(recFilter==='à prendre'&&(k==='prendre'||k==='depasse'))||(recFilter==='planifié'&&k==='plan')||(recFilter==='fait'&&k==='fait')};
 const cw=termDays()/7-6;
 $('recList').innerHTML=!profile.ddr?'<p class="muted">Renseignez votre date de début de grossesse pour calculer le calendrier.</p>':phases.map(([n,a,b])=>{
  const L=REC.filter(r=>(a<0?r.post:!r.post&&(r.conge?cw>=a&&cw<b:r.f>=a&&r.f<b))&&keep(r)).sort((x,y)=>win(x).s-win(y).s);
  if(!L.length)return'';
  return`<div class="ph">${n}</div>`+L.map(r=>{const[k,l]=status(r),w=win(r);
   const when=r.info?esc(fmt(w.s)):r.post?`${esc(fmtS(w.s))} → ${esc(fmtS(w.e))} (selon la date réelle d'accouchement)`:`${esc(fmtS(w.s))} → ${esc(fmt(w.e,{day:'numeric',month:'short',year:'numeric'}))} · ${r.f} à ${r.to-1} SA + 6 j`;
   return`<div class="rec"><div><b>${esc(r.t)}</b> <span class="tag st-${k}">${l}</span><div class="w">${when}</div>${r.d?`<p>${esc(r.d)}</p>`:''}</div><div class="a">${r.info?'':`<button class="btn sm alt" type="button" data-plan="${r.id}">Planifier</button><button class="btn sm ghost" type="button" data-done="${r.id}">${profile.recDone?.[r.id]?'Annuler':'Fait'}</button>`}</div></div>`}).join('')}).join('')||`<p class="muted">Rien dans ce filtre.</p>`;
 const t=TODAY(),up=rdvs.filter(x=>P(x.date)>=t).sort(srtR),past=rdvs.filter(x=>P(x.date)<t).sort(srtR).reverse();
 $('rUp').innerHTML=up.length?up.map(rdvLi).join(''):'<li class="muted">Aucun rendez-vous à venir.</li>';
 $('icsAll').classList.toggle('hide',up.length<2);
 $('rPast').innerHTML=past.length?past.map(rdvLi).join(''):'<li class="muted">Aucun rendez-vous passé.</li>'}

/* ---------- rendu : documents ---------- */
const DCATS=['CPAM / Assurance maladie','CAF','Échographie','Analyses','Ordonnance','Compte rendu','Mutuelle','Maternité','Employeur','Autre'];
const realDocs=()=>docs.filter(d=>d.kind!=='ventre');
let delArm=null;
function docRow(d){
 const url=fileUrl(d),img=/^image\//.test(d.type||''),rv=rdvs.find(x=>x.id===d.rdvId);
 return`<div class="doc"><div class="thumb">${img&&url?`<img src="${esc(url)}" alt="">`:'PDF'}</div><div class="grow"><b>${esc(d.title||d.name)}</b><div class="muted">${esc(d.cat||'Autre')}${d.date?' · '+esc(fmt(P(d.date),{day:'numeric',month:'short',year:'numeric'})):''}${rv?' · '+esc(rv.label):''}${d.note?' · '+esc(d.note):''}</div></div><div class="row" style="gap:6px">${url?`<a class="btn sm alt" style="display:inline-flex;align-items:center;text-decoration:none" href="${esc(url)}" target="_blank" rel="noopener">Ouvrir</a>`:''}<button class="btn sm ghost" type="button" data-deldoc="${esc(d.id)}">${delArm===d.id?'Confirmer':'Supprimer'}</button></div></div>`}
function renderDocs(){
 const D=realDocs(),cats=['tout',...DCATS.filter(c=>D.some(d=>d.cat===c))];
 $('dFilter').innerHTML=cats.map(c=>`<button class="chip" type="button" data-df="${esc(c)}" aria-pressed="${docFilter===c}">${c==='tout'?'Tous ('+D.length+')':esc(c)+' ('+D.filter(d=>d.cat===c).length+')'}</button>`).join('');
 const L=D.filter(d=>docFilter==='tout'||d.cat===docFilter).sort((a,b)=>((b.date||b.added||'')<(a.date||a.added||'')?-1:1));
 $('dList').innerHTML=!canUpload()&&!D.length?`<p class="muted">Le stockage des documents n'est pas disponible sur cet appareil.</p>`:L.length?L.map(docRow).join(''):`<p class="muted">Aucun document. Prenez en photo votre première ordonnance ou déposez une attestation.</p>`;
 if(!$('dCat').options.length)$('dCat').innerHTML=DCATS.map(c=>`<option>${esc(c)}</option>`).join('');
 const cur=$('dRdv').value;
 $('dRdv').innerHTML='<option value="">Aucun</option>'+[...rdvs].sort((a,b)=>a.date<b.date?1:-1).map(x=>`<option value="${esc(x.id)}">${esc(fmtS(P(x.date)))} · ${esc(x.label)}</option>`).join('');
 $('dRdv').value=cur;
 $('dPick').disabled=$('dShoot').disabled=!canUpload()}

/* ---------- rendu : plus ---------- */
const RANGES=[[18.5,12.5,18],[25,11.5,16],[30,7,11.5],[99,5,9]];
function renderPoids(){
 if(document.activeElement?.id!=='wAvant')$('wAvant').value=profile.poidsAvant??'';
 if(document.activeElement?.id!=='wTaille')$('wTaille').value=profile.taille??'';
 const pa=Number(profile.poidsAvant),ta=Number(profile.taille)/100,svg=$('wChart');
 const pts=Object.entries(journal).filter(([k,v])=>v.poids&&profile.ddr).map(([k,v])=>({w:saOf(P(k)).n/7,g:v.poids-pa})).filter(p=>p.w>=0&&p.w<=42);
 if(!pa||!ta){$('wInfo').textContent='Renseignez votre poids d\'avant grossesse et votre taille pour afficher la courbe.';svg.innerHTML='';return}
 const imc=pa/(ta*ta),rg=RANGES.find(r=>imc<r[0]);
 const last=pts.sort((a,b)=>a.w-b.w).at(-1);
 $('wInfo').textContent=`IMC avant grossesse : ${imc.toFixed(1).replace('.',',')} · repère de prise de poids à terme : ${String(rg[1]).replace('.',',')} à ${String(rg[2]).replace('.',',')} kg`+(last?` · actuellement ${last.g>=0?'+':''}${last.g.toFixed(1).replace('.',',')} kg à ${Math.floor(last.w)} SA`:'');
 const W=svg.clientWidth||320,H=220,l=34,r=10,tp=10,b=26,X=w=>l+(W-l-r)*w/41,ymax=Math.max(rg[2]+2,...pts.map(p=>p.g+1)),ymin=Math.min(-2,...pts.map(p=>p.g-1)),Y=g=>tp+(H-tp-b)*(ymax-g)/(ymax-ymin);
 const lo=w=>w<=13?.5*w/13:.5+(rg[1]-.5)*(w-13)/27,hi=w=>w<=13?2*w/13:2+(rg[2]-2)*(w-13)/27;
 let band='';for(let w=0;w<=40;w++)band+=`${X(w).toFixed(1)},${Y(hi(w)).toFixed(1)} `;for(let w=40;w>=0;w--)band+=`${X(w).toFixed(1)},${Y(lo(w)).toFixed(1)} `;
 let s=`<polygon points="${band}" fill="#f2a33a" opacity=".3"/>`;
 for(let g=Math.ceil(ymin/4)*4;g<=ymax;g+=4)s+=`<line x1="${l}" x2="${W-r}" y1="${Y(g)}" y2="${Y(g)}" stroke="currentColor" opacity=".12"/><text x="${l-6}" y="${Y(g)+4}" font-size="13" text-anchor="end" fill="currentColor" opacity=".7">${g>0?'+':''}${g}</text>`;
 for(const w of[0,10,20,30,40])s+=`<text x="${X(w)}" y="${H-6}" font-size="13" text-anchor="middle" fill="currentColor" opacity=".7">${w} SA</text>`;
 if(pts.length>1)s+=`<polyline points="${pts.map(p=>X(p.w).toFixed(1)+','+Y(p.g).toFixed(1)).join(' ')}" fill="none" stroke="#8a2a52" stroke-width="2.5"/>`;
 s+=pts.map(p=>`<circle cx="${X(p.w).toFixed(1)}" cy="${Y(p.g).toFixed(1)}" r="4" fill="#8a2a52"/>`).join('');
 svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.innerHTML=s}
function renderLists(){
 $('lTabs').innerHTML=Object.entries(LISTS).map(([k,v])=>{const it=listItems(k),n=it.filter(x=>profile.checks?.[x.id]).length;return`<button class="chip" type="button" data-lt="${k}" aria-pressed="${listTab===k}">${v.t} ${n}/${it.length}</button>`}).join('');
 const it=listItems(listTab),n=it.filter(x=>profile.checks?.[x.id]).length;
 $('lProg').style.width=(it.length?n/it.length*100:0)+'%';$('lNote').textContent=LISTS[listTab].n;
 $('lItems').innerHTML=it.map(x=>`<label class="ck${profile.checks?.[x.id]?' on':''}"><input type="checkbox" data-ck="${esc(x.id)}" ${profile.checks?.[x.id]?'checked':''}><span>${esc(x.t)}</span>${x.custom?`<button class="btn sm ghost" type="button" data-ckdel="${esc(x.id)}">Suppr.</button>`:''}</label>`).join('')}
function renderPrenoms(){
 const G={F:'Fille',G:'Garçon',M:'Mixte'};
 $('nFilter').innerHTML=['tous','F','G','M','favoris'].map(k=>`<button class="chip" type="button" data-nf="${k}" aria-pressed="${nameFilter===k}">${k==='tous'?'Tous ('+prenoms.length+')':k==='favoris'?'Favoris':G[k]}</button>`).join('');
 const L=prenoms.filter(p=>nameFilter==='tous'||(nameFilter==='favoris'?p.fav:p.genre===nameFilter)).sort((a,b)=>(b.fav?1:0)-(a.fav?1:0)||a.name.localeCompare(b.name,'fr'));
 $('nList').innerHTML=L.length?L.map(p=>`<div class="nm"><button class="star" type="button" data-nfav="${esc(p.id)}" aria-label="${p.fav?'Retirer des favoris':'Ajouter aux favoris'}">${p.fav?'★':'☆'}</button><span class="grow"><b>${esc(p.name)}</b> <span class="muted">${G[p.genre]||''}</span></span><button class="btn sm ghost" type="button" data-ndel="${esc(p.id)}">Suppr.</button></div>`).join(''):'<p class="muted">Aucun prénom pour l\'instant.</p>'}
function renderPhotos(){
 const L=docs.filter(d=>d.kind==='ventre').sort((a,b)=>a.date<b.date?-1:1);
 $('vAdd').disabled=!canUpload();
 $('vGal').innerHTML=L.length?L.map(d=>`<figure><a href="${esc(fileUrl(d))}" target="_blank" rel="noopener"><img src="${esc(fileUrl(d))}" alt="Ventre à ${esc(saTxt(P(d.date)))}"></a><figcaption>${esc(profile.ddr?saOf(P(d.date)).w+' SA':fmtS(P(d.date)))} <button class="btn sm ghost" type="button" data-deldoc="${esc(d.id)}" style="min-height:30px;padding:0 8px">${delArm===d.id?'OK ?':'×'}</button></figcaption></figure>`).join(''):''}
let kRun=null,cRun=null;
function renderKicks(){
 $('kIdle').classList.toggle('hide',!!kRun);$('kRun').classList.toggle('hide',!kRun);
 if(kRun)$('kCount').textContent=kRun.count;
 const L=sessions.filter(s=>s.type==='kick').sort((a,b)=>a.start<b.start?1:-1).slice(0,8);
 $('kHist').innerHTML=L.map(s=>`<li><div class="grow"><b>${s.count} mouvement${s.count>1?'s':''}</b> en ${mmss((new Date(s.end)-new Date(s.start))/1000)}<div class="muted">${esc(fmt(new Date(s.start),{weekday:'short',day:'numeric',month:'short'}))} à ${hm(s.start)}</div></div><button class="btn sm ghost" type="button" data-sdel="${esc(s.id)}">Suppr.</button></li>`).join('')}
function renderContr(){
 $('cBtn').textContent=cRun?'Fin de contraction':'Début de contraction';$('cBtn').classList.toggle('on',!!cRun);$('cTimer').classList.toggle('hide',!cRun);
 const L=sessions.filter(s=>s.type==='contr').sort((a,b)=>a.start<b.start?1:-1);
 const hr=L.filter(s=>Date.now()-new Date(s.start)<3600e3),dur=hr.map(s=>(new Date(s.end)-new Date(s.start))/1000),iv=[];
 for(let i=0;i<hr.length-1;i++)iv.push((new Date(hr[i].start)-new Date(hr[i+1].start))/1000);
 const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
 $('cStat').innerHTML=`<div><b>${hr.length}</b><span>dernière heure</span></div><div><b>${hr.length?mmss(avg(dur)):'–'}</b><span>durée moyenne</span></div><div><b>${iv.length?mmss(avg(iv)):'–'}</b><span>intervalle moyen</span></div>`;
 $('cHist').innerHTML=L.slice(0,12).map((s,i)=>{const nx=L[i+1];return`<li><div class="grow"><b>${hm(s.start)}</b> · durée ${mmss((new Date(s.end)-new Date(s.start))/1000)}${nx?` · ${mmss((new Date(s.start)-new Date(nx.start))/1000)} après la précédente`:''}</div></li>`}).join('');
 $('cClear').classList.toggle('hide',!L.length)}
function renderPlus(){renderPoids();renderLists();renderPrenoms();renderPhotos();renderKicks();renderContr()}

/* ---------- routage ---------- */
const VIEWS=['aujourdhui','calendrier','rendez-vous','documents','plus'];
function route(){const v=VIEWS.includes(location.hash.slice(1))?location.hash.slice(1):'aujourdhui';
 document.querySelectorAll('[data-view]').forEach(s=>s.classList.toggle('hide',s.id!=='v-'+v));
 document.querySelectorAll('nav.bottom a').forEach(a=>a.toggleAttribute('aria-current',a.getAttribute('href')==='#'+v));
 if(v==='plus')renderPoids()}
function renderAll(){renderToday();renderCal();renderRdv();renderDocs();renderPlus()}

/* ---------- dialogue RDV ---------- */
let editId=null;
function openRdv(opt={}){
 const x=opt.id?rdvs.find(r=>r.id===opt.id):null;editId=x?x.id:null;
 $('rdvTitle').textContent=x?'Modifier le rendez-vous':'Nouveau rendez-vous';
 $('rRec').innerHTML='<option value="">Autre rendez-vous</option>'+CATS.map(c=>`<optgroup label="${c}">${REC.filter(r=>r.c===c&&!r.info).map(r=>`<option value="${r.id}">${esc(r.t)}</option>`).join('')}</optgroup>`).join('');
 const rec=REC.find(r=>r.id===(x?.recId||opt.rec));
 $('rRec').value=rec?rec.id:'';$('rLabel').value=x?.label||rec?.t||'';
 let dd=x?.date||opt.date;if(!dd&&rec&&profile.ddr){const w=win(rec),t=TODAY();dd=F(w.s>t?w.s:t)}
 $('rDate').value=dd||F(TODAY());$('rTime').value=x?.time||'';$('rWho').value=x?.who||'';$('rWhere').value=x?.where||'';$('rNotes').value=x?.notes||'';
 $('rDel').classList.toggle('hide',!x);$('rDel').textContent='Supprimer';
 $('dlgRdv').showModal()}
$('rRec').addEventListener('change',()=>{const r=REC.find(z=>z.id===$('rRec').value);if(r&&(!$('rLabel').value||REC.some(z=>z.t===$('rLabel').value)))$('rLabel').value=r.t});
$('fRdv').addEventListener('submit',async e=>{e.preventDefault();
 const r={id:editId||newId(),recId:$('rRec').value||null,label:$('rLabel').value.trim()||'Rendez-vous',date:$('rDate').value,time:$('rTime').value,who:$('rWho').value.trim(),where:$('rWhere').value.trim(),notes:$('rNotes').value.trim()};
 if(!r.date)return;$('dlgRdv').close();
 try{await putItem('rdv',r);toast(P(r.date)>=TODAY()?'Rendez-vous enregistré · « Calendrier » pour l\'ajouter à votre iPhone':'Rendez-vous enregistré')}catch(err){toast("Échec de l'enregistrement : "+(err?.message||err))}});
$('rCancel').addEventListener('click',()=>$('dlgRdv').close());
$('rDel').addEventListener('click',async()=>{if($('rDel').textContent!=='Confirmer la suppression'){$('rDel').textContent='Confirmer la suppression';return}
 $('dlgRdv').close();try{await delItem('rdv',editId);toast('Rendez-vous supprimé')}catch(err){toast('Échec : '+(err?.message||err))}});

/* ---------- dialogue réglages ---------- */
function prevSet(){const v=$('sDdr').value;if(!v)return;const d=P(v),T=add(d,Number($('sConv').value)===40?280:287),n=diff(TODAY(),d);$('sPreview').textContent=`Terme prévu : ${fmt(T)} · aujourd'hui : ${Math.floor(n/7)} SA + ${n%7} j`}
$('btnSettings').addEventListener('click',()=>{$('sDdr').value=profile.ddr;$('sConv').value=String(profile.conv);$('sRang').value=String(Number(profile.rang)>=3?3:1);$('sName').value=profile.name||'';$('sPreview').textContent='';prevSet();$('dlgSet').showModal()});
['sDdr','sConv'].forEach(i=>$(i).addEventListener('input',prevSet));
$('sCancel').addEventListener('click',()=>$('dlgSet').close());
$('fSet').addEventListener('submit',async e=>{e.preventDefault();if(!$('sDdr').value)return;$('dlgSet').close();
 await setProfile({ddr:$('sDdr').value,conv:Number($('sConv').value),rang:Number($('sRang').value),name:$('sName').value.trim()});toast('Réglages enregistrés')});

/* ---------- documents : dépôt ---------- */
let picked=[];
$('dPick').addEventListener('click',()=>$('dFile').click());
$('dShoot').addEventListener('click',()=>$('dCam').click());
function pick(files){picked=[...files].filter(f=>/^(application\/pdf|image\/)/.test(f.type));
 if(!picked.length){$('dPicked').textContent='Formats acceptés : PDF ou image.';return}
 $('dPicked').textContent=picked.map(f=>f.name).join(', ');
 const n=picked[0].name.toLowerCase(),photo=/^image\//.test(picked[0].type)&&/^(image|img_|photo)/.test(n);
 $('dTitle').value=picked.length===1&&!photo?picked[0].name.replace(/\.[^.]+$/,''):'';$('dTitle').placeholder=picked.length>1?'Laisser vide pour garder le nom de chaque fichier':'Ex. : Ordonnance prise de sang';
 $('dCat').value=/echo|écho/.test(n)?'Échographie':/cpam|ameli|assurance/.test(n)?'CPAM / Assurance maladie':/caf/.test(n)?'CAF':/ordo/.test(n)?'Ordonnance':/analys|labo|biolog|resultat|résultat/.test(n)?'Analyses':$('dCat').value||DCATS[0];
 $('dDate').value=F(TODAY());$('dMeta').classList.remove('hide');$('dTitle').focus()}
$('dFile').addEventListener('change',e=>pick(e.target.files));
$('dCam').addEventListener('change',e=>pick(e.target.files));
const drop=$('drop');
drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('over')});
drop.addEventListener('dragleave',()=>drop.classList.remove('over'));
drop.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('over');if(canUpload())pick(e.dataTransfer.files)});
function resetPick(){picked=[];$('dFile').value='';$('dCam').value='';$('dPicked').textContent='';$('dMeta').classList.add('hide');$('dNote').value='';$('dTitle').value=''}
$('dCancel').addEventListener('click',resetPick);
$('dSave').addEventListener('click',async()=>{if(!picked.length||!canUpload())return;
 const meta={cat:$('dCat').value,date:$('dDate').value,rdvId:$('dRdv').value||null,note:$('dNote').value.trim()},title=$('dTitle').value.trim();
 $('dSave').disabled=true;let ok=0;
 for(const[i,f]of picked.entries()){$('dState').textContent=`Enregistrement ${i+1}/${picked.length} : ${f.name}`;
  try{await storeFile(f,{...meta,title:picked.length===1&&title?title:(title||f.name.replace(/\.[^.]+$/,''))+(picked.length>1&&title?' ('+(i+1)+')':'')});ok++}
  catch(err){$('dState').textContent=`${f.name} : ${err?.message||err}`}}
 $('dSave').disabled=false;if(ok){$('dState').textContent=`${ok} document${ok>1?'s':''} enregistré${ok>1?'s':''}.`;resetPick()}});

/* ---------- photos du ventre ---------- */
$('vAdd').addEventListener('click',()=>$('vFile').click());
$('vFile').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;$('vState').textContent='Enregistrement…';
 try{await storeFile(f,{kind:'ventre',cat:'Photo du ventre',date:F(TODAY()),title:'Ventre '+saTxt(TODAY())});$('vState').textContent='Photo ajoutée.'}catch(err){$('vState').textContent='Échec : '+(err?.message||err)}e.target.value=''});

/* ---------- formulaires plus ---------- */
$('qForm').addEventListener('submit',async e=>{e.preventDefault();const t=$('qText').value.trim();if(!t)return;$('qText').value='';try{await putItem('questions',{id:newId(),text:t,created:new Date().toISOString(),done:null})}catch(err){toast('Échec : '+(err?.message||err))}});
$('lForm').addEventListener('submit',async e=>{e.preventDefault();const t=$('lText').value.trim();if(!t)return;$('lText').value='';await setProfile({custom:[...(profile.custom||[]),{id:'c'+newId(),l:listTab,t}]})});
$('nForm').addEventListener('submit',async e=>{e.preventDefault();const t=$('nText').value.trim();if(!t)return;$('nText').value='';
 if(prenoms.some(p=>p.name.toLowerCase()===t.toLowerCase())){toast('Ce prénom est déjà dans la liste');return}
 try{await putItem('prenoms',{id:newId(),name:t,genre:$('nGenre').value,fav:false})}catch(err){toast('Échec : '+(err?.message||err))}});
let wT;['wAvant','wTaille'].forEach(i=>$(i).addEventListener('input',()=>{clearTimeout(wT);wT=setTimeout(()=>{const a=parseFloat($('wAvant').value),t=parseFloat($('wTaille').value);setProfile({poidsAvant:isNaN(a)?null:a,taille:isNaN(t)?null:t})},700)}));
addEventListener('resize',()=>{clearTimeout(renderPoids.h);renderPoids.h=setTimeout(renderPoids,200)});

/* ---------- mouvements et contractions ---------- */
let tick=null;
function ticker(){clearInterval(tick);if(!kRun&&!cRun)return;tick=setInterval(()=>{if(kRun)$('kTimer').textContent=mmss((Date.now()-kRun.t0)/1000);if(cRun)$('cTimer').textContent=mmss((Date.now()-cRun.t0)/1000)},500)}
$('kStart').addEventListener('click',()=>{kRun={t0:Date.now(),count:0};$('kTimer').textContent='0:00';renderKicks();ticker()});
$('kTap').addEventListener('click',()=>{kRun.count++;$('kCount').textContent=kRun.count;navigator.vibrate?.(30)});
$('kUndo').addEventListener('click',()=>{if(kRun.count>0)kRun.count--;$('kCount').textContent=kRun.count});
$('kStop').addEventListener('click',async()=>{const k=kRun;kRun=null;ticker();renderKicks();if(k.count){try{await putItem('sessions',{id:newId(),type:'kick',start:new Date(k.t0).toISOString(),end:new Date().toISOString(),count:k.count})}catch(err){toast('Échec : '+(err?.message||err))}}});
$('cBtn').addEventListener('click',async()=>{if(!cRun){cRun={t0:Date.now()};$('cTimer').textContent='0:00';renderContr();ticker();return}
 const c=cRun;cRun=null;ticker();renderContr();try{await putItem('sessions',{id:newId(),type:'contr',start:new Date(c.t0).toISOString(),end:new Date().toISOString()})}catch(err){toast('Échec : '+(err?.message||err))}});
$('cClear').addEventListener('click',async()=>{if($('cClear').textContent!=='Confirmer'){$('cClear').textContent='Confirmer';return}$('cClear').textContent="Effacer l'historique";
 for(const s of sessions.filter(s=>s.type==='contr'))await delItem('sessions',s.id)});

/* ---------- partage ---------- */
function summary(){
 const t=TODAY(),up=rdvs.filter(x=>P(x.date)>=t).sort(srtR).slice(0,6),pend=questions.filter(q=>!q.done);
 const w=WEEKS[Math.max(4,Math.min(41,saOf(t).w))];
 return[`Grossesse : ${saTxt(t)} aujourd'hui, terme prévu le ${fmt(terme())}.`,w?`Bébé cette semaine : ${w[0]}${w[1]?', '+w[1]:''}. ${w[2]}`:'','',up.length?'Prochains rendez-vous :':'Pas de rendez-vous à venir.',...up.map(x=>`- ${fmt(P(x.date),{weekday:'short',day:'numeric',month:'short'})}${x.time?' à '+x.time:''} : ${x.label}${x.where?' ('+x.where+')':''}`),pend.length?'\nQuestions à poser :':'',...pend.map(q=>'- '+q.text)].filter((x,i,a)=>x!==''||a[i-1]!=='').join('\n').trim()}
$('shText').addEventListener('click',async()=>{const txt=summary();
 if(!window.claude&&navigator.share){try{await navigator.share({title:'Neuf lunes',text:txt});return}catch(e){if(e.name==='AbortError')return}}
 $('shOut').value=txt;$('shOut').classList.remove('hide');
 try{await navigator.clipboard.writeText(txt);$('shState').textContent='Résumé copié : collez-le dans un message.'}catch(e){$('shState').textContent='Sélectionnez le texte ci-dessus pour le copier.'}});
$('shIcs').addEventListener('click',()=>{const up=rdvs.filter(x=>P(x.date)>=TODAY()).sort(srtR);if(!up.length){toast('Aucun rendez-vous à venir');return}shareFile('rendez-vous-grossesse.ics',new Blob([ics(up)],{type:'text/calendar'}),'Rendez-vous de grossesse à ajouter à ton calendrier')});
$('icsAll').addEventListener('click',()=>addToCal(rdvs.filter(x=>P(x.date)>=TODAY()).sort(srtR)));

/* ---------- clics délégués ---------- */
document.addEventListener('click',async e=>{
 const b=e.target.closest('button,a,input[type=checkbox]');if(!b)return;const ds=b.dataset;
 if('addrdv' in ds)openRdv({date:ds.addrdv||(location.hash==='#aujourdhui'||!location.hash?F(sel):undefined)});
 else if(ds.plan)openRdv({rec:ds.plan});
 else if(ds.edit)openRdv({id:ds.edit});
 else if(ds.ics)addToCal(rdvs.filter(x=>x.id===ds.ics));
 else if(ds.day){sel=P(ds.day);wkOff=0;renderToday()}
 else if(b.id==='sPrev'){sel=add(sel,-7);wkOff=0;renderToday()}
 else if(b.id==='sNext'){sel=add(sel,7);wkOff=0;renderToday()}
 else if(b.id==='wkPrev'){wkOff--;renderWeek()}
 else if(b.id==='wkNext'){wkOff++;renderWeek()}
 else if(ds.sym){jSym.has(ds.sym)?jSym.delete(ds.sym):jSym.add(ds.sym);b.setAttribute('aria-pressed',jSym.has(ds.sym))}
 else if(ds.cal){calSel=P(ds.cal);if(calSel.getMonth()!==calMonth.getMonth())calMonth=new Date(calSel.getFullYear(),calSel.getMonth(),1);renderCal()}
 else if(ds.rf){recFilter=ds.rf;renderRdv()}
 else if(ds.df){docFilter=ds.df;renderDocs()}
 else if(ds.lt){listTab=ds.lt;renderLists()}
 else if(ds.nf){nameFilter=ds.nf;renderPrenoms()}
 else if(ds.go){e.preventDefault();$(ds.go).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
 else if(ds.q){const q=questions.find(x=>x.id===ds.q);if(q)putItem('questions',{...q,done:q.done?null:F(TODAY())}).catch(err=>toast('Échec : '+(err?.message||err)))}
 else if(ds.qdel)delItem('questions',ds.qdel);
 else if(ds.ck){const c={...profile.checks};if(c[ds.ck])delete c[ds.ck];else c[ds.ck]=F(TODAY());setProfile({checks:c})}
 else if(ds.ckdel){e.preventDefault();const c={...profile.checks};delete c[ds.ckdel];setProfile({custom:(profile.custom||[]).filter(x=>x.id!==ds.ckdel),checks:c})}
 else if(ds.nfav){const p=prenoms.find(x=>x.id===ds.nfav);if(p)putItem('prenoms',{...p,fav:!p.fav})}
 else if(ds.ndel)delItem('prenoms',ds.ndel);
 else if(ds.sdel)delItem('sessions',ds.sdel);
 else if(ds.done){const r={...profile.recDone};if(r[ds.done])delete r[ds.done];else r[ds.done]=F(TODAY());setProfile({recDone:r})}
 else if(ds.deldoc){if(delArm!==ds.deldoc){delArm=ds.deldoc;renderDocs();renderToday();renderPhotos();return}
  const d=docs.find(x=>x.id===ds.deldoc);delArm=null;
  try{if(d)await removeDoc(d);toast('Supprimé')}catch(err){toast('Échec : '+(err?.message||err))}}
});
$('cPrev').addEventListener('click',()=>{calMonth=new Date(calMonth.getFullYear(),calMonth.getMonth()-1,1);renderCal()});
$('cNext').addEventListener('click',()=>{calMonth=new Date(calMonth.getFullYear(),calMonth.getMonth()+1,1);renderCal()});
$('cToday').addEventListener('click',()=>{calSel=TODAY();calMonth=new Date(calSel.getFullYear(),calSel.getMonth(),1);renderCal()});
$('jSave').addEventListener('click',async()=>{const k=F(sel),o={sym:[...jSym],poids:$('jPoids').value?Number($('jPoids').value):null,humeur:$('jHumeur').value,note:$('jNote').value.trim()};
 try{await putJournal(k,o);toast(o.sym.includes('Saignements')?'Saignements : appelez votre sage-femme ou la maternité. Urgence : 15 ou 112.':'Journal enregistré')}catch(err){toast('Échec : '+(err?.message||err))}});
addEventListener('hashchange',route);
addEventListener('claude:export',e=>e.detail.setRows('#rUp',[...rdvs].sort(srtR).map(x=>({Date:x.date,Heure:x.time||'',Rendez_vous:x.label,Praticien:x.who||'',Lieu:x.where||'',Notes:x.notes||''}))));

/* ---------- sauvegarde (mode téléphone) ---------- */
const b64=b=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)});
$('bExport').addEventListener('click',async()=>{$('bState').textContent='Préparation…';
 const out={app:'neuflunes',v:2,date:new Date().toISOString(),profile,rdvs,journal,questions,prenoms,sessions,docs:[]};
 for(const d of docs){const{blob,...m}=d;out.docs.push({...m,data:blob?await b64(blob):null})}
 await shareFile('neuf-lunes-sauvegarde-'+F(TODAY())+'.json',new Blob([JSON.stringify(out)],{type:'application/json'}),'Sauvegarde Neuf lunes');
 $('bState').textContent=`Sauvegarde créée : ${rdvs.length} rendez-vous, ${Object.keys(journal).length} jours de journal, ${docs.length} documents et photos.`});
$('bImport').addEventListener('click',()=>$('bFile').click());
$('bFile').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;
 try{const o=JSON.parse(await f.text());if(o.app!=='neuflunes')throw new Error("ce fichier n'est pas une sauvegarde Neuf lunes");
  profile={...DEF,...o.profile};rdvs=o.rdvs||[];journal=o.journal||{};questions=o.questions||[];prenoms=o.prenoms||[];sessions=o.sessions||[];lsSave();
  for(const d of o.docs||[]){const{data,...m}=d;let blob=null;if(data){const[h,bb]=data.split(',');const bin=atob(bb),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);blob=new Blob([u],{type:h.slice(5).split(';')[0]})}await IDB.put({...m,blob})}
  docs=await IDB.all();renderAll();$('bState').textContent='Sauvegarde restaurée.'}
 catch(err){$('bState').textContent='Échec : '+(err?.message||err)}e.target.value=''});

/* ---------- démarrage ---------- */
route();lsLoad();renderAll();
const firstRun=()=>{if(!profile.ddr&&!$('dlgSet').open){$('btnSettings').click();$('sPreview').textContent='Bienvenue : indiquez la date de vos dernières règles (ou celle retenue par votre échographie) pour démarrer.'}};
async function goLocal(msg){mode='local';banner(msg);
 $('dPriv').textContent="Les documents restent sur ce téléphone : rien n'est envoyé sur internet. Pensez à exporter une sauvegarde depuis l'onglet Plus.";
 try{docs=await IDB.all();idbOk=true}catch(e){idbOk=false}$('sBackup').classList.remove('hide');renderAll();firstRun()}
(async()=>{
 const timer=setTimeout(()=>{if(mode==='init')banner('Connexion au stockage en ligne… vos données apparaîtront dès qu\'elle répond.')},10000);
 try{
  if(!window.claude?.use){clearTimeout(timer);await goLocal('');return}
  const[d,u,a,dl]=await Promise.all(['db','user','assets','downloads'].map(n=>window.claude.use(n).catch(()=>null)));
  downloads=dl||null;
  const uid=u?await u.id():null;
  if(!d||!uid){clearTimeout(timer);await goLocal("Mode local : vos données sont gardées dans ce navigateur uniquement.");return}
  db=d;assets=a||null;base='data/users/'+uid;mode='db';
  profile={...DEF};rdvs=[];journal={};questions=[];prenoms=[];sessions=[];
  const pr=pref();
  pr.onSnapshot(s=>{clearTimeout(timer);banner('');if(s.exists)profile={...DEF,...s.data()};profileLoaded=!s.metadata.fromCache;renderAll();if(profileLoaded)firstRun()},err=>{clearTimeout(timer);banner('Stockage indisponible : '+err.message)});
  pr.collection('rdv').onSnapshot(s=>{rdvs=s.docs.map(x=>({id:x.id,...x.data()}));renderAll()},()=>{});
  pr.collection('journal').onSnapshot(s=>{journal={};s.docs.forEach(x=>journal[x.id]={...x.data()});renderAll()},()=>{});
  pr.collection('docs').onSnapshot(s=>{docs=s.docs.map(x=>({id:x.id,...x.data()}));renderAll()},()=>{});
  pr.collection('questions').onSnapshot(s=>{questions=s.docs.map(x=>({id:x.id,...x.data()}));renderAll()},()=>{});
  pr.collection('prenoms').onSnapshot(s=>{prenoms=s.docs.map(x=>({id:x.id,...x.data()}));renderAll()},()=>{});
  pr.collection('sessions').onSnapshot(s=>{sessions=s.docs.map(x=>({id:x.id,...x.data()}));renderAll()},()=>{});
  renderAll();
 }catch(err){clearTimeout(timer);await goLocal('Mode local : '+(err?.message||err))}
})();
}
