#!/usr/bin/env node
const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..'),app=fs.readFileSync(path.join(root,'app.js'),'utf8');
const core=app.split('/*CORE*/')[1].split('/*END*/')[0];
const moduleCode=core+'\nmodule.exports={repair,isGrave,pretty,check,tokens,numerize};';
const Module=require('module'),m=new Module(path.join(root,'_core.cjs'));m.filename=path.join(root,'_core.cjs');m.paths=module.paths;m._compile(moduleCode,m.filename);
const {repair,isGrave}=m.exports;
const jsonPath=path.join(root,'questions.json');
if(!fs.existsSync(jsonPath)){console.log('Base déjà nettoyée : aucune modification.');process.exit(0)}
const source=JSON.parse(fs.readFileSync(jsonPath,'utf8'));
const rows=[],log=[];let removed=0,repaired=0;
for(const row of source){
 let [t,q,a]=row;const beforeQ=q,beforeA=a;
 [q,a]=repair(q,a);
 let reason=isGrave(q,a);
 if(/voleur de bicyclette/i.test(q)){reason='réponse hors sujet : la fiche donne Zavattini pour un cinéaste';}
 if(reason){removed++;log.push({t,reason,beforeQ,beforeA,after:null});continue}
 if(q!==beforeQ||a!==beforeA){repaired++;log.push({t,reason:'réparation / orthographe',beforeQ,beforeA,afterQ:q,afterA:a});}
 rows.push([t,q,a]);
}
const esc=s=>JSON.stringify(s);
const js='// Base locale Amoursan’s Quiz — générée par scripts/clean-bank.js\nwindow.HERBIER = [\n'+rows.map(r=>'  ['+r[0]+', '+esc(r[1])+', '+esc(r[2])+']').join(',\n')+'\n];\n';
fs.writeFileSync(path.join(root,'questions.js'),js);
fs.unlinkSync(path.join(root,'questions.json'));
const lines=['# Corrections de la base','',`Fiches d’origine : ${source.length}. Fiches conservées : ${rows.length}. Réparées : ${repaired}. Supprimées : ${removed}.`,''];
for(const x of log){
 lines.push(`## Tome ${x.t} — ${x.reason}`,`- Énoncé avant : ${x.beforeQ}`,`- Réponse avant : ${x.beforeA}`);
 if(x.afterQ!==undefined)lines.push(`- Énoncé après : ${x.afterQ}`,`- Réponse après : ${x.afterA}`);
 lines.push('');
}
fs.writeFileSync(path.join(root,'CORRECTIONS.md'),lines.join('\n'));
const counts=Object.fromEntries(Array.from({length:9},(_,i)=>[i+1,rows.filter(r=>r[0]===i+1).length]));
console.log(`Nettoyage terminé : ${rows.length} conservées, ${repaired} réparées, ${removed} supprimées.`);
console.log('Totaux par tome :',counts);
