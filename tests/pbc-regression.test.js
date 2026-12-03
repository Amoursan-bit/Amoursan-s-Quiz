const fs=require('fs'),path=require('path');
const app=fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8');
const core=app.split('/*CORE*/')[1].split('/*END*/')[0];
eval(core+';globalThis.PBC={parse,pdfRowsToTableText,pdfFaceToParserText,pdfTextToParserText,repair,isGrave}');
const reviewStart=app.indexOf('function importReviewReason('),reviewEnd=app.indexOf('function preview(',reviewStart);
eval(app.slice(reviewStart,reviewEnd)+';globalThis.reviewReason=importReviewReason');
const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','pbc-8-pages-2-6.json'),'utf8'));
const expected=[
 '2010','MAROC','MILLA (ROGER)','GHANA','SENEGAL','BOLI (BASILE)','ZAÏRE','TUNISIE','FIFA','WEAH (GEORGES)','5','EGYPTIENNE',
 'ARAIGNEE','CIRCE','LE CORREGE','TYPHON','EUROPE','BAUCIS','ACTEON','DELOS','SCYLLA','EN OR','ARETHUSE','HECUBE',
 'NAGUI','DECEMBRE','GREGORY','BROOMHEAD (LAURENT)','TELEMATIN','URGENCES','FLAYSAKIER (JEAN-DANIEL)','SEATTLE','FRANCE 5','STANDARDISTE',
 'MANCHE','LA SUEDE','YOUSAFZAI (MALALA)','KELLERMANN (ANNETTE)','MARATHON (de Boston)','LA RESISTANCE','LA ROSE BLANCHE','BOUBOULINA (LASKARINA)',
 'HUGO (VICTOR)','ATLANTIQUE','UNE MOTO','BOADICEE ou BOUDICAA',
 'ZORRO','LE QUOTIENT INTELLECTUEL','MORRICONE (ENNIO)','LA SARDINE','LA LANGUE DE CHAT','LA GRANDE MURAILLE DE CHINE',
 'LE TREFLE','LA REDINGOTE','CROIZAT (AMBROISE)','LA NÉNIE','UN MONUMENT AUX MORTS','UN COMING OUT',
 'THESPIS','THIAM (NAFISSATOU)','LA MOUCHE TSÉ-TSÉ','JANNINGS (EMIL)','NOMI (KLAUS)','LA MISERICORDE'
];
const expectedQuestionAnchors=[
  "En quelle année le mondial",
  "Quelle équipe nationale, surnommée Les lions de l’Atlas",
  "En 1990, quel avant-centre camerounais",
  "En 2006, pour quel pays Asamoah Gyan",
  "En 2002, quel pays, ayant pour capitale Dakar",
  "En 1990, avec quel attaquant Ivoirien",
  "En 1974, quel est le premier pays d’Afrique noire",
  "En 1978, quel est le premier pays Africain",
  "De quelle fédération de football",
  "Quel attaquant Libérien",
  "Combien de pays Africains",
  "Quelle est la nationalité d’Abdelrahman Fawzy",
  "En quel animal fut changée Arachné",
  "Apparaissant dans le chant X",
  "A quel peintre de la Renaissance",
  "Pour échapper à quel dieu Apollon",
  "Quelle princesse portant le même nom",
  "Quelle mortelle, épouse de Philémon",
  "Quel chasseur fut dévoré",
  "Quelle île des Cyclades",
  "Quelle nymphe qui fut changée en monstre marin",
  "Comment était la pluie",
  "Quelle nymphe changée en fontaine",
  "Comment s’appelait la reine de Troie",
  "En 2015, avec quel animateur de jeu tv",
  "En France, chaque année",
  "Dans une série diffusée de 2004 à 2012",
  "Quel animateur né en 1954",
  "Dans quel programme matinal de France 2",
  "Dans quelle série américaine",
  "Quel journaliste et médecin oncologue",
  "Dans quelle ville américaine",
  "Sur quelle chaîne de France télévisions",
  "Dans la série H",
  "En 1926, quelle mer séparant la France",
  "Quel pays scandinave",
  "En 2014, quelle Pakistanaise",
  "En 1907, quelle nageuse américaine",
  "En 1967, quelle course de 42,195 kilomètres",
  "Pendant la seconde guerre mondiale",
  "Quel nom évoquant une fleur",
  "En 1821, quelle héroïne de la guerre",
  "Quel auteur français a créé le personnage d’Enjolras",
  "En 1932, quel océan",
  "En 1982, à bord de quel engin motorisé",
  "Quelle reine des Icènes",
  "Personnage apparu pour la première fois",
  "Expression inventée en 1912",
  "Compositeur né en 1928",
  "Poisson de la famille des clupéidés",
  "Je peux désigner une pratique sexuelle",
  "Ensemble de fortifications construites",
  "Plante herbacée de la famille des Fabacées",
  "Vêtement masculin pouvant m’appeler bechmet",
  "Né en 1901 en Savoie",
  "Chant funéraire accompagné au luth",
  "Type d’édifice dont le premier exemple Français",
  "Titre d’une chanson d’Alexis HK",
  "Poète et dramaturge contemporain de Pisistrate",
  "Athlète née en 1994",
  "Insecte étudié par l’entomologiste Ernest Austen",
  "Acteur né de parents fabricants d’ustensiles ménagers",
  "Chanteur né en 1944",
  "Mot de 11 lettres associé dans le nouveau testament"
];
let faceMode=false,all=[],counts={};
for(const page of fixture.pages){
 const table=PBC.pdfRowsToTableText(page.rows,595.32);
 const face=PBC.pdfFaceToParserText(page.lines,faceMode);
 if(page.lines.some(line=>/^(?:Face[\s-]*à[\s-]*face|Face[\s-]*a[\s-]*face|Jeu\s+décisif|Jeu\s+decisif|Identification|Descriptions?\s+à\s+deviner)\b/i.test(line)))faceMode=true;
 const text=[table,face].filter(Boolean).join('\n')||PBC.pdfTextToParserText(page.lines.join('\n'));
 const parsed=PBC.parse(text);
 counts[page.page]=parsed.items.length;
 if(parsed.bad.length)throw new Error(`Page ${page.page}: ${parsed.bad.length} bloc(s) non lus`);
 all.push(...parsed.items);
}
const actual=all.map(x=>x[1]);
if(actual.length!==64)throw new Error(`Nombre de fiches incorrect: ${actual.length}, attendu 64 (pages 2 à 6)`);
for(let i=0;i<expected.length;i++)if(actual[i]!==expected[i])throw new Error(`Fiche ${i+1}: réponse obtenue « ${actual[i]} », attendue « ${expected[i]} »`);
for(let i=0;i<expectedQuestionAnchors.length;i++)if(!all[i][0].includes(expectedQuestionAnchors[i]))throw new Error(`Fiche ${i+1}: énoncé inattendu « ${all[i][0]} » (repère attendu : « ${expectedQuestionAnchors[i]} »)`);
for(let i=0;i<all.length;i++){
 const [q,a]=all[i];
 if(!q.trim()||!a.trim())throw new Error(`Fiche ${i+1}: question ou réponse vide`);
 if(/Jeu décisif|Qui suis-je\s*\?\s*\(\d+ mots\)|Que suis-je\s*\?\s*\(\d+ mots\)/i.test(q))throw new Error(`Fiche ${i+1}: titre de section absorbé dans la question`);
 if(/\bJe suis\s*:/i.test(q))throw new Error(`Fiche ${i+1}: marqueur de réponse conservé dans la question`);
}
if(!all[8][0].includes('1998 à 2002'))throw new Error('Question FIFA tronquée à la fin de ligne');
if(!all[11][0].includes('Hongrie en 1934'))throw new Error('Question EGYPTIENNE tronquée à la fin de ligne');
if(all[55][1]!=='LA NÉNIE')throw new Error('La note « Nenni » a été ajoutée à la réponse');
if(/en faveur de l’éducation des femmes/i.test(all[36][0]))throw new Error('La note explicative sur Malala a été ajoutée à l’énoncé');
if(!/photo jointe/i.test(all[35][0]))throw new Error('La mention de la photo de la page 4 a disparu : elle doit être visible pour le contrôle');
const [photoQuestion,photoAnswer]=PBC.repair(all[35][0],all[35][1]);
if(photoAnswer!=='LA SUEDE')throw new Error(`La note photo a contaminé la réponse : « ${photoAnswer} »`);
if(!reviewReason(photoQuestion))throw new Error('La question dépendant de la photo n’est pas signalée à vérifier après réparation');
if(PBC.isGrave(photoQuestion,photoAnswer))throw new Error('La question dépendant de la photo a été rejetée au lieu d’être mise à vérifier');
if(reviewReason(PBC.repair(all[34][0],all[34][1])[0]))throw new Error('Une question autonome a été signalée à tort comme dépendante d’une image');
let healthy=0,review=0,grave=0;
for(const [q0,a0] of all){const [q,a]=PBC.repair(q0,a0),reason=PBC.isGrave(q,a);if(reason)grave++;else if(reviewReason(q))review++;else healthy++;}
if(healthy!==63||review!==1||grave!==0)throw new Error(`Classement aperçu inattendu : ${healthy} saines, ${review} à vérifier, ${grave} rejetées`);
console.log(`PBC : ${all.length} fiches vérifiées individuellement (pages 2 à 6). Répartition : ${Object.entries(counts).map(([p,n])=>`p.${p}=${n}`).join(', ')}. Les 64 couples question-réponse sont contrôlés ; la fiche liée à la photo est classée à vérifier.`);
