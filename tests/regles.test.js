const fs=require('fs'),path=require('path'),vm=require('vm');
const h=fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8'),core=h.split('/*CORE*/')[1].split('/*END*/')[0];
eval(core+';globalThis.T={check,parse,tokens,numerize,repair,isGrave,pretty,canonicals,pdfTextToParserText,pdfRowsToTableText,pdfFaceToParserText,split}');
const importHelpers=h.slice(h.indexOf('function csvToParserText'),h.indexOf('/* ----- Import ----- */'));eval(importHelpers+';globalThis.I={csvToParserText,rtfToText,jsonToParserText}');
let failures=0;function t(g,a,w,label){const got=!!T.check(g,a);if(got!==w){failures++;console.error('ECHEC',label||`${g} / ${a}`,`attendu ${w}, obtenu ${got}`)}}
t('de Gaulle','Charles de Gaulle',true);t('Gaulle','Charles de Gaulle',true);t('Charles','Charles de Gaulle',false);
t('de La Fontaine','Jean de La Fontaine',true);t('Jean de La Fontaine','Jean de La Fontaine',true);
t('El Alamein','El Alamein',true);
t('Jean de La Bruyère','La Bruyère (Jean de)',true);
t('Groupe Islamique Armé','GIA (Groupe Islamique Armé)',true);t('GIA','GIA (Groupe Islamique Armé)',true);t('Ksi','Xi / Ksi',true);
t('WASP','WASP (White Anglo-Saxon Protestant)',true);t('Lunette astronomique','Lunette d’approche (accepter Lunette astronomique ou terrestre)',true);t('terrestre','Lunette d’approche (accepter Lunette astronomique ou terrestre)',true);t('White Anglo-Saxon Protestant','WASP (White Anglo-Saxon Protestant)',true);
t('4 ans','Quatre (4) ans',true);t('quatre ans','Quatre (4) ans',true);
t('93','quatre-vingt-treize',true);t('quatre-vingt-treize','93',true);t('quatre vingt treize','93',true);
t('dix','10',true);t('10','dix',true);t('05','5',true);t('5','05',true);
t('20000','20.000',true);t('vingt mille','20.000',true);
t('Jean 23','Jean XXIII',true);t('15e siècle','XVe siècle',true);t('Ranavalona 1ère','Ranavalona I',true);
t('XL','xL',true);t('60','LX',false);t('11','Xi',false);t('Xe','Xe',true);
t('Elton John','John (Elton)',true);t('Tartaglia','Tartaglia (Niccolo Fontana)',true);
t('Hitler','Hitler (Adolf)',true);t('Malcom X','Malcolm X',true);
t('Sartres','Sartre (Jean-Paul)',true);t('Sartor','Sartre (Jean-Paul)',false);t('Misisipi','Mississippi',false);
t('Yvan 4','Ivan IV',false);t('Zola','Hugo (Victor)',false);t('Camille','Saint-Saens (Camille)',false);t('Victor','Ikeba (Victor)',false);t('Bonaparte','Napoléon (Bonaparte)',false);
t('Eiffel','Les mariées de la tour Eiffel',false);t('Indochine','La guerre d’Indochine',false);t("d'Indochine",'La guerre d’Indochine',true);t('Iudaeorum','Iesus Nazarenus Rex Iudaeorum',false);
t('Washington','Washington D.C. (refuser Washington)',false);t('Washington D.C.','Washington D.C. (refuser Washington)',true);t('Céline','Louis-Ferdinand (refuser Céline)',false);
t('','Rose',false);
t('Ivan 4','Ivan IV',true);t('ivan iv','Ivan IV',true);t('Ivan 5','Ivan IV',false);
t('Sartre','Sartre (Jean-Paul)',true);t('Jean-Paul Sartre','Sartre (Jean-Paul)',true);
t('Napoléon','Napoléon (Bonaparte)',true);t('napoleon bonaparte','Napoléon (Bonaparte)',true);
t('gastronomie','Cuisine (la) / Gastronomie (la)',true);t('cuisine','Cuisine (la) / Gastronomie (la)',true);
t('louis 14','Louis XIV',true);t('Moliere','Molière',true);t('Mollière','Molière',true);
t('Hugo','Hugo (Victor)',true);t('Antimoine','Antimoine (L\' )',true);t('la france','La France',true);t('France','La France',true);
t('Rose','Rose',true);t('Rosa','Rose',false);t('Cauchy','Cauchy (Augustin Baron).',true);t('Undset','Undset (Sigrid). Prix Nobel de littérature en 1928',true);
t('4','4',true);t('5','4',false);t('Philippe 1er','Philippe Ier',true);t('Malcolm X','Malcolm X',true);
t('Dunant','Dunant (Henri) ; Prix Nobel de Paix 1901',true);t('Henri Dunant','Dunant (Henri) ; Prix Nobel de Paix 1901',true);
t('Nobel','Dunant (Henri) ; Prix Nobel de Paix 1901',false);t('Mistral','Mistral (Frédéric) en 1904',true);
t('Wiesel','Wiesel (Elie) ; Prix Nobel de paix en 1986.',true);

const grave=(q,a)=>!!T.isGrave(q,a);
if(T.numerize(T.tokens('une vie')).join(' ')!=='vie'){failures++;console.error('une vie doit rester vie')}
if(!grave('Quel instrument ?','')){failures++;console.error('isGrave vide')}
if(!grave('Question ?','R:')){failures++;console.error('isGrave R:')}
if(!grave('Louis-Ferdinand (refuser Céline',')')){failures++;console.error('isGrave Céline')}
if(!grave('Lunette d’approche (accepter Lunette astronomique ou','terrestre')){failures++;console.error('isGrave lunette')}
if(!grave('Nommez-en deux autres.','Réponse')){failures++;console.error('isGrave nommez-en')}
if(!grave('Accepter cette lunette pour cet usage','Réponse')){failures++;console.error('isGrave accepter')}
if(!grave('Quel débarquement de et quand ?','Eisenhower')){failures++;console.error('isGrave de et')}
if(grave('Synonyme de mort.','Décès')){failures++;console.error('définition courte supprimée')}
let r=T.repair('Qui était Niki de Saint-Phalle ? Niki (','Marie Agnès)');
if(r[1]!=='Niki (Marie Agnès)'){failures++;console.error('repair Niki',r)}
r=T.repair('Qui était John ? John (','Elton)');
if(r[1]!=='John (Elton)'){failures++;console.error('repair John',r)}
r=T.repair('Qui était La Bruyère ? La','Bruyère (Jean de)');
if(!r[1].includes('La')){failures++;console.error('repair La Bruyère',r)}
r=T.repair('Quel est le nom complet ?','Jelinek (Elfried)');if(r[1]!=='Jelinek (Elfriede)'){failures++;console.error('repair Jelinek',r)}
r=T.repair('Quel est le nom complet ?','Jelinek (Elfriede)');if(r[1]!=='Jelinek (Elfriede)'){failures++;console.error('orthographe Jelinek',r)}
r=T.repair('Quel est le nom complet ?','Beveridge (Lord William Henry ».');if(r[1]!=='Beveridge (William Henry)'){failures++;console.error('repair Beveridge',r)}
r=T.repair('Quel est le nom complet ?','(Niccolo Fontana alias Tartaglia)');if(r[1]!=='Tartaglia (Niccolo Fontana)'){failures++;console.error('repair alias',r)}
r=T.repair('Quelle est la troisième décimale de pi ?','3');if(r[1]!=='1'){failures++;console.error('repair pi',r)}
const src=fs.readFileSync(path.join(__dirname,'..','questions.js'),'utf8'),sandbox={window:{}};vm.runInNewContext(src,sandbox);
if(!Array.isArray(sandbox.window.HERBIER)){failures++;console.error('questions.js invalide')}
else{for(const [tom,q,a] of sandbox.window.HERBIER){if(T.isGrave(q,a)){failures++;console.error('fiche grave restante',tom,q,a);break}if(/voleur de bicyclette/i.test(q)&&/Zavattini/i.test(a)){failures++;console.error('Zavattini conservé')}}}
if(!T.check('de Gaulle','Charles de Gaulle')){failures++;console.error('de Gaulle non accepté')}
// Tests ciblés du parseur d'import : marqueurs R-, titres de rubrique et réponses sans marqueur.
const p1=T.parse('2- Après des mois de direction collégiale, qui est élu à la tête du Hamas ? R- Khalil Al-Hayya\nSports\n1- Quel sprinteur canadien fut déchu de sa médaille ? Ben Johnson\nCinéma\n1- Quel arbitre a inventé les cartons ? R- Ken Aston');
const has=(q,a)=>p1.items.some(x=>x[0].includes(q)&&x[1]===a);
if(!has('Hamas','Khalil Al-Hayya')){failures++;console.error('import R- non reconnu',p1)}
if(!has('sprinteur','Ben Johnson')){failures++;console.error('réponse sans marqueur non reconnue',p1)}
if(!has('arbitre','Ken Aston')){failures++;console.error('R- après point d’interrogation non reconnu',p1)}
if(p1.items.some(x=>x[1]==='Sports'||x[1]==='Cinéma')){failures++;console.error('titre de rubrique absorbé comme réponse',p1)}
const p2=T.parse('1- Question avec réponse sur une ligne ?Réponse : Sophie Adenot\n**Mots-croisés**\n2- Autre question ? R/ Spire');
if(!p2.items.some(x=>x[1]==='Sophie Adenot')||!p2.items.some(x=>x[1]==='Spire')){failures++;console.error('marqueurs accolés ou R/ non reconnus',p2)}
const p3=T.parse('Sports\n1- Question de sport ? R- Réponse A\nCasse-tête\n40 pts – Premier indice sans réponse\n30 pts – Deuxième indice\n20 pts – Troisième indice\n10 pts – Dernier indice R- Réponse B\nCinéma\n1- Question de cinéma ? R - Réponse C');
if(!p3.items.some(x=>x[0].includes('Premier indice')&&x[0].includes('Dernier indice')&&x[1]==='Réponse B')){failures++;console.error('indices progressifs non regroupés',p3)}
if(p3.items.some(x=>['Sports','Casse-tête','Cinéma'].includes(x[1]))){failures++;console.error('rubrique importée comme réponse',p3)}
const p4=T.parse('6- Quel endroit fréquenté par les taphophiles, peut-être de la Recoleta à Buenos Aires ou, à\nParis, du Père Lachaise R- Les cimetières\n7- Quelle méthode de saisie est utilisée\ndans le sous-titrage ? R- La vélotypie');
if(!p4.items.some(x=>x[0].includes('Paris, du Père Lachaise')&&x[1]==='Les cimetières')||!p4.items.some(x=>x[0].includes('dans le sous-titrage')&&x[1]==='La vélotypie')){failures++;console.error('énoncé coupé entre paragraphes non reconstitué',p4)}



// Réponses explicites sur un paragraphe séparé : elles ne doivent jamais être
// confondues avec un titre de rubrique avant la question suivante.
const p5=T.parse('1- Ce lundi, une ingénieure devient la première femme à diriger le Canal de Panama. Qui est-elle ?\nR- Ilya Espino de Marotta\n2- Quelle astronaute française a marqué l’histoire spatiale ?Réponse : Sophie Adenot');
if(!p5.items.some(x=>x[0].includes('Canal de Panama')&&x[1]==='Ilya Espino de Marotta')){failures++;console.error('réponse R- sur ligne séparée non reconnue',p5)}
if(!p5.items.some(x=>x[0].includes('astronaute française')&&x[1]==='Sophie Adenot')){failures++;console.error('préfixe Réponse : conservé dans une réponse accolée',p5)}
if(p5.items.some(x=>/^R-?\s/i.test(x[1])||/^Réponse\s*:/i.test(x[1]))){failures++;console.error('préfixe de réponse conservé',p5)}
// PDF : une lettre d'énumération « R. » ne doit jamais être prise pour « R- ».
const pdfSample=T.pdfTextToParserText('GÉNIE EN HERBE\nSérie 1\nA. Première question répartie\nsur deux lignes ?\nR- Première réponse\nR. Question de la lettre R, sur plusieurs lignes ?\nR- Réponse de R\nSérie 2\nB. Dernière question ?\nRéponse : Dernière réponse');
const pdfParsed=T.parse(pdfSample);
if(pdfParsed.items.length!==3){failures++;console.error('PDF : nombre de fiches incorrect',pdfParsed)}
if(!pdfParsed.items.some(x=>x[0].startsWith('Question de la lettre R')&&x[1]==='Réponse de R')){failures++;console.error('PDF : énumération R. confondue avec le marqueur R-',pdfParsed)}
if(!pdfParsed.items.some(x=>x[0].startsWith('Première question répartie sur deux lignes')&&x[1]==='Première réponse')){failures++;console.error('PDF : question multiligne non reconstituée',pdfParsed)}


// Variantes de rédaction des marqueurs de réponse, sans imposer une seule formule.
for(const [marker,answer] of [['Mon nom est :','NAPOLEON'],['Je m’appelle —','SOPHIE'],['Réponse attendue :','PARIS'],['Il s’agit de :','LA SARDINE'],['C’est :','LE TREFLE']]){
 const parsed=T.parse(`Question formulée librement, sans autre indice ? ${marker} ${answer}`);
 if(!parsed.items.some(x=>x[1]===answer)){failures++;console.error('marqueur de réponse alternatif non reconnu',marker,parsed)}
}

// PDF en tableau à deux colonnes : association des réponses et reconstruction des lignes.
const csv=I.csvToParserText('Question;Réponse\n\"Quelle ville ?\";Paris');
if(!csv.includes('Quelle ville ? R- Paris')){failures++;console.error('CSV question/réponse non reconnu',csv)}
const json=I.jsonToParserText('[{\"question\":\"Quelle ville ?\",\"answer\":\"Paris\"}]');
if(!json.includes('Quelle ville ? R- Paris')){failures++;console.error('JSON question/réponse non reconnu',json)}
const rtf=I.rtfToText('{\\rtf1\\ansi Quelle ville ?\\par R- Paris}');
if(!rtf.includes('Quelle ville ?')||!rtf.includes('R- Paris')){failures++;console.error('RTF non reconnu',rtf)}
const tableRows=[
 {y:100,parts:[{x:29,text:'1 '},{x:46,text:'Quelle ville est la capitale de la France ?'},{x:455,text:'PARIS'}]},
 {y:90,parts:[{x:46,text:'La question continue sur cette ligne.'}]},
 {y:80,parts:[{x:29,text:'2 '},{x:46,text:'Quel est le plus grand océan ?'},{x:455,text:'PACIFIQUE'}]},
 {y:70,parts:[{x:29,text:'3 '},{x:46,text:'Question trois ?'},{x:455,text:'REPONSE TROIS'}]},
 {y:60,parts:[{x:29,text:'4 '},{x:46,text:'Question quatre ?'},{x:455,text:'REPONSE QUATRE'}]},
 {y:50,parts:[{x:29,text:'5 '},{x:46,text:'Question cinq ?'},{x:455,text:'REPONSE CINQ'}]}
];
const tableText=T.pdfRowsToTableText(tableRows,595),tableParsed=T.parse(tableText||'');
const earlyColumnRows=tableRows.map(r=>({...r,parts:r.parts.map(p=>({...p,x:p.x>=455?390:p.x}))}));
if(!T.pdfRowsToTableText(earlyColumnRows,595)){failures++;console.error('PDF : colonne de réponse située avant 75% de la page non détectée')}
const faceText=T.pdfFaceToParserText(['Face-à-face','Thème : Botanique','Plante décrite sur plusieurs lignes.','Je suis : LE TREFLE']);
const faceParsed=T.parse(faceText||'');
if(!faceParsed.items.some(x=>x[0].includes('Plante décrite')&&x[1]==='LE TREFLE')){failures++;console.error('PDF Face-à-face non reconnu',faceText,faceParsed)}
if(!tableParsed.items.some(x=>x[0].includes('capitale de la France')&&x[0].includes('continue sur cette ligne')&&x[1]==='PARIS')){failures++;console.error('PDF tableau/multiligne non reconnu',tableText,tableParsed)}
if(!tableParsed.items.some(x=>x[0].includes('plus grand océan')&&x[1]==='PACIFIQUE')){failures++;console.error('PDF deuxième ligne de tableau non reconnue',tableParsed)}

// Séries descriptives : titres et formulations de réponse variables.
const faceVariants=T.pdfFaceToParserText([
 'Descriptions à deviner',
 'Sujet : Botanique',
 'Plante herbacée décrite sur plusieurs lignes, emblème du scoutisme féminin.',
 'Je me nomme : LE TREFLE',
 'Sujet : Histoire',
 'Personnage historique décrit dans un long paragraphe de plus de quatre-vingts caractères.',
 'Mon nom est : NAPOLEON',
 'Sujet : Géographie',
 'Monument terrestre décrit par plusieurs indices et situé en Chine.',
 'Réponse attendue : LA GRANDE MURAILLE DE CHINE'
]);
const faceVariantParsed=T.parse(faceVariants||'');
if(faceVariantParsed.items.length!==3){failures++;console.error('blocs descriptifs à formulations variables non reconnus',faceVariants,faceVariantParsed)}
if(!faceVariantParsed.items.some(x=>x[0].includes('Plante herbacée')&&x[1]==='LE TREFLE')){failures++;console.error('variante Je me nomme non reconnue',faceVariantParsed)}
if(!faceVariantParsed.items.some(x=>x[0].includes('Personnage historique')&&x[1]==='NAPOLEON')){failures++;console.error('variante Mon nom est non reconnue',faceVariantParsed)}
if(!faceVariantParsed.items.some(x=>x[0].includes('Monument terrestre')&&x[1]==='LA GRANDE MURAILLE DE CHINE')){failures++;console.error('variante Réponse attendue non reconnue',faceVariantParsed)}
const pbcFace=T.pdfFaceToParserText([
 'Face-à-face','Thème : Botanique (72 mots)',
 'Plante herbacée de la famille des Fabacées, de petite taille, parfois rampante et très répandue en Eurasie.',
 'Je suis : LE TREFLE',
 'Thème : Musique (73 mots)',
 'Chanteur né en 1944, mon dernier album est sorti de façon posthume ; mon vrai nom est Klaus Sperber.',
 'Je suis : NOMI (KLAUS)',
 'Thème : Religion (70 mots)',
 'Mot associé à la parabole du bon samaritain ; je désigne un sentiment de compassion pour la misère d’autrui.',
 'Je suis : LA MISERICORDE'
]);
const pbcParsed=T.parse(pbcFace||'');
if(pbcParsed.items.length!==3||pbcParsed.bad.length){failures++;console.error('cas de référence PBC : segmentation incorrecte',pbcFace,pbcParsed)}
if(!pbcParsed.items.some(x=>x[1]==='NOMI (KLAUS)')||!pbcParsed.items.some(x=>x[1]==='LA MISERICORDE')){failures++;console.error('PBC : fiches Nomi/Miséricorde fusionnées',pbcParsed)}

console.log(failures?`${failures} échec(s)`:'tous les tests passent');if(failures)process.exit(1);
