/* Amoursan’s Quiz : logique de l'appli. Le bloc CORE (correction et import) est indépendant de l'interface. */
/*CORE*/
const ARTICLES=new Set(['le','la','les','l','un','une','de','du','des','d','von','van','di','del','da','al','el']);
function tokens(s){
 const contractedD=/^\s*d[’']/i.test(String(s??''));
 let x=String(s??'').replace(/(?<=\d)[. ](?=\d{3}(?!\d))/g,'');
 x=x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/[^a-z0-9]+/g,' ').trim();
 let a=x?x.split(/\s+/):[];
 a=a.map(t=>{let m=t.match(/^(\d+)(?:er|ere|re|e|eme|nd|nde)$/);if(m)return String(Number(m[1]));return /^\d+$/.test(t)?String(Number(t)):t});
 while(a.length>=2&&ARTICLES.has(a[0])&&!(contractedD&&a[0]==='d'))a.shift();
 return a;
}
function roman(t,allowSingle=true){
 if(!/^[ivxlcdm]+$/.test(t))return null;
 if(!allowSingle&&t.length===1)return null;
 const v={i:1,v:5,x:10,l:50,c:100,d:500,m:1000};let n=0;
 for(let i=0;i<t.length;i++)n+=v[t[i]]<(v[t[i+1]]||0)?-v[t[i]]:v[t[i]];
 const canon=n>0&&n<=3999?(()=>{let z=n,o='';for(const [a,b] of [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']])while(z>=a){o+=b;z-=a}return o.toLowerCase()})():null;
 return canon===t?n:null;
}
const SMALL={'un':1,'une':1,'deux':2,'trois':3,'quatre':4,'cinq':5,'six':6,'sept':7,'huit':8,'neuf':9,'dix':10,'onze':11,'douze':12,'treize':13,'quatorze':14,'quinze':15,'seize':16};
const TENS={'vingt':20,'trente':30,'quarante':40,'cinquante':50,'soixante':60};
function numerize(input){
 const a=[...input],out=[];
 for(let i=0;i<a.length;){
  let t=a[i];
  if(t==='ier'||t==='iere'){out.push('1');i++;continue}
  let m=t==='vie'?null:t.match(/^([ivxlcdm]{2,})(?:e|eme|er|ere)$/);if(m){const r=roman(m[1]);if(r!==null){out.push(String(r));i++;continue}}
  // Longest French number phrase, before Roman numerals (DIX is dix).
  let best=null;
  for(let j=i+1;j<=a.length;j++){const v=parseFrenchNumber(a.slice(i,j));if(v!==null)best={j,v}}
  if(best){out.push(String(best.v));i=best.j;continue}
  const r=roman(t,i>0&&t!=='d');if(r!==null){out.push(String(r));i++;continue}
  out.push(t);i++;
 }
 return out;
}
function parseFrenchNumber(w){
 if(!w.length)return null;
 if(w.length===1&&SMALL[w[0]])return SMALL[w[0]];
 let i=0,n=0,cur=0,used=false;
 while(i<w.length){
  let t=w[i];
  if(t==='quatre'&&w[i+1]==='vingt'){cur+=80;used=true;i+=2;if(w[i]==='s')i++;if(w[i]==='et')i++;if(SMALL[w[i]]&&SMALL[w[i]]<=16)cur+=SMALL[w[i++]];continue}
  if(SMALL[t]){cur+=SMALL[t];used=true;i++;continue}
  if(TENS[t]){cur+=TENS[t];used=true;i++;if(w[i]==='et')i++;if(SMALL[w[i]]&&SMALL[w[i]]<=16){cur+=SMALL[w[i++]]}continue}
  if(t==='soixante'&&w[i+1]==='dix'){cur+=70;used=true;i+=2;continue}
  if(t==='cent'){cur=(cur||1)*100;used=true;i++;continue}
  if(t==='mille'){n+=(cur||1)*1000;cur=0;used=true;i++;continue}
  return null;
 }
 return used?n+cur:null;
}
function normalizeForCompare(s){return numerize(tokens(s))}
function tokEq(a,b){
 if(a===b)return true;if(/[0-9]/.test(a+b)||a.length<5||b.length<5||a[0]!==b[0])return false;
 if(a===b)return true;
 if(Math.abs(a.length-b.length)>1)return false;
 let i=0,j=0,d=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++}else{if(++d>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++}}}
 return d+(i<a.length||j<b.length?1:0)<=1;
}
function cutHead(s){return String(s).split(/\s*;\s*|(?<=\))\.\s+(?=\p{Lu})/u)[0].split(/\)\.\s+/)[0].trim()}
function variants(exp){
 const all=[];
 for(let raw of String(exp??'').split(/\s+\/\s+/)){
  raw=cutHead(raw);
  raw=raw.replace(/\(refuser\b[^)]*\)/ig,' ').replace(/\s+/g,' ').trim();
  const acc=raw.match(/\(accepter\s+([^)]*)/i);if(acc){const name=raw.slice(0,acc.index).trim();for(let x of acc[1].split(/\bou\b/i).map(x=>x.trim()).filter(Boolean))all.push(x);raw=name}
  const f=raw.indexOf('('),outside=f>=0?raw.slice(0,f).trim():raw,inside=f>=0?(raw.slice(f+1).match(/^[^)]*/)||[''])[0].trim():'';
  const base=outside||raw;all.push(base);all.push(raw.replace(/\([^)]*\)/g,' ').replace(/\s+/g,' ').trim());
  if(inside){
   all.push(outside+' '+inside,inside+' '+outside);
   const sig=/^(?=[A-Z.]*[A-Z])[A-Z.]{2,10}$/.test(outside.replace(/\s/g,''))&&outside.replace(/[^A-Z]/g,'').length>=2;
   if(sig||inside.split(/\s+/).length>=3||/\balias\b/i.test(inside))all.push(inside);
  }
  // Suffixes from later proper-name words, plus particle + final word.
  const clean=outside.replace(/[’']/g,' ');
  const words=clean.trim().split(/\s+/).filter(Boolean);
  for(let i=1;i<words.length;i++)if(/^\p{Lu}/u.test(words[i])&&words[i].length>=4){
   const suffix=words.slice(i).join(' ');if(suffix.split(/\s+/).length>=2)all.push(suffix);if(i===words.length-1&&words.length>=2)all.push(words[words.length-2].toLowerCase()==='d'?"d'"+words.at(-1):words.slice(-2).join(' '));
   const last=words.at(-1);if(words.length<=3)all.push(last);
   if(i>0&&/^(de|du|des|d)$/i.test(words[i-1]))all.push(words[i-1].toLowerCase()==='d'?"d'"+words.slice(i).join(' '):words.slice(i-1).join(' '));
  }
 }
 return [...new Set(all.map(x=>normalizeForCompare(x).join(' ')).filter(Boolean))];
}
function canonicals(exp){return String(exp??'').split(/\s*\/\s*/).map(x=>cutHead(x).replace(/\s*\([^)]*\)/g,'').trim()).map(x=>normalizeForCompare(x).join(' ')).filter(Boolean)}
function check(given,expected,ctx={}){
 const raw=String(given??'').trim();if(!raw)return false;
 const refused=String(expected??'').match(/\(refuser\s+([^)]*)\)/i);if(refused&&normalizeForCompare(raw).join(' ')===normalizeForCompare(refused[1]).join(' '))return false;
 const rawTokens=tokens(raw), rawRoman=rawTokens.length===1&&roman(rawTokens[0])!==null&&parseFrenchNumber(rawTokens)===null;
 const g=rawRoman?rawTokens:normalizeForCompare(raw),gs=g.join(' ');if(!g.length)return false;
 const own=canonicals(expected);
 if(g.length>=2&&g.every(t=>t.length>=4||/\d/.test(t))&&ctx.block){
  const blocks=ctx.block instanceof Set?ctx.block:new Set(ctx.block);
  if(blocks.has(gs)&&!own.includes(gs))return false;
 }
 const romanExpected=String(expected??'').split(/\s*\/\s*/).some(part=>{const h=cutHead(part).replace(/\s*\([^)]*\)/g,'').trim();const tt=tokens(h);return tt.length===1&&roman(tt[0])!==null&&parseFrenchNumber(tt)===null});
 if(romanExpected&&rawTokens.length===1)return String(expected).split(/\s*\/\s*/).some(part=>{const h=cutHead(part).replace(/\s*\([^)]*\)/g,'').trim();const tt=tokens(h);return tt.length===1&&tt[0]===rawTokens[0]&&parseFrenchNumber(tt)===null});
 return variants(expected).some(v=>{const b=v.split(' ');return b.length===g.length&&b.every((t,i)=>tokEq(t,g[i]))});
}
function otherForms(expected){return String(expected??'').split(/\s*\/\s*/).slice(1).map(x=>pretty(x)).filter(Boolean).join(' / ')}
function pretty(expected){return cutHead(String(expected??'').split(/\s*\/\s*/)[0]).replace(/\s*\(refuser[^)]*\)/ig,'').replace(/\s*\(accepter[^)]*\)/ig,'').trim()}
function repair(q,a){
 let Q=String(q??'').trim(),A=String(a??'').trim();
 const i=Q.lastIndexOf('?'),tail=i>=0?Q.slice(i+1).trim():'';
 if(i>=0&&tail){
  if(/^(?:\*\s*)?voir\s+(?:(?:la\s+)?(?:photo|image|illustration|document|carte)\b|p(?:age)?\.?\s*\d+)/i.test(tail)){}
  else if(/^\((?:dix)\)$/i.test(tail))Q=Q.slice(0,i+1);
  else if(/^[«"]$/.test(tail)||tail==='(')Q=Q.slice(0,i+1);
  else if(tail.endsWith('(')&&A.endsWith(')')){A=tail.slice(0,-1).trim()+' ('+A.slice(0,-1).trim()+')';Q=Q.slice(0,i+1)}
  else if(tail.endsWith('/')){A=A+' / '+tail.slice(0,-1).trim();Q=Q.slice(0,i+1)}
  else if(/^(la|le|les|l['’]|fra)$/i.test(tail)){A=tail+' '+A;Q=Q.slice(0,i+1)}
  else if(tail.length<=40&&/^\p{Lu}/u.test(tail)&&!tail.includes('(')){A=tail+' '+A;Q=Q.slice(0,i+1)}
 }
 let m=A.match(/^\(([^()]*)\)\s+(.+)$/);if(m&&!/^(pi\s*=|on lui\b)/i.test(A))A=/^Hitler$/i.test(m[1].trim())?'Hitler ('+m[2].trim()+')':m[2].trim()+' ('+m[1].trim()+')';
 m=A.match(/^\((.+\balias\b.+)\)$/i);if(m){const x=m[1].split(/\balias\b/i);A=x.slice(1).join('alias').trim()+' ('+x[0].trim()+')'}
 if(/troisième décimale.*pi|3e décimale.*pi/i.test(Q))A='1';
 A=A.replace(/\s*\(accepter\b[^)]*$/i,'').trim().replace(/\)\)/g,')').replace(/\bne\.\s/g,'ne ');Q=Q.replace(/\)\)/g,')').replace(/\bne\.\s/g,'ne ');
 const fixes=[['Didérot','Diderot'],['Jerôme','Jérôme'],['Coplophon','Colophon'],['Aleandrie','Alexandrie'],['Margueritte','Marguerite'],['Abd al-Malick','Abd al-Malik'],['Rhodes Island','Rhode Island'],['Évangélisa','Evangelista'],['Sophocles','Sophocle'],['Ls sacre','Le sacre'],['PNL','prix Nobel']];
 for(const [x,y] of fixes){Q=Q.replaceAll(x,y);A=A.replaceAll(x,y)}
 if(/\bJelinek\b/i.test(Q+' '+A))A=A.replace(/\bElfried\b/g,'Elfriede');
 A=A.replace(/^xL$/,'XL').replace(/^Orfoi$/,'Orfroi').replace('Beveridge (Lord William Henry ».','Beveridge (William Henry)');Q=Q.replace('Beveridge (Lord William Henry ».','Beveridge (William Henry)');
 return [Q,A];
}
function isGrave(q,a){
 q=String(q??'').trim();a=String(a??'').trim();
 if(!q||!a)return'énoncé ou réponse vide';
 if(!variants(a).length)return'aucune variante exploitable';
 if(/^[\p{P}\p{S}\s]+$/u.test(a)||/^[A-Za-zÀ-ÿ]\s*:$/.test(a))return'réponse réduite à de la ponctuation';
 if(/\b(nommez-en|citez-en|deux autres)\b/i.test(q))return'énumération incomplète';
 if(/\bde et\b/i.test(q))return'énoncé corrompu : « de et »';
 if(/\baccepter\b/i.test(q)&&!q.includes('?'))return'note accepter intégrée à l’énoncé';
 const i=q.lastIndexOf('?');if(i>=0){const tail=q.slice(i+1).trim();const externalVisual=/^(?:\*\s*)?voir\s+(?:(?:la\s+)?(?:photo|image|illustration|document|carte)\b|p(?:age)?\.?\s*\d+)/i.test(tail);if(tail&&tail.length<=40&&!externalVisual&&!/^\((traduction|en fait)\b/i.test(tail))return'queue parasite après le point d’interrogation'}
 return null;
}
const stars=s=>s.replace(/\*+/g,'').replace(/\s+/g,' ').trim();
function boldSegs(s){const o=[];let b=0,buf='';for(const m of s.matchAll(/\*+|[^*]+/g)){const t=m[0];if(t[0]==='*'){if((t.length>>1)%2){if(buf)o.push([buf,b]);buf='';b=!b}}else buf+=t}if(buf)o.push([buf,b]);return o}
function split(body){
 const pl=stars(body);
 // Les marqueurs de réponse existent sous plusieurs formes dans les documents : R-, R :, R/,
 // Rép., Réponse :, etc. On prend le dernier marqueur situé après un énoncé non vide.
 const re=/(?:(?<=\s)|(?<=[?!.]))(?:R(?:éponse|ep(?:onse)?)?\.?\s*[-:/.–—]\s*|Réponse(?:\s+attendue)?\s*[:：–—-]\s*|Solution\s*[:：–—-]\s*|Je\s+suis\s*[:：–—-]\s*|Je\s+m['’]appelle\s*[:：–—-]\s*|Mon\s+nom\s+est\s*[:：–—-]\s*|Il\s+s['’]agit\s+de\s*[:：–—-]\s*|C['’]est\s*[:：–—-]\s*)/gi;
 let m,last=null;while((m=re.exec(pl)))if(m.index>0&&m.index+m[0].length<pl.length)last=m;
 if(last)return[pl.slice(0,last.index).trim(),pl.slice(last.index+last[0].length).trim()];
 const sg=boldSegs(body),k=sg.map(x=>x[1]&&x[0].trim()?1:0).lastIndexOf(1);
 if(k>=0){const bf=stars(sg.slice(0,k).map(x=>x[0]).join('')),sd=stars(sg[k][0]);if(!sd.includes('?')){if(bf&&(bf.includes('?')||bf.length>25))return[bf,sd]}else{const i=sd.lastIndexOf('?'),t=sd.slice(i+1).trim();if(t)return[bf+' '+sd.slice(0,i+1),t];if(bf.endsWith('?')&&sd.length<90)return[bf,sd]}}
 const i=pl.lastIndexOf('?');if(i>0&&i<pl.length-1){const t=pl.slice(i+1).trim();if(t&&t.length<=200)return[pl.slice(0,i+1).trim(),t.replace(/^(?:R(?:éponse|ep(?:onse)?)?\.?\s*[-:/.–—]\s*)/i,'').trim()]}
 return null;
}
function pdfTextToParserText(text){
 const lines=String(text??'').replace(/\u00a0/g,' ').split(/\r?\n+/).map(x=>x.trim()).filter(Boolean);
 const out=[],pending=[];let started=false,answers=0;
 const marker=/^(?:R(?:éponse|ep(?:onse)?)?\s*[-:/–—]|Réponse(?:\s+attendue)?\s*[:：–—-]|Solution\s*[:：–—-]|Je\s+suis\s*[:：–—-]|Je\s+m['’]appelle\s*[:：–—-]|Mon\s+nom\s+est\s*[:：–—-]|Il\s+s['’]agit\s+de\s*[:：–—-]|C['’]est\s*[:：–—-])\s*(.*)$/i;
 const inlineMarker=/^(.*?)\s+(?:R(?:éponse|ep(?:onse)?)?\s*[-:/–—]|Réponse(?:\s+attendue)?\s*[:：–—-]|Solution\s*[:：–—-]|Je\s+suis\s*[:：–—-]|Je\s+m['’]appelle\s*[:：–—-]|Mon\s+nom\s+est\s*[:：–—-]|Il\s+s['’]agit\s+de\s*[:：–—-]|C['’]est\s*[:：–—-])\s*(.+)$/i;
 const flushAnswer=(answer)=>{
  let q=pending.join(' ').replace(/\s+/g,' ').trim();pending.length=0;
  q=q.replace(/^[A-Z]\.\s*/,'');
  if(q&&answer.trim()){out.push(q,'R- '+answer.trim());answers++}
 };
 for(const line of lines){
  if(/^Série\s+\d+$/i.test(line)||/^GÉNIE EN HERBE$/i.test(line)||/^.+séries? de questions$/i.test(line))continue;
  if(!started)started=true;
  const answer=line.match(marker);
  if(answer){flushAnswer(answer[1]);continue}
  const inline=line.match(inlineMarker);
  if(inline){pending.push(inline[1]);flushAnswer(inline[2]);continue}
  pending.push(line);
 }
 // If no explicit answer marker was found, let the regular parser try its usual formats.
 return answers?out.join('\n'):String(text??'');
}
function parse(text){
 const items=[],bad=[],pre=/^\s*(?:[-•]|\d+\s*[-.)])\s*/;
 const lines=String(text??'').replace(/\u00a0/g,' ').split(/\r?\n+/).map(x=>x.trim()).filter(Boolean);
 let pend=null,clues=[];
 const clean=x=>stars(String(x??'')).replace(/\s+/g,' ').trim();
 const startsQuestion=x=>pre.test(x)||/^\s*(?:qui|que|quel(?:le)?s?|comment|pourquoi|quand|où|combien|en quelle|dans quelle|citez|nommez|identifiez)\b/i.test(clean(x));
 const isBoldHeading=x=>{const z=boldSegs(x).filter(v=>v[0].trim());return z.length===1&&z[0][1]&&clean(x).length<=100&&!clean(x).includes('?')&&!/^R(?:éponse|ep)?\s*[-:/.]/i.test(clean(x))};
 const isPlainHeading=(x,next)=>{const z=clean(x);return z.length>1&&z.length<=65&&!z.includes('?')&&!pre.test(z)&&!/^R(?:éponse|ep)?\s*[-:/.]/i.test(z)&&!!next&&startsQuestion(next)};
 const flush=()=>{if(clues.length){bad.push(clues.join('\n'));clues=[]}if(pend){bad.push(pend);pend=null}};
 const scoreLine=x=>{const m=clean(x).match(/^(\d+)\s*(?:pts?|points?)?\s*[-–—]\s*(.+)$/i);return m?{n:Number(m[1]),text:m[2].trim()}:null};
 for(let i=0;i<lines.length;i++){
  const raw=lines[i],body=raw.replace(pre,''),pl=clean(body),next=lines[i+1]||'';
  if(!pl)continue;
  // Certaines manches d'identification donnent plusieurs indices à points décroissants
  // (40/30/20/10 ou 4/3/2/1), puis une réponse unique. On conserve tous les indices ensemble.
  const score=scoreLine(raw),nextScore=scoreLine(next);
  if(!clues.length&&score&&nextScore&&score.n>nextScore.n){clues.push(score.text);continue}
  if(clues.length){
   if(score){const scoredInline=split(score.text);if(scoredInline&&scoredInline[1]){clues.push(scoredInline[0]);items.push([clues.join('\n'),scoredInline[1]]);clues=[]}else clues.push(score.text);continue}
   const answerLine=pl.match(/^\W*(?:r[ée]ponses?|r[ée]p\.?|r|solution|je\s+suis)\s*[-:/.–—:：]\s*(.+)$/i);
   const inline=split(body);
   if(answerLine){items.push([clues.join('\n'),answerLine[1].trim()]);clues=[];continue}
   if(inline&&inline[1]){clues.push(inline[0].replace(/^\s*\d+\s*(?:pts?|points?)?\s*[-–—]\s*/,''));items.push([clues.join('\n'),inline[1]]);clues=[];continue}
   if(isBoldHeading(raw)||isPlainHeading(raw,next)){flush();continue}
   // Les indices peuvent être coupés sur plusieurs paragraphes ; on les conserve sans les réécrire.
   if(!startsQuestion(raw)&&!pre.test(raw)&&pl.length<=500){clues.push(pl);continue}
   flush();
  }
  // Une ligne de réponse explicite doit être traitée AVANT la détection des titres :
  // « R- Ilya… » peut sinon être pris pour un titre court placé avant la question suivante.
  const r=pl.match(/^\W*(?:r[ée]ponses?|r[ée]p\.?|r|solution|je\s+suis)\s*[-:/.–—:：]\s*(.+)$/i);
  if(r){if(pend){items.push([pend,r[1].trim()]);pend=null}continue}
  // Les titres de rubrique sont des blocs à part entière, pas des réponses courtes.
  // Le gras est un indice fort ; à défaut, un intitulé court précédant une nouvelle question numérotée.
  if(isBoldHeading(raw)||(!pend&&isPlainHeading(raw,next))){flush();continue}
  const s=split(body);
  if(s&&s[0]&&s[1]){if(pend&&(/[,;:]\s*$|[-–—]\s*$|(?:à|au|aux|de|du|des|dans|sur|par|pour|que|qui|et|ou|avec|sans|en|l['’]|d['’])$/i.test(pend)||/^[a-zà-öø-ÿ]/.test(clean(body))) ){items.push([pend+' '+s[0].trim(),s[1].trim()]);pend=null}else{flush();items.push([s[0].trim(),s[1].trim()])}continue}
  if(pend){
   // Certains rédacteurs coupent un même énoncé sur plusieurs paragraphes Word.
   // On rattache la ligne suivante si la précédente se termine sur une préposition/liaison
   // ou si la continuation commence en minuscule ; un marqueur de réponse sur la suite est conservé.
   const incomplete=/[,;:]\s*$|[-–—]\s*$|(?:à|au|aux|de|du|des|dans|sur|par|pour|que|qui|et|ou|avec|sans|en|l['’]|d['’])$/i.test(pend);
   const continuation=/^[a-zà-öø-ÿ]/.test(pl);
   if(!incomplete&&!continuation&&isPlainHeading(raw,next)){flush();continue}
   if(incomplete||continuation){
    const continued=split(body);
    if(continued&&continued[1]){items.push([pend+' '+continued[0].trim(),continued[1].trim()]);pend=null;continue}
    pend+=' '+pl;continue;
   }
   if(!startsQuestion(raw)&&pl.length<=240){items.push([pend,pl]);pend=null;continue}
   flush();
  }
  if(startsQuestion(raw)||pl.includes('?'))pend=pl;
 }
 flush();
 return{items,bad};
}
function pdfFaceToParserText(lines,initialActive=false){
 // Détecte les blocs descriptifs à partir de leur structure, pas d'une seule
 // formulation : un intitulé de rubrique ouvre un bloc, une ligne-réponse le ferme.
 const src=lines.map(x=>String(x??'').replace(/\u00a0/g,' ').trim()).filter(Boolean);
 const marker=/^(?:(?:je\s+suis|je\s+me\s+nomme|mon\s+nom\s+est|je\s+m'appelle|réponse(?:\s+attendue)?|reponse(?:\s+attendue)?|solution|answer|il\s+s'agit\s+de|c'est|nom)\s*[:：–—-]\s*)(.+)$/i;
 const inline=/(?:^|\s)(?:je\s+suis|je\s+me\s+nomme|mon\s+nom\s+est|je\s+m'appelle|réponse(?:\s+attendue)?|reponse(?:\s+attendue)?|solution|answer)\s*[:：–—-]\s*(.+)$/i;
 const section=/^(?:face[\s-]*à[\s-]*face|face[\s-]*a[\s-]*face|jeu\s+décisif|jeu\s+decisif|identification|description(?:s)?\s+à\s+deviner)\b/i;
 const heading=/^(?:thème|theme|sujet|rubrique|catégorie|categorie|topic|category)\s*(?:n[°o.]?\s*\d+\s*)?[:#-]/i;
 let active=!!initialActive,pending=[],converted=[];
 const flush=(answer)=>{
  const body=pending.join(' ').replace(/\s+/g,' ').trim();pending=[];
  if(body&&answer){
   const cleanBody=/^(?:qui|que)\s+suis-je\s*\?/i.test(body)?body:body;
   const cleanAnswer=answer.trim().replace(/\s*\(\s*\*[^)]*\)\s*$/,'').replace(/-\s+/g,'-').trim();
   converted.push(cleanBody+' R- '+cleanAnswer);
  }
 };
 for(let i=0;i<src.length;i++){
  const line=src[i];
  if(section.test(line)||/^(?:qui|que)\s+suis-je\s*\?/i.test(line)){active=true;pending=[];continue}
  if(heading.test(line)){if(active)pending=[];continue}
  if(!active)continue;
  const answer=line.match(marker);
  if(answer){flush(answer[1]);continue}
  const inLine=line.match(inline);
  if(inLine&&pending.length){pending.push(line.slice(0,inLine.index).trim());flush(inLine[1]);continue}
  // Certains documents omettent le libellé de réponse : une ligne autonome,
  // courte et majoritairement en capitales peut clore le bloc descriptif.
  const upper=line.replace(/[^\p{L}\p{N}]/gu,'');
  const looksLikeAnswer=pending.join(' ').length>80&&line.length<=90&&upper.length>=2&&upper===upper.toLocaleUpperCase('fr-FR')&&!/[?]$/.test(line)&&!heading.test(line);
  if(looksLikeAnswer){flush(line);continue}
  if(heading.test(line)){pending=[];continue}
  pending.push(line);
 }
 return converted.length?converted.join('\n'):null;
}
function pdfRowsToTableText(rows,pageWidth){
 const cut=pageWidth*.65;
 const rightStarts=rows.flatMap(r=>r.parts.filter(p=>p.x>=cut).map(p=>p.x));
 const clustered=rightStarts.some(x=>rightStarts.filter(y=>Math.abs(y-x)<18).length>=5);
 if(!clustered)return null;
 const out=[];let q='',a='';
 const flush=()=>{let question=q.replace(/^\s*\d+\s*/, '').replace(/\s+/g,' ').trim();question=question.replace(/\s+\*\s*\([^)]*\)\s*$/,'').trim();const answer=a.replace(/\s+/g,' ').replace(/-\s+/g,'-').trim();if(question&&answer)out.push(question.replace(/^\s*[?!.]?\s*\d+\s*/, '')+' R- '+answer);else if(question)out.push(question);q='';a=''};
 for(const row of rows){
  const ordered=row.parts.slice().sort((a,b)=>a.x-b.x);
  const left=ordered.filter(p=>p.x<cut).map(p=>p.text).join(' ').replace(/\s+/g,' ').trim();
  const right=ordered.filter(p=>p.x>=cut).map(p=>p.text).join(' ').replace(/\s+/g,' ').trim();
  if(!left&&!right)continue;
  if(/^(?:Jeu[ -]décisif\b|Face[ -àa]\s*face\b)/i.test(left)){if(q&&a)flush();break}
  if(/^(?:Thème\b|Club\b|Auteur\b|Date\b|Pts?\b|Question\b|9 points gagnants\b|4 à la suite\b)/i.test(left)){if(q&&a)flush();continue}
  // Les notes de bas de tableau ne font pas partie de l'énoncé.
  if(/^\s*\(?\s*\*/.test(left)){continue}
  if(right){
   if(left){if(q&&a&&/^\s*[?!.]?\s*\d{1,2}\s+\S/.test(left))flush();q+=(q?' ':'')+left;a+=(a?' ':'')+right}
   else if(q)a+=(a?' ':'')+right;
   continue;
  }
  if(left){
   if(/^\s*[?!.]?\s*\d{1,2}\s+\S/.test(left)&&q&&a)flush();
   q+=(q?' ':'')+left;
  }
 }
 if(q)flush();
 return out.length?out.join('\n'):null;
}
/*END*/

// Lecture PDF à la demande : le reste de l'application ne charge pas PDF.js.
// La bibliothèque et son worker sont épinglés à la même version.

async function readPdfText(file){
 const version='4.10.38',bases=[new URL('vendor/pdfjs/',location.href).href,`https://cdn.jsdelivr.net/npm/pdfjs-dist@${version}/build/`];
 let pdfjs,base;
 for(const b of bases){try{pdfjs=await import(b+'pdf.mjs');base=b;break}catch(_){}}
 if(!pdfjs)throw new Error('Impossible de charger le lecteur PDF. Vérifie ta connexion Internet puis réessaie.');
 pdfjs.GlobalWorkerOptions.workerSrc=base+'pdf.worker.min.mjs';
 const data=new Uint8Array(await file.arrayBuffer());
 const doc=await pdfjs.getDocument({data}).promise;
 const pages=[];let extractedChars=0,faceMode=false;
 for(let n=1;n<=doc.numPages;n++){
  const page=await doc.getPage(n),content=await page.getTextContent(),rows=[];
  for(const item of content.items){
   if(item.str)extractedChars+=item.str.trim().length;
   if(!item.str||!item.str.trim()||!item.transform)continue;
   const x=item.transform[4],y=item.transform[5],size=Math.hypot(item.transform[2],item.transform[3])||10;
   let row=rows.find(r=>Math.abs(r.y-y)<=Math.max(2,size*.22));
   if(!row){row={y,parts:[]};rows.push(row)}
   row.parts.push({x,text:item.str,width:item.width||0,size});
  }
  rows.sort((a,b)=>b.y-a.y);
  const table=pdfRowsToTableText(rows,page.view?.[2]||595);
  const lines=rows.map(row=>{row.parts.sort((a,b)=>a.x-b.x);let line='',right=null;for(const part of row.parts){const gap=right===null?0:part.x-right,spaceThreshold=Math.max(1.5,(part.size||10)*.23);if(line&&gap>spaceThreshold&&!/\s$/.test(line)&&!/^\s/.test(part.text))line+=' ';line+=part.text;right=part.x+part.width}return line.trim()}).filter(Boolean);
  // Les questionnaires de type « Qui suis-je ? » et « Face-à-face » placent la
  // réponse dans un paragraphe séparé : reconstituer le bloc avant le parseur générique.
  // Un même feuillet peut contenir un tableau puis un jeu descriptif.
  // Ne jamais exécuter les deux extracteurs sur la même page : cela duplique
  // les fiches et peut rattacher le jeu descriptif à la dernière ligne du tableau.
  const face=pdfFaceToParserText(lines,faceMode);
  if(lines.some(line=>/^(?:Face[\s-]*à[\s-]*face|Face[\s-]*a[\s-]*face|Jeu\s+décisif|Jeu\s+decisif|Identification|Descriptions?\s+à\s+deviner)\b/i.test(line)))faceMode=true;
  pages.push([table,face].filter(Boolean).join('\n')||pdfTextToParserText(lines.join('\n')));
 }
 if(extractedChars<20)throw new Error('Ce PDF semble être un scan ou un document sans texte sélectionnable. Il faut lui appliquer un OCR avant de pouvoir importer ses questions.');
 return pages.join('\n');
}

/* ===== Application : données, état, interface ===== */
const $=s=>document.querySelector(s),app=$('#app'),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* Boîtes de dialogue intégrées : aucune confirmation native du navigateur. */
function uiDialog({title='Confirmation',message='',kind='confirm',value='',placeholder='',confirmText, cancelText='Annuler',danger=false}={}){
 return new Promise(resolve=>{
  const overlay=document.createElement('div');overlay.className='aq-dialog-backdrop';overlay.innerHTML=`<section class="aq-dialog" role="dialog" aria-modal="true" aria-labelledby="aq-dialog-title" aria-describedby="aq-dialog-message"><div class="aq-dialog-mark">${kind==='prompt'?'✎':danger?'!':'?'}</div><h2 id="aq-dialog-title">${esc(title)}</h2><p id="aq-dialog-message">${esc(message)}</p>${kind==='prompt'?`<textarea class="aq-dialog-input" maxlength="300" placeholder="${esc(placeholder)}">${esc(value)}</textarea>`:''}<div class="aq-dialog-actions">${kind==='alert'?`<button type="button" class="btn" data-result="ok">Compris</button>`:`<button type="button" class="btn ghost" data-result="cancel">${esc(cancelText)}</button><button type="button" class="btn ${danger?'danger':'primary'}" data-result="ok">${esc(confirmText||(kind==='prompt'?'Valider':'Confirmer'))}</button>`}</div></section>`;
  document.body.appendChild(overlay);const field=overlay.querySelector('textarea');const finish=result=>{document.removeEventListener('keydown',key);overlay.classList.add('closing');setTimeout(()=>overlay.remove(),140);resolve(result)};
  overlay.addEventListener('click',e=>{const b=e.target.closest('[data-result]');if(b){finish(b.dataset.result==='cancel'?(kind==='prompt'?null:false):(kind==='prompt'?field.value:true));}else if(e.target===overlay&&kind!=='alert')finish(kind==='prompt'?null:false)});
  const key=e=>{if(e.key==='Escape'&&kind!=='alert'){finish(kind==='prompt'?null:false);document.removeEventListener('keydown',key)}if(e.key==='Enter'&&kind==='confirm'){finish(true);document.removeEventListener('keydown',key)}};document.addEventListener('keydown',key);
  (field||overlay.querySelector('[data-result="ok"]'))?.focus();
 });
}

let BASE=window.HERBIER||[],IM=[],ST={},REVIEW=[],SESS=[],DB;
let supabaseClient=null, authSession=null, authMessage='', authEmailDraft='', authPseudoDraft='', authPwDraft='', authPw2Draft='', authKind='', privacyReturn='';
/* Mode de l'écran de compte : signin | signup | forgot | recovery. Le lien de réinitialisation arrive avec type=recovery dans l'adresse ; on le lit avant que Supabase ne la nettoie. */
let authMode=/(^|[#&?])type=recovery\b/.test(location.hash+location.search)?'recovery':'signin';
/* Lien de confirmation d'e-mail (type=signup) : Supabase connecte alors automatiquement ; on déconnecte aussitôt pour que le joueur saisisse lui-même ses identifiants. */
const EMAIL_CONFIRMED=authMode!=='recovery'&&/(^|[#&?])type=signup\b/.test(location.hash+location.search);
try{if(window.supabase?.createClient&&window.AMOURSAN_SUPABASE?.url&&window.AMOURSAN_SUPABASE?.publishableKey){supabaseClient=window.supabase.createClient(window.AMOURSAN_SUPABASE.url,window.AMOURSAN_SUPABASE.publishableKey);}}catch(e){console.warn('Supabase indisponible :',e)}
/*SYNCCORE*/
/* Traduit les erreurs Supabase (en anglais) en messages français compréhensibles. */
const authErrorText=(e,fallback)=>{
 const m=String(e?.message||'').toLowerCase(),c=String(e?.code||'').toLowerCase();
 const map=[
  [/invalid login credentials|invalid_credentials/,'E-mail ou mot de passe incorrect.'],
  [/email not confirmed|email_not_confirmed/,'Adresse e-mail pas encore confirmée : clique sur le lien reçu par e-mail.'],
  [/already registered|already been registered|user_already_exists|email_exists/,'Un compte existe déjà avec cette adresse e-mail.'],
  [/rate limit|too many requests|over_email_send_rate_limit|over_request_rate_limit|for security purposes/,'Trop de tentatives. Patiente quelques minutes puis réessaie.'],
  [/same password|different from the old password|same_password/,'Le nouveau mot de passe doit être différent de l’ancien.'],
  [/password should be|weak_password|known to be weak|pwned/,'Mot de passe trop faible : choisis-en un plus long ou moins courant.'],
  [/captcha/,'La vérification anti-robot a échoué. Réessaie.'],
  [/signups? not allowed|signup_disabled/,'Les inscriptions sont fermées pour le moment.'],
  [/invalid email|unable to validate email|email_address_invalid/,'Adresse e-mail invalide.'],
  [/failed to fetch|networkerror|network request failed|load failed/,'Connexion impossible. Vérifie ta connexion Internet.'],
  [/session|jwt|refresh token/,'Ta session a expiré. Reconnecte-toi.']
 ];
 for(const [re,t] of map)if(re.test(m)||re.test(c))return t;
 return fallback||'Une erreur est survenue. Réessaie plus tard.';
};
/* Pierres tombales : une liste supprimée sur un appareil ne doit pas revenir depuis le cloud à la synchro suivante. */
const TOMB_TTL=90*864e5;
const pruneTomb=(t,now=Date.now())=>{const o={};for(const [k,v] of Object.entries(t||{}))if(Number.isFinite(Number(v))&&now-Number(v)<TOMB_TTL)o[k]=Number(v);return o};
/* Fusion pure (sans réseau ni IndexedDB) des données locales et du cloud. */
function mergeAccountData({cloud={},remoteProgress=null,localImports=[],localReview=[],localStats={},localPrefs={},localTomb={}},now=Date.now()){
 const tomb=pruneTomb(cloud.tombstones?.imports,now);
 for(const [k,v] of Object.entries(localTomb?.imports||{}))tomb[k]=Math.max(Number(tomb[k]||0),Number(v)||0);
 const tombKept=pruneTomb(tomb,now);
 const dead=x=>tombKept[x.id]!==undefined&&Number(tombKept[x.id])>Number(x.restoredAt||0);
 const imports=new Map();
 for(const x of [...(cloud.imports||[]),...localImports])if(x?.id&&!dead(x))imports.set(x.id,x);
 const review=new Map();
 for(const x of [...(cloud.review||[]),...localReview])if(x?.key){const old=review.get(x.key);if(!old||Number(x.due||0)>=Number(old.due||0)||Number(x.lapses||0)>Number(old.lapses||0))review.set(x.key,x)}
 const remoteStats=cloud.stats||{};
 const xpTarget=Math.max(Number(localStats.xpTarget||0),Number(localStats.xp||0),Number(remoteStats.xpTarget||0),Number(remoteStats.xp||0),Number(remoteProgress?.xp||0));
 const stats={xp:xpTarget,xpTarget,best:Math.max(Number(localStats.best||0),Number(remoteStats.best||0),Number(remoteProgress?.best_streak||0))};
 const prefs=(cloud.prefs&&Number(cloud.prefs.updated||0)>Number(localPrefs.updated||0))||(cloud.prefs&&!localPrefs.updated&&!cloud.prefs.updated)?cloud.prefs:localPrefs;
 const tombstones={imports:tombKept};
 return {snapshot:{version:1,stats,prefs,imports:[...imports.values()],review:[...review.values()],tombstones},stats,prefs,tomb:tombstones};
}
/*ENDSYNCCORE*/
let TOMB={imports:{}};
/* Nom de la base IndexedDB conservé tel quel : le changer ferait perdre les imports et l'historique existants. */
const DBNAME='herbier';
const COUNTS=BASE.reduce((o,x)=>(o[x[0]]=(o[x[0]]||0)+1,o),{});
const fmt=n=>Number(n).toLocaleString('fr-FR');
const fiches=n=>fmt(n)+(n>1?' fiches':' fiche');
function dbOpen(){return new Promise((ok,no)=>{const r=indexedDB.open(DBNAME,1);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('imports',{keyPath:'id'});d.createObjectStore('review',{keyPath:'key'});d.createObjectStore('sessions',{keyPath:'id'});d.createObjectStore('settings',{keyPath:'key'})};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
function all(store){return new Promise((ok,no)=>{const r=DB.transaction(store).objectStore(store).getAll();r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
function put(store,v){return new Promise((ok,no)=>{const tx=DB.transaction(store,'readwrite');tx.objectStore(store).put(v);tx.oncomplete=ok;tx.onerror=()=>no(tx.error)})}
function del(store,k){return new Promise((ok,no)=>{const tx=DB.transaction(store,'readwrite');tx.objectStore(store).delete(k);tx.oncomplete=ok;tx.onerror=()=>no(tx.error)})}
function imports(){return IM}async function saveSt(skipSync=false){await put('settings',{key:'stats',value:ST});if(!skipSync&&authSession&&navigator.onLine)setTimeout(()=>syncAccountData(),0)}

/* Synchronisation du compte : IndexedDB reste la copie locale et fonctionne hors ligne.
   Le compte reçoit une fusion, jamais un remplacement aveugle des données locales. */
let syncInFlight=null,lastSyncAt=null,syncAgain=false;
async function syncAccountData(){
 if(!supabaseClient||!authSession?.user?.id)return {ok:false,offline:true};
 if(syncInFlight){syncAgain=true;return syncInFlight}
 syncInFlight=(async()=>{
  const userId=authSession.user.id;
  const [localImports,localReview,localSessions,settingsRows]=await Promise.all([all('imports'),all('review'),all('sessions'),all('settings')]);
  const localStats=settingsRows.find(x=>x.key==='stats')?.value||ST||{};
  const localPrefs=settingsRows.find(x=>x.key==='prefs')?.value||{tomes:[...S.tomes],ext:[...S.ext],n:S.n,chrono:S.chrono};
  const [remoteSettings,remoteProgress,remoteSessions]=await Promise.all([
   supabaseClient.from('user_settings').select('settings').eq('user_id',userId).maybeSingle(),
   supabaseClient.from('user_progress').select('xp,level,best_streak').eq('user_id',userId).maybeSingle(),
   supabaseClient.from('user_sessions').select('client_id,played_at,score,points,best_streak,misses').eq('user_id',userId).order('played_at',{ascending:false}).limit(500)
  ]);
  for(const r of [remoteSettings,remoteProgress,remoteSessions])if(r.error)throw r.error;
  const cloud=remoteSettings.data?.settings||{};
  const localTomb=settingsRows.find(x=>x.key==='tombstones')?.value||TOMB;
  const merged=mergeAccountData({cloud,remoteProgress:remoteProgress.data,localImports,localReview,localStats,localPrefs,localTomb});
  const {snapshot,stats:mergedStats,prefs:mergedPrefs}=merged;
  const {error:settingsError}=await supabaseClient.from('user_settings').upsert({user_id:userId,settings:snapshot,updated_at:new Date().toISOString()},{onConflict:'user_id'});
  if(settingsError)throw settingsError;
  const {error:progressError}=await supabaseClient.from('user_progress').upsert({user_id:userId,xp:mergedStats.xp,level:levelInfo(mergedStats.xp).L+1,best_streak:mergedStats.best,updated_at:new Date().toISOString()},{onConflict:'user_id'});
  if(progressError)throw progressError;
  /* Le trigger SQL peut plafonner le gain : on relit le total réellement crédité.
     xpTarget conserve le reliquat pour les prochaines synchronisations. */
  const {data:acceptedProgress,error:acceptedError}=await supabaseClient.from('user_progress').select('xp,best_streak').eq('user_id',userId).maybeSingle();
  if(acceptedError)throw acceptedError;
  const acceptedStats={...mergedStats,xp:Number(acceptedProgress?.xp??mergedStats.xp),xpTarget:Math.max(mergedStats.xpTarget||mergedStats.xp,Number(acceptedProgress?.xp||0)),best:Math.max(mergedStats.best,Number(acceptedProgress?.best_streak||0))};
  const sessionMap=new Map();
  for(const x of [...(remoteSessions.data||[]).map(x=>({id:x.client_id,date:new Date(x.played_at).getTime(),score:x.score,points:x.points,streak:x.best_streak,misses:x.misses||[]})),...localSessions])if(x?.id!=null)sessionMap.set(String(x.id),x);
  const mergedSessions=[...sessionMap.values()].sort((a,b)=>Number(b.date)-Number(a.date));
  if(mergedSessions.length){
   const rows=mergedSessions.map(x=>({user_id:userId,client_id:String(x.id),played_at:new Date(Number(x.date)||Date.now()).toISOString(),score:Number(x.score||0),points:Number(x.points||0),best_streak:Number(x.streak||0),misses:x.misses||[],source:'practice'}));
   const {error}=await supabaseClient.from('user_sessions').upsert(rows,{onConflict:'user_id,client_id'});if(error)throw error;
  }
  if(syncAgain)return {ok:true,count:mergedSessions.length,deferred:true};/* données locales modifiées pendant la synchro : on ne les écrase pas, une nouvelle synchro suit */
  const keepIds=new Set(snapshot.imports.map(x=>x.id));
  for(const x of localImports)if(!keepIds.has(x.id))await del('imports',x.id);
  for(const x of snapshot.imports)await put('imports',x);
  for(const x of snapshot.review)await put('review',x);
  await put('settings',{key:'stats',value:acceptedStats});await put('settings',{key:'prefs',value:mergedPrefs});await put('settings',{key:'tombstones',value:merged.tomb});TOMB=merged.tomb;
  IM=await all('imports');REVIEW=await all('review');SESS=mergedSessions.slice(0,30);ST=acceptedStats;
  S.tomes=new Set(mergedPrefs.tomes||[]);S.ext=new Set((mergedPrefs.ext||[]).filter(id=>IM.some(x=>x.id===id)));S.n=mergedPrefs.n||20;S.chrono=mergedPrefs.chrono??30;
  try{await loadProfile()}catch(e){console.warn('Profil public indisponible :',e)}
  lastSyncAt=Date.now();return {ok:true,count:mergedSessions.length};
 })().catch(error=>{console.warn('Synchronisation Amoursan impossible :',error);return {ok:false,error}}).finally(()=>{syncInFlight=null});
 const first=await syncInFlight;
 if(syncAgain){syncAgain=false;return syncAccountData()}
 return first;
}
const S={tomes:new Set([1,2,3,4,5,6,7,8,9]),ext:new Set(),n:20,chrono:30};let G=null;
/* Temporisateurs de partie centralisés : tous annulés à chaque question, à la fin et quand on quitte. */
let gameTimers=[];
function gameTimer(fn,delay){const id=setTimeout(()=>{gameTimers=gameTimers.filter(x=>x!==id);fn()},delay);gameTimers.push(id);return id}
function clearGameTimers(){gameTimers.forEach(clearTimeout);gameTimers=[]}
let gameHistoryActive=false,ignoreGamePop=false;
/* Ajoute au total les points de la partie en cours (une seule fois), fin de partie ou abandon. */
async function commitPoints(){
 if(!G||G.saved||G.duel)return;G.saved=true;
 if(G.pts>0||G.best>0){const target=Math.max(Number(ST.xpTarget||0),Number(ST.xp||0))+G.pts;ST.xp=target;ST.xpTarget=target;ST.best=Math.max(ST.best||0,G.best);await saveSt(true)}
 /* Partie abandonnée : ses points comptent déjà dans le total, donc aussi dans le classement (même identifiant que la fin de partie, aucun doublon possible). */
 if(G.pts>0&&G.sessionId)await put('sessions',{id:G.sessionId,date:Date.now(),score:G.ok,points:G.pts,streak:G.best,misses:G.miss});
}
async function leaveGame(){
 if(!gameHistoryActive){go(home);return}
 if(!await uiDialog({title:'Quitter la partie ?',message:G&&G.duel?'Tu quittes l’affrontement : ton score ne sera pas classé.':'Les points déjà gagnés seront conservés. Le reste de la partie sera abandonné.',confirmText:'Quitter',danger:true}))return;
 gameHistoryActive=false;clearGameTimers();if(G&&G.duel&&typeof duelQuit==='function')duelQuit();await commitPoints();
 if(history.state?.amoursanQuizGame)history.replaceState({amoursanQuizGame:false},'',location.href);
 go(home);
}
addEventListener('popstate',()=>{
 if(!gameHistoryActive||ignoreGamePop)return;
 uiDialog({title:'Quitter la partie ?',message:G&&G.duel?'Tu quittes l’affrontement : ton score ne sera pas classé.':'Les points déjà gagnés seront conservés. Le reste de la partie sera abandonné.',confirmText:'Quitter',danger:true}).then(ok=>{if(ok){gameHistoryActive=false;clearGameTimers();if(G&&G.duel&&typeof duelQuit==='function')duelQuit();commitPoints().then(()=>authSession&&navigator.onLine?syncAccountData():null).then(()=>go(home))}else history.pushState({amoursanQuizGame:true},'',location.href)})
});
const buzz=n=>{try{navigator.vibrate&&navigator.vibrate(n)}catch(e){}};

/* ----- Icônes (traits simples, héritent de currentColor) ----- */
const svg=(d,extra='')=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
const ICON={
 check:svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
 cross:svg('<path d="M6 6l12 12M18 6L6 18"/>'),
 skip:svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
 time:svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
 back:svg('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
 user:svg('<circle cx="12" cy="8" r="3.6"/><path d="M4.8 20c.9-3.8 3.7-5.6 7.2-5.6s6.3 1.8 7.2 5.6"/>'),
 menu:svg('<path d="M4.5 7h15M4.5 12h15M4.5 17h15"/>'),
 eye:svg('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'),
 eyeoff:svg('<path d="M3 3l18 18M10.4 5.7A9.5 9.5 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-3.2 3.9M6.6 6.9A15.6 15.6 0 0 0 2.5 12S6 18.5 12 18.5c1.6 0 3-.4 4.3-1M9.9 9.9a2.8 2.8 0 0 0 4.2 3.7"/>'),
 flame:'<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 0c1 3 5 4 5 8a5 5 0 0 1-10 0c0-2 1-3 2-4 0 1 1 2 1.5 1.5C5 4 5 2 6 0z" fill="currentColor"/></svg>'
};
const mark=()=>`<img class="mark" src="assets-amoursan-logo.png" alt="Logo Amoursan : A-ruban métallique turquoise, bleu et orange" width="360" height="300" decoding="async">`;
/* Niveaux progressifs : passer du niveau L au suivant coûte 200 + 100×L points (200, 300, 400…). */
function levelInfo(xp){let L=0,left=Math.max(0,Math.floor(xp||0)),need=200;while(left>=need){left-=need;L++;need=200+100*L}return{L,into:left,need}}
const lvl=()=>levelInfo(ST.xp).L;
/* Titres : l'icône et le nom changent avec le niveau. Seuils calés sur les points réellement gagnés
   (une partie de 20 questions rapporte en moyenne 200 à 450 points ; le niveau L coûte 200+100×L points).
   Après le dernier titre nommé, un nouveau rang (II, III, IV…) arrive tous les RANK_STEP niveaux, sans limite. */
const TIERS=[
 {from:0,name:'Graine',color:'#1B9EAA',icon:svg('<path d="M12 20.5c-4 0-6.2-3-6.2-6.3 0-4 3.2-8 6.2-10.2 3 2.2 6.2 6.2 6.2 10.2 0 3.3-2.2 6.3-6.2 6.300z"/><path d="M12 20.5v-9"/>')},
 {from:3,name:'Pousse',color:'#1B9EAA',icon:svg('<path d="M12 21v-9"/><path d="M12 12C12 8 9 6 5 6c0 4 3 6 7 6z"/><path d="M12 14.500c0-3 2-5 6-5 0 3-2 5-6 5z"/>')},
 {from:6,name:'Tige',color:'#168D99',icon:svg('<path d="M12 21V5"/><path d="M12 9c0-3-2-5-5-5 0 3 2 5 5 5z"/><path d="M12 13c0-3 2-5 5-5 0 3-2 5-5 5z"/><path d="M12 17.500c0-2-1.5-3.5-4-3.5 0 2 1.5 3.5 4 3.500z"/>')},
 {from:10,name:'Fleur',color:'#F27658',icon:svg('<circle cx="12" cy="9" r="2"/><circle cx="12" cy="4.8" r="1.8"/><circle cx="16.2" cy="9" r="1.8"/><circle cx="7.8" cy="9" r="1.8"/><circle cx="12" cy="13.2" r="1.8"/><path d="M12 15v6"/>')},
 {from:15,name:'Érudit',color:'#172A79',icon:svg('<path d="M3.5 5.500c3-1 6-1 8.5 1v13c-2.5-2-5.5-2-8.5-1z"/><path d="M20.5 5.500c-3-1-6-1-8.5 1v13c2.5-2 5.5-2 8.5-1z"/>')},
 {from:20,name:'Sage',color:'#172A79',icon:svg('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.900c.6.5 1 1.2 1 2.100h5c0-.9.4-1.6 1-2.100A6 6 0 0 0 12 3z"/>')},
 {from:30,name:'Génie',color:'#F27658',icon:svg('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.100L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>')},
 {from:40,name:'Grand maître',color:'#C98A12',icon:svg('<path d="M4 19h16"/><path d="M5 19L3.5 8.500l5 4L12 5l3.5 7.5 5-4L19 19"/><circle cx="12" cy="14.5" r=".8"/>')}
];
const RANK_STEP=10;
const toRoman=n=>{let o='';for(const [v,r] of [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']])while(n>=v){o+=r;n-=v}return o};
const rankTier=n=>{const last=TIERS[TIERS.length-1];return {...last,from:last.from+(n-1)*RANK_STEP,rank:n,name:last.name+(n>1?' '+toRoman(n):'')}};
const tierOf=L=>{const last=TIERS[TIERS.length-1];if(L>=last.from)return rankTier(Math.floor((L-last.from)/RANK_STEP)+1);let t=TIERS[0];for(const x of TIERS)if(L>=x.from)t=x;return t};
const nextTier=L=>{const last=TIERS[TIERS.length-1];return TIERS.find(x=>x.from>L)||rankTier(Math.floor((L-last.from)/RANK_STEP)+2)};
const tierChip=(L,cls='')=>{const t=tierOf(L);return `<span class="tier-chip ${cls}" style="--c:${t.color}" title="${esc(t.name)}" role="img" aria-label="Titre : ${esc(t.name)}">${t.icon}${t.rank>1?`<sup class="tier-rank">${toRoman(t.rank)}</sup>`:''}</span>`};

/* ===== Profil public : pseudo + avatar (table public.profiles) =====
   Les autres joueurs ne voient jamais l'e-mail : seulement le pseudo et l'avatar. */
/* Avatars illustrés (SVG, style à plat). Le fond en dégradé est posé par la pastille ; l'id est stocké dans profiles.avatar. */
const art=b=>`<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">${b}</svg>`;
const AV_ART=[
 {id:'renard',label:'Renard',bg:['#FFE6C9','#FFB879'],svg:art('<path d="M9 7l15 15-14 9z" fill="#E8661B"/><path d="M55 7L40 22l14 9z" fill="#E8661B"/><path d="M12 13l8 9-7 5z" fill="#3A2417"/><path d="M52 13l-8 9 7 5z" fill="#3A2417"/><path d="M7 26c8 3 16 2 25-2 9 4 17 5 25 2-1 17-11 30-25 30S8 43 7 26z" fill="#F28B3C"/><path d="M32 57C21 57 14 49 12 40c6 4 12 3 20 8 8-5 14-4 20-8-2 9-9 17-20 17z" fill="#FFF6EA"/><circle cx="23" cy="36" r="2.6" fill="#2A1A12"/><circle cx="41" cy="36" r="2.6" fill="#2A1A12"/><path d="M28.5 46h7L32 50.5z" fill="#2A1A12"/>')},
 {id:'chouette',label:'Chouette',bg:['#DCE9FF','#9DBBF5'],svg:art('<path d="M12 22l4-12 12 8zM52 22l-4-12-12 8z" fill="#7A4B2B"/><ellipse cx="32" cy="36" rx="21" ry="22" fill="#9A6339"/><ellipse cx="32" cy="43" rx="12" ry="12" fill="#F0D3A8"/><circle cx="23" cy="29" r="9" fill="#FFF8E8"/><circle cx="41" cy="29" r="9" fill="#FFF8E8"/><circle cx="23" cy="29" r="4.5" fill="#25324F"/><circle cx="41" cy="29" r="4.5" fill="#25324F"/><circle cx="24.5" cy="27.5" r="1.4" fill="#fff"/><circle cx="42.5" cy="27.5" r="1.4" fill="#fff"/><path d="M28.5 34h7L32 41z" fill="#F2A33A"/><path d="M26 47q2 3 4 0M32 49q2 3 4 0" stroke="#C99A62" stroke-width="1.6" fill="none" stroke-linecap="round"/>')},
 {id:'chat',label:'Chat',bg:['#FFE0EC','#F6A6C4'],svg:art('<path d="M10 28L12 8l15 10zM54 28L52 8 37 18z" fill="#8E9AB0"/><path d="M14 24l1-9 8 6zM50 24l-1-9-8 6z" fill="#F5A9B8"/><ellipse cx="32" cy="37" rx="22" ry="19" fill="#A9B4C8"/><path d="M32 18v8M26 19l2 6M38 19l-2 6" stroke="#7D8AA3" stroke-width="2.5" stroke-linecap="round"/><ellipse cx="23" cy="35" rx="4" ry="4.6" fill="#FFD84D"/><ellipse cx="41" cy="35" rx="4" ry="4.6" fill="#FFD84D"/><ellipse cx="23" cy="35" rx="1.4" ry="3.6" fill="#1F2A44"/><ellipse cx="41" cy="35" rx="1.4" ry="3.6" fill="#1F2A44"/><path d="M29.5 42h5l-2.5 3z" fill="#F07C98"/><path d="M32 45v2.5M32 47.5q-3 3-6.5 1.2M32 47.5q3 3 6.5 1.2" stroke="#1F2A44" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M6 40l11 2M6 46l11-1M58 40l-11 2M58 46l-11-1" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>')},
 {id:'panda',label:'Panda',bg:['#DFF5DD','#A5DDA0'],svg:art('<circle cx="14" cy="14" r="8" fill="#26304A"/><circle cx="50" cy="14" r="8" fill="#26304A"/><circle cx="32" cy="35" r="23" fill="#fff"/><ellipse cx="22" cy="32" rx="6" ry="8" transform="rotate(20 22 32)" fill="#26304A"/><ellipse cx="42" cy="32" rx="6" ry="8" transform="rotate(-20 42 32)" fill="#26304A"/><circle cx="23" cy="32" r="2.2" fill="#fff"/><circle cx="41" cy="32" r="2.2" fill="#fff"/><ellipse cx="32" cy="42" rx="4" ry="3" fill="#26304A"/><path d="M32 45v3M32 48q-3 3-6 1M32 48q3 3 6 1" stroke="#26304A" stroke-width="1.8" fill="none" stroke-linecap="round"/>')},
 {id:'lion',label:'Lion',bg:['#FFF0C2','#FFD36B'],svg:art('<circle cx="32" cy="33" r="27" fill="#B85C14"/><circle cx="32" cy="33" r="22" fill="#E08A1E"/><circle cx="19" cy="17" r="6" fill="#F8CF7A"/><circle cx="45" cy="17" r="6" fill="#F8CF7A"/><circle cx="32" cy="36" r="16" fill="#F8CF7A"/><ellipse cx="32" cy="43" rx="9" ry="6.5" fill="#FFF3D6"/><circle cx="25.5" cy="33" r="2.4" fill="#2A1A12"/><circle cx="38.5" cy="33" r="2.4" fill="#2A1A12"/><path d="M28.5 39h7l-3.5 4z" fill="#2A1A12"/><path d="M32 43v3M32 46q-3 3-6 1M32 46q3 3 6 1" stroke="#2A1A12" stroke-width="1.6" fill="none" stroke-linecap="round"/>')},
 {id:'pingouin',label:'Pingouin',bg:['#D8F3FF','#8CD3F2'],svg:art('<path d="M14 42q-6 4-5 11 6-2 8-8zM50 42q6 4 5 11-6-2-8-8z" fill="#1F2D55"/><ellipse cx="32" cy="35" rx="20" ry="24" fill="#1F2D55"/><ellipse cx="32" cy="41" rx="13" ry="16" fill="#fff"/><circle cx="25" cy="25" r="4.5" fill="#fff"/><circle cx="39" cy="25" r="4.5" fill="#fff"/><circle cx="25.5" cy="25.5" r="2" fill="#1F2D55"/><circle cx="38.5" cy="25.5" r="2" fill="#1F2D55"/><path d="M26.5 30h11L32 37z" fill="#F7A531"/><ellipse cx="25" cy="59" rx="6" ry="3" fill="#F7A531"/><ellipse cx="39" cy="59" rx="6" ry="3" fill="#F7A531"/>')},
 {id:'grenouille',label:'Grenouille',bg:['#F1FBC9','#C6E86A'],svg:art('<circle cx="19" cy="17" r="9" fill="#5BBF4A"/><circle cx="45" cy="17" r="9" fill="#5BBF4A"/><ellipse cx="32" cy="38" rx="25" ry="20" fill="#6CCB57"/><circle cx="19" cy="17" r="6" fill="#fff"/><circle cx="45" cy="17" r="6" fill="#fff"/><circle cx="20" cy="18" r="3" fill="#1D2B3A"/><circle cx="44" cy="18" r="3" fill="#1D2B3A"/><path d="M14 40q18 16 36 0" stroke="#1D5B2A" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="29" cy="30" r="1.2" fill="#2E7D32"/><circle cx="35" cy="30" r="1.2" fill="#2E7D32"/><circle cx="14" cy="38" r="3.5" fill="#F7A3A3" opacity=".7"/><circle cx="50" cy="38" r="3.5" fill="#F7A3A3" opacity=".7"/>')},
 {id:'dragon',label:'Dragon',bg:['#E7DDFF','#B7A0F5'],svg:art('<path d="M12 22L6 6l16 8zM52 22l6-16-16 8z" fill="#F7C948"/><path d="M8 34c0-14 10-22 24-22s24 8 24 22c0 12-10 20-24 20S8 46 8 34z" fill="#3DB98A"/><path d="M28 14l4-7 4 7z" fill="#F7C948"/><ellipse cx="32" cy="44" rx="14" ry="10" fill="#8FE0B8"/><circle cx="22" cy="30" r="5" fill="#FFE27A"/><circle cx="42" cy="30" r="5" fill="#FFE27A"/><ellipse cx="22" cy="30" rx="1.5" ry="3.8" fill="#1F4D3A"/><ellipse cx="42" cy="30" rx="1.5" ry="3.8" fill="#1F4D3A"/><circle cx="27" cy="44" r="1.8" fill="#1F4D3A"/><circle cx="37" cy="44" r="1.8" fill="#1F4D3A"/><path d="M26 50q6 3 12 0" stroke="#1F4D3A" stroke-width="1.8" fill="none" stroke-linecap="round"/>')},
 {id:'robot',label:'Robot',bg:['#E4ECFA','#AFC2E8'],svg:art('<path d="M32 6v8" stroke="#5B6B8C" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="6" r="3.5" fill="#F28B3C"/><rect x="9" y="26" width="6" height="14" rx="3" fill="#5B6B8C"/><rect x="49" y="26" width="6" height="14" rx="3" fill="#5B6B8C"/><rect x="13" y="14" width="38" height="38" rx="10" fill="#C9D4EA"/><rect x="18" y="22" width="28" height="15" rx="7" fill="#1F2D55"/><circle cx="26" cy="29.5" r="3.6" fill="#18E0F0"/><circle cx="38" cy="29.5" r="3.6" fill="#18E0F0"/><rect x="22" y="42" width="20" height="6" rx="3" fill="#5B6B8C"/><path d="M27 42v6M32 42v6M37 42v6" stroke="#C9D4EA" stroke-width="1.5"/>')},
 {id:'fusee',label:'Fusée',bg:['#2B2F77','#6A3FB5'],svg:art('<circle cx="10" cy="12" r="1.4" fill="#fff"/><circle cx="54" cy="10" r="1.8" fill="#fff"/><circle cx="52" cy="50" r="1.2" fill="#fff"/><circle cx="12" cy="52" r="1.6" fill="#fff"/><g transform="rotate(35 32 32)"><path d="M32 4c8 7 11 17 10 30H22C21 21 24 11 32 4z" fill="#F4F7FF"/><path d="M32 4c4 3.5 6.5 8 8 13H24c1.5-5 4-9.5 8-13z" fill="#EF4F4F"/><circle cx="32" cy="26" r="5" fill="#2F8FD8" stroke="#9FB6D6" stroke-width="1.8"/><path d="M22 28l-8 12 8-2zM42 28l8 12-8-2z" fill="#EF4F4F"/><path d="M26 34h12l-3 8h-6z" fill="#9FB6D6"/><path d="M32 44c4 4 4 9 0 14-4-5-4-10 0-14z" fill="#FFB02E"/><path d="M32 46c2 3 2 6 0 9-2-3-2-6 0-9z" fill="#FFE27A"/></g>')},
 {id:'planete',label:'Planète',bg:['#2A2A6E','#5B3FA8'],svg:art('<circle cx="12" cy="14" r="1.4" fill="#fff"/><circle cx="52" cy="12" r="1.8" fill="#fff"/><circle cx="50" cy="54" r="1.2" fill="#fff"/><g transform="rotate(-20 32 32)"><path d="M4 32a28 9 0 0 1 56 0" stroke="#FFD9A0" stroke-width="4" fill="none" stroke-linecap="round"/></g><circle cx="32" cy="32" r="16" fill="#FF8A5B"/><path d="M18.500 27q13.500-5 27 0M17 36q15 6 30 0" stroke="#E5603A" stroke-width="3" fill="none" opacity=".6"/><g transform="rotate(-20 32 32)"><path d="M4 32a28 9 0 0 0 56 0" stroke="#FFD9A0" stroke-width="4" fill="none" stroke-linecap="round"/></g>')},
 {id:'astronaute',label:'Astronaute',bg:['#1F2D55','#4A5FB0'],svg:art('<circle cx="8" cy="33" r="3.5" fill="#EF4F4F"/><circle cx="56" cy="33" r="3.5" fill="#EF4F4F"/><circle cx="32" cy="33" r="25" fill="#F4F7FF" stroke="#C9D4EA" stroke-width="3"/><rect x="13" y="20" width="38" height="26" rx="13" fill="#1F2D55"/><path d="M20 28q4-5 10-5" stroke="#6FA8FF" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="26" cy="35" r="1.8" fill="#fff"/><circle cx="38" cy="35" r="1.8" fill="#fff"/><path d="M28 40q4 3 8 0" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/><rect x="26" y="52" width="12" height="6" rx="2" fill="#EF4F4F"/>')},
 {id:'trophee',label:'Trophée',bg:['#FFF2C7','#FFD36B'],svg:art('<path d="M20 12h-9c0 9 4 14 10 15M44 12h9c0 9-4 14-10 15" stroke="#E39A12" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M20 8h24v14c0 9-5 15-12 15s-12-6-12-15z" fill="#F7B731"/><rect x="29" y="37" width="6" height="8" fill="#E39A12"/><rect x="21" y="45" width="22" height="6" rx="2" fill="#F7B731"/><rect x="17" y="51" width="30" height="6" rx="2" fill="#B56A12"/><path d="M25 12v9" stroke="#FFE9A0" stroke-width="3" stroke-linecap="round"/><path d="M33 14l1.800 3.600 4 .6-2.900 2.800.7 4L33 23l-3.600 1.900.7-4-2.900-2.800 4-.6z" fill="#fff" opacity=".9"/>')},
 {id:'ampoule',label:'Idée',bg:['#FFF7CF','#FFE070'],svg:art('<path d="M5 22h5M54 22h5M10 8l4 4M54 8l-4 4" stroke="#F2A900" stroke-width="2.5" stroke-linecap="round"/><path d="M32 6c-10 0-18 7.500-18 17 0 6.500 3.500 10.500 6.500 14 1.500 1.700 2.500 4 2.500 6h18c0-2 1-4.300 2.500-6 3-3.500 6.500-7.500 6.500-14C50 13.500 42 6 32 6z" fill="#FFD84D" stroke="#F2A900" stroke-width="2"/><path d="M22 20q2-7 9-8" stroke="#FFF8CC" stroke-width="3.5" fill="none" stroke-linecap="round"/><rect x="23" y="43" width="18" height="5" rx="2.500" fill="#9AA5B8"/><rect x="25" y="49" width="14" height="5" rx="2.500" fill="#7D8AA3"/><path d="M28 57h8" stroke="#5B6B8C" stroke-width="3" stroke-linecap="round"/><path d="M27 34l5-7 5 7M32 34v9" stroke="#F28B3C" stroke-width="2.400" fill="none" stroke-linejoin="round" stroke-linecap="round"/>')},
 {id:'couronne',label:'Couronne',bg:['#FFE9E2','#FFB4A1'],svg:art('<path d="M8 46L5 18l16 14 11-20 11 20 16-14-3 28z" fill="#F7B731"/><rect x="8" y="46" width="48" height="9" rx="3" fill="#E39A12"/><circle cx="5" cy="18" r="3.500" fill="#FFE9A0"/><circle cx="32" cy="12" r="3.500" fill="#FFE9A0"/><circle cx="59" cy="18" r="3.500" fill="#FFE9A0"/><circle cx="20" cy="50.500" r="2.500" fill="#EF4F4F"/><circle cx="32" cy="50.500" r="2.500" fill="#2F8FD8"/><circle cx="44" cy="50.500" r="2.500" fill="#3DB98A"/><path d="M14 40l4-9M50 40l-4-9" stroke="#FFE9A0" stroke-width="2.500" stroke-linecap="round" opacity=".7"/>')},
 {id:'diamant',label:'Diamant',bg:['#DDF7FF','#8EDCF0'],svg:art('<path d="M18 12h28l12 14-26 30L6 26z" fill="#4FD1E8"/><path d="M6 26h18l8 30zM58 26H40L32 56z" fill="#2AA7C4"/><path d="M24 26h16L32 56z" fill="#36BFD9"/><path d="M18 12l6 14H6zM46 12l-6 14h18z" fill="#6FE3F2"/><path d="M18 12h28l-6 14H24z" fill="#B8F5FC"/><path d="M52 6v6M49 9h6" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/>')},
 {id:'pieuvre',label:'Pieuvre',bg:['#FFE3F1','#F5A8D0'],svg:art('<path d="M10 40c-3 8 0 14 5 14 3 0 3-4 6-4M54 40c3 8 0 14-5 14-3 0-3-4-6-4M24 46c-1 7 1 11 5 11M40 46c1 7-1 11-5 11" stroke="#9B6BDD" stroke-width="6" stroke-linecap="round" fill="none"/><ellipse cx="32" cy="28" rx="22" ry="22" fill="#B084F0"/><circle cx="24" cy="28" r="6" fill="#fff"/><circle cx="40" cy="28" r="6" fill="#fff"/><circle cx="25" cy="29" r="3" fill="#2A1B4D"/><circle cx="39" cy="29" r="3" fill="#2A1B4D"/><path d="M27 40q5 4 10 0" stroke="#2A1B4D" stroke-width="2.200" fill="none" stroke-linecap="round"/><circle cx="16" cy="38" r="3" fill="#F7A3C8" opacity=".8"/><circle cx="48" cy="38" r="3" fill="#F7A3C8" opacity=".8"/><circle cx="22" cy="15" r="2" fill="#D9C2FA"/>')},
 {id:'baleine',label:'Baleine',bg:['#E1F6FF','#9BDDF7'],svg:art('<path d="M32 12c0-4 3-7 7-5M32 12c0-4-3-7-7-5" stroke="#4FB6E8" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M6 36c0-12 10-20 24-20 12 0 21 6 24 16 2-1 5-4 6-7 1 7-1 13-6 16-4 9-14 14-26 14C16 55 6 48 6 36z" fill="#3B82D6"/><path d="M12 42c6 6 16 8 28 5 6-1 10-4 12-7-4 8-14 12-26 12-8 0-14-3-14-10z" fill="#CFE8FF"/><circle cx="20" cy="32" r="2.600" fill="#13234A"/><path d="M26 41q4 2 8 0" stroke="#13234A" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="14" cy="38" r="2.500" fill="#F7A3C8" opacity=".7"/>')},
 {id:'champignon',label:'Champignon',bg:['#E8F7E0','#B4E09B'],svg:art('<path d="M22 39h20v10c0 5-4 8-10 8s-10-3-10-8z" fill="#FFF3E6"/><path d="M6 34C6 18 18 8 32 8s26 10 26 26z" fill="#EF4F4F"/><path d="M6 34h52c0 3-2 5-5 5H11c-3 0-5-2-5-5z" fill="#FFF3E6"/><circle cx="20" cy="22" r="5" fill="#fff"/><circle cx="35" cy="17" r="4" fill="#fff"/><circle cx="45" cy="27" r="5.500" fill="#fff"/><circle cx="29" cy="47" r="1.800" fill="#2A1A12"/><circle cx="35" cy="47" r="1.800" fill="#2A1A12"/><path d="M29.500 51q2.500 2 5 0" stroke="#2A1A12" stroke-width="1.600" fill="none" stroke-linecap="round"/>')},
 {id:'eclair',label:'Éclair',bg:['#3A2E8F','#7A4FD6'],svg:art('<path d="M37 4L13 36h14l-4 24 28-34H35z" fill="#FFD23F" stroke="#FFB400" stroke-width="2" stroke-linejoin="round"/><path d="M37 8L18 33h11z" fill="#FFF0A0" opacity=".8"/>')}
];
const AV_INI=[
 {id:'i-teal',label:'Initiale turquoise',color:'#1B9EAA'},{id:'i-navy',label:'Initiale bleu nuit',color:'#172A79'},
 {id:'i-coral',label:'Initiale corail',color:'#F27658'},{id:'i-gold',label:'Initiale or',color:'#C98A12'}
];
const AV_IDS=['graine','pousse','tige','fleur','erudit','sage','genie','maitre'];
/* Anciens avatars (titres) : toujours affichés pour les comptes existants, mais plus proposés. */
const AV_LEGACY=TIERS.map((t,i)=>({id:AV_IDS[i],label:t.name,color:t.color,icon:t.icon}));
const AVATARS=[...AV_ART,...AV_INI];
const AVATAR_DEFAULT='renard';
const avatarOf=id=>AVATARS.find(a=>a.id===id)||AV_LEGACY.find(a=>a.id===id)||AV_ART[0];
const initialOf=v=>String(v||'?').trim().charAt(0).toUpperCase()||'?';
const avatarHTML=(id,pseudo,cls='')=>{const a=avatarOf(id);
 if(a.svg)return `<span class="avatar art ${cls}" style="--bg:linear-gradient(145deg,${a.bg[0]},${a.bg[1]})" aria-hidden="true">${a.svg}</span>`;
 return `<span class="avatar ${a.icon?'':'ini'} ${cls}" style="--c:${a.color}" aria-hidden="true">${a.icon||`<b>${esc(initialOf(pseudo))}</b>`}</span>`};
const maskEmail=e=>{const [u='',d='']=String(e||'').split('@');return d?u.charAt(0)+'•'.repeat(Math.max(2,Math.min(u.length-1,8)))+'@'+d:''};
const cleanPseudo=v=>String(v??'').trim().replace(/\s+/g,' ');
const PSEUDO_RE=/^[A-Za-z0-9À-ÿ_. -]+$/;
const PSEUDO_RESERVED=new Set(['admin','administrateur','amoursan','moderateur','modo','support','anonyme']);
/* Filtre de base (côté appli) : mots à repérer n'importe où dans le pseudo, et mots courts repérés seulement s'ils sont isolés. */
const BAD_PART=['putain','salope','encule','connard','connasse','merde','hitler','pedophile','fuck','shit','bitch','batard','salaud','violeur'];
const BAD_WORD=new Set(['nazi','pute','pd','fdp','ntm','con','pedo','tg','cul','bite','zob','nique','niquer','negre']);
/* Variantes d'écriture : chiffres lus comme des lettres (4=a, 3=e, 0=o, 5=s, 7=t, 1=i ou l) et lettres répétées réduites. */
const squash=v=>v.replace(/(.)\1+/g,'$1');
const BAD_PART_S=BAD_PART.map(squash);
function pseudoForms(p){
 const base=p.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const leet=(t,one)=>t.replace(/0/g,'o').replace(/1/g,one).replace(/3/g,'e').replace(/4/g,'a').replace(/5/g,'s').replace(/7/g,'t').replace(/8/g,'b');
 return [base,leet(base,'i'),leet(base,'l')];
}
function pseudoError(raw){
 const p=cleanPseudo(raw);
 if(p.length<3)return 'Ton pseudo doit contenir au moins 3 caractères.';
 if(p.length>20)return 'Ton pseudo doit contenir 20 caractères au maximum.';
 if(!PSEUDO_RE.test(p))return 'Utilise seulement des lettres, chiffres, espaces, points, tirets et _.';
 for(const n of pseudoForms(p)){
  const flat=n.replace(/[^a-z0-9]/g,''),sq=squash(flat);
  if(PSEUDO_RESERVED.has(flat)||/^admin/.test(flat))return 'Ce pseudo est réservé.';
  if(BAD_PART.some(w=>flat.includes(w))||BAD_PART_S.some(w=>sq.includes(w))||n.split(/[^a-z0-9]+/).some(t=>BAD_WORD.has(t)||BAD_WORD.has(squash(t))))return 'Ce pseudo n’est pas autorisé. Choisis-en un autre.';
 }
 return '';
}
const randomPseudo=()=>'Graine'+(1000+Math.floor(Math.random()*9000));
const PROFILE_COLS='id,username,avatar,show_in_leaderboard';
const toProfile=r=>r?{user_id:r.id,pseudo:r.username,avatar:r.avatar||AVATAR_DEFAULT,show_in_leaderboard:r.show_in_leaderboard!==false}:null;
let PROFILE=null,profileLoading=null,profileProblem='',pseudoAppliedFor=null;
/* Vrai si le pseudo est libre. Si la fonction SQL n'existe pas encore, la contrainte d'unicité de la base tranchera. */
async function pseudoFree(p){
 if(!supabaseClient)return true;
 const {data,error}=await supabaseClient.rpc('pseudo_available',{p_pseudo:cleanPseudo(p)});
 return error?true:data!==false;
}
/* Charge le profil du compte (table profiles : id, username, avatar, show_in_leaderboard).
   Le déclencheur de la base crée la ligne à l'inscription avec un pseudo généré (« joueur_a1b2c3d4e5 »).
   Si le joueur a choisi un pseudo à l'inscription, il est appliqué ici, une seule fois, tant que le pseudo est encore celui généré. */
async function loadProfile(force=false){
 if(!supabaseClient||!authSession?.user?.id){PROFILE=null;return null}
 const uid=authSession.user.id;
 if(PROFILE&&!force&&PROFILE.user_id===uid)return PROFILE;
 if(profileLoading)return profileLoading;
 profileLoading=(async()=>{
  try{
   const found=await supabaseClient.from('profiles').select(PROFILE_COLS).eq('id',uid).maybeSingle();
   if(found.error)throw found.error;
   let row=found.data;
   if(!row){
    /* Filet de sécurité : normalement le déclencheur a déjà créé la ligne. */
    const ins=await supabaseClient.from('profiles').insert({id:uid,username:'joueur_'+uid.replace(/-/g,'').slice(0,10)}).select(PROFILE_COLS).single();
    if(ins.error){const again=await supabaseClient.from('profiles').select(PROFILE_COLS).eq('id',uid).maybeSingle();if(again.data)row=again.data;else throw ins.error}
    else row=ins.data;
   }
   const meta=authSession.user.user_metadata||{},wanted=cleanPseudo(meta.pseudo);
   if(wanted&&pseudoAppliedFor!==uid&&/^joueur_[0-9a-f]{10}$/.test(row.username)&&!pseudoError(wanted)){
    pseudoAppliedFor=uid;
    const up=await supabaseClient.from('profiles').update({username:wanted,avatar:AVATARS.some(a=>a.id===meta.avatar)?meta.avatar:AVATAR_DEFAULT,updated_at:new Date().toISOString()}).eq('id',uid).select(PROFILE_COLS).single();
    if(!up.error)row=up.data; /* pseudo pris entre-temps : il garde le pseudo généré et pourra le changer lui-même */
   }
   PROFILE=toProfile(row);profileProblem='';return PROFILE;
  }catch(e){profileProblem=e?.message||'indisponible';throw e}
 })().finally(()=>{profileLoading=null});
 return profileLoading;
}
async function saveProfile(patch){
 const row={updated_at:new Date().toISOString()};
 if(patch.pseudo!==undefined)row.username=patch.pseudo;
 if(patch.avatar!==undefined)row.avatar=patch.avatar;
 if(patch.show_in_leaderboard!==undefined)row.show_in_leaderboard=patch.show_in_leaderboard;
 const {data,error}=await supabaseClient.from('profiles').update(row).eq('id',authSession.user.id).select(PROFILE_COLS).single();
 if(error)throw error;PROFILE=toProfile(data);return PROFILE;
}
const profileErrorText=e=>e?.code==='23505'?'Ce pseudo est déjà pris.':e?.code==='23514'?'Ce pseudo ou cet avatar n’est pas valide.':e?.code==='42501'?'Enregistrement refusé par la base (droits Supabase manquants sur la table profiles). Il faut exécuter le script SQL de correction.':'Enregistrement impossible : '+(e?.message||'réessaie plus tard.');
/* Fenêtre « Mon profil public » : pseudo, avatar prédéfini, présence au classement. Résout true si enregistré. */
function profileEditDialog(){
 return new Promise(resolve=>{
  const p=PROFILE||{pseudo:'',avatar:AVATAR_DEFAULT,show_in_leaderboard:true};let avatar=p.avatar;
  const overlay=document.createElement('div');overlay.className='aq-dialog-backdrop';
  overlay.innerHTML=`<section class="aq-dialog aq-profile" role="dialog" aria-modal="true" aria-labelledby="pe-title"><h2 id="pe-title">Mon profil public</h2>
  <p class="muted">Les autres joueurs voient seulement ton pseudo et ton avatar, jamais ton e-mail.</p>
  <label class="lbl" for="pe-pseudo">Pseudo</label><input id="pe-pseudo" type="text" maxlength="20" autocomplete="nickname" autocapitalize="off" spellcheck="false" value="${esc(p.pseudo)}">
  <span class="lbl" id="pe-av-l">Avatar</span><div class="av-grid" role="radiogroup" aria-labelledby="pe-av-l">${AVATARS.map(a=>`<button type="button" role="radio" class="av-opt" data-av="${a.id}" aria-checked="${a.id===avatar}" aria-label="${esc(a.label)}">${avatarHTML(a.id,p.pseudo)}</button>`).join('')}</div>
  <label class="chk"><input type="checkbox" id="pe-lb" ${p.show_in_leaderboard!==false?'checked':''}><span>Apparaître dans le classement</span></label>
  <p class="pw-hint ko" id="pe-err" role="alert"></p>
  <div class="aq-dialog-actions"><button type="button" class="btn ghost" data-r="cancel">Annuler</button><button type="button" class="btn primary" data-r="ok" id="pe-ok">Enregistrer</button></div></section>`;
  document.body.appendChild(overlay);
  const input=overlay.querySelector('#pe-pseudo'),err=overlay.querySelector('#pe-err'),ok=overlay.querySelector('#pe-ok');
  const close=v=>{document.removeEventListener('keydown',key);overlay.classList.add('closing');setTimeout(()=>overlay.remove(),140);resolve(v)};
  const key=e=>{if(e.key==='Escape')close(false)};document.addEventListener('keydown',key);
  const paintInitials=()=>overlay.querySelectorAll('.avatar.ini b').forEach(b=>b.textContent=initialOf(input.value));
  input.oninput=()=>{paintInitials();err.textContent=input.value.trim()?pseudoError(input.value):''};
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ok.click()}};
  overlay.addEventListener('click',async e=>{
   const av=e.target.closest('[data-av]');
   if(av){avatar=av.dataset.av;overlay.querySelectorAll('.av-opt').forEach(b=>b.setAttribute('aria-checked',String(b===av)));return}
   const b=e.target.closest('[data-r]');
   if(!b){if(e.target===overlay)close(false);return}
   if(b.dataset.r==='cancel')return close(false);
   const pseudo=cleanPseudo(input.value),bad=pseudoError(pseudo);
   if(bad){err.textContent=bad;input.focus();return}
   ok.disabled=true;err.textContent='';
   try{
    if(!PROFILE)await loadProfile(true);
    if(pseudo.toLowerCase()!==String(PROFILE.pseudo).toLowerCase()&&!await pseudoFree(pseudo)){err.textContent='Ce pseudo est déjà pris.';ok.disabled=false;return}
    await saveProfile({pseudo,avatar,show_in_leaderboard:overlay.querySelector('#pe-lb').checked});
    close(true);
   }catch(error){err.textContent=profileErrorText(error);ok.disabled=false}
  });
  input.focus();input.setSelectionRange(input.value.length,input.value.length);
 });
}


const gaugeCircles=()=>`<svg viewBox="0 0 48 48" aria-hidden="true"><circle class="track" cx="24" cy="24" r="20" pathLength="100"/><circle class="val" cx="24" cy="24" r="20" pathLength="100"/></svg>`;

/* Confettis : rubans courts aux couleurs de la marque, projetés en 3D depuis la carte. */
function burst(el){if(!el)return;const c=['#18B7C7','#F28B3C','#F6F1E9','#4F9CCB'];for(let i=0;i<14;i++){const node=document.createElement('i'),a=Math.random()*6.28,d=70+Math.random()*100;node.className='cf';node.style.cssText=`background:${c[i%4]};--x:${Math.cos(a)*d}px;--y:${Math.sin(a)*d-30}px;--z:${Math.random()*160}px;--r:${Math.random()*540}deg`;el.appendChild(node);setTimeout(()=>node.remove(),1000)}}

function poolOf(){const out=BASE.filter(x=>S.tomes.has(x[0])).map(x=>[x[1],x[2],'Tome '+x[0]]);for(const x of IM)if(S.ext.has(x.id))out.push(...x.items.map(i=>[i[0],i[1],x.name]));const seen=new Map(),res=[];for(const x of out){const k=x[0];if(!seen.has(k)){seen.set(k,res.length);res.push(x)}else{const j=seen.get(k);if(!res[j][1].split(' / ').includes(x[1]))res[j][1]+=' / '+x[1]}}return res}
async function settingsSave(){await put('settings',{key:'prefs',value:{tomes:[...S.tomes],ext:[...S.ext],n:S.n,chrono:S.chrono,updated:Date.now()}});if(authSession)await syncAccountData()}


/* Scène d'accueil : le A flotte au-dessus d'une île dont la pousse monte dans son arche.
   Chaque couche (.hs-pl) se décale selon --px/--py avec une profondeur --d. Décor masqué aux lecteurs d'écran. */
function homeScene(){
 const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const ell='M2 60 a148 30 0 1 0 296 0 a148 30 0 1 0 -296 0';
 const sat=op=>`<g transform="rotate(-12 150 60)"><circle r="5" fill="#F28B3C" fill-opacity="${op}" ${calm?'cx="272" cy="72"':''}>${calm?'':`<animateMotion dur="13s" repeatCount="indefinite" path="${ell}"/>`}</circle></g>`;
 const orbit=(cls,stroke,op,dot)=>`<svg class="hs-orbit ${cls}" viewBox="0 0 300 120" aria-hidden="true"><ellipse cx="150" cy="60" rx="148" ry="30" transform="rotate(-12 150 60)" fill="none" stroke="${stroke}" stroke-opacity="${op}" stroke-width="2"/>${dot}</svg>`;
 return `<div class="stage home-stage" aria-hidden="true">
   <div class="hs-pl" style="--d:4"><span class="hs-ring"></span><span class="hs-ring r2"></span><span class="hs-dots"></span></div>
<div class="hs-pl" style="--d:6"><svg class="hs-clouds back" viewBox="0 0 400 80" preserveAspectRatio="none" aria-hidden="true"><path d="M0 80V40C18 24 44 24 60 38C76 16 108 16 124 36C142 22 168 24 180 40C200 18 236 18 250 38C268 26 294 26 306 40C324 22 356 22 370 38C382 30 392 32 400 38V80Z"/></svg></div>
      <div class="hs-pl" style="--d:9"><svg class="hs-island" viewBox="0 -66 160 190" aria-hidden="true">
     <defs>
      <linearGradient id="hs-grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7DE4E7"/><stop offset="1" stop-color="#0796A8"/></linearGradient>
      <linearGradient id="hs-rock" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2F5F93"/><stop offset=".55" stop-color="#16345A"/><stop offset="1" stop-color="#0A1B33"/></linearGradient>
     </defs>
     <g fill="none" stroke="#6F93BC" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"><path d="M80 100C77 108 82 112 79 118"/><path d="M66 86C62 94 66 99 63 104"/><path d="M96 86C99 93 95 99 98 103"/></g>
     <path d="M18 24C22 42 36 52 52 70C60 80 70 88 80 100C90 88 100 80 108 70C124 52 138 42 142 24Z" fill="url(#hs-rock)"/>
     <path d="M30 38C40 52 50 60 60 74" fill="none" stroke="#F6F1E9" stroke-opacity=".2" stroke-width="2" stroke-linecap="round"/>
     <path d="M17 22C17 12 45 6 80 6C115 6 143 12 143 22C143 30 134 34 126 31C118 36 108 31 100 36C92 40 84 33 76 37C66 41 58 33 50 36C42 38 34 33 28 32C20 33 17 28 17 22Z" fill="url(#hs-grass)"/>
     <ellipse cx="80" cy="16" rx="50" ry="7" fill="#BDF3F4" fill-opacity=".32"/>
     <path d="M80 16C80 -6 76 -28 82 -50" fill="none" stroke="url(#am-teal)" stroke-width="4" stroke-linecap="round"/>
     <path d="M79 -14C62 -16 52 -30 54 -40C70 -38 80 -30 79 -14Z" fill="#18B7C7"/>
     <path d="M81 -30C98 -34 108 -48 106 -56C90 -54 81 -46 81 -30Z" fill="#7DE4E7"/>
     <path d="M83 -66L85.5 -59.5L92 -57L85.5 -54.5L83 -48L80.5 -54.5L74 -57L80.5 -59.5Z" fill="#F28B3C"/>
     <g fill="#2F5F93"><path d="M42 106l5-3 4 4-3 5-6-1z"/><path d="M110 113l4-2 3 3-2 4-5-1z" fill="#1D3E68"/><circle cx="97" cy="124" r="2.2" fill="#F6F1E9" fill-opacity=".5"/></g>
   </svg></div>
   <div class="hs-pl" style="--d:14"><div class="hs-rig"><div class="hs-fl">
     ${orbit('back','#18B7C7',.45,sat(.6))}
     ${mark()}
     ${orbit('front','#18B7C7',.95,sat(1))}
   </div></div></div>
   <div class="hs-pl" style="--d:24"><svg class="hs-glyph" viewBox="0 0 40 80" aria-hidden="true"><path d="M8 20C8 4 32 4 32 20C32 34 20 36 20 50" fill="none" stroke="url(#am-orange)" stroke-width="9" stroke-linecap="round"/><circle class="dot" cx="20" cy="68" r="5.5" fill="#F28B3C"/></svg></div>
   <div class="hs-pl" style="--d:18"><svg class="hs-clouds front" viewBox="0 0 400 80" preserveAspectRatio="none" aria-hidden="true"><path transform="translate(0 -5)" d="M0 80V50C20 36 40 36 58 48C74 30 100 30 116 46C134 34 160 36 172 50C192 32 222 32 238 48C256 38 280 38 294 50C312 34 344 34 358 48C374 40 390 42 400 48V80Z" fill="#F6B98F" fill-opacity=".55"/><path d="M0 80V50C20 36 40 36 58 48C74 30 100 30 116 46C134 34 160 36 172 50C192 32 222 32 238 48C256 38 280 38 294 50C312 34 344 34 358 48C374 40 390 42 400 48V80Z"/></svg></div>
  </div>`;
}

/* ----- Accueil ----- */
/* Bouton profil de l'accueil : avatar choisi par le joueur ; l'initiale ne sert que le temps que le profil se charge. */
const profileBtnInner=()=>PROFILE?avatarHTML(PROFILE.avatar,PROFILE.pseudo):`<b>${esc(initialOf(authSession?.user?.email))}</b>`;
/* ----- Accueil : aperçu du classement de la semaine (une ligne toujours présente, pour que la page ne saute pas) ----- */
let HOMELB=null,homeLbBusy=false;
const ordinal=n=>Number(n)===1?'1er':Number(n)+'e';
function homeLbInner(rows){
 const sorted=rows?lbNormalizeRows(rows):null,faces=sorted?sorted.slice(0,3):[];
 let txt;
 if(!sorted)txt=(!supabaseClient||!navigator.onLine)?'Disponible avec Internet':'Chargement…';
 else if(!sorted.length)txt='Personne pour l’instant : sois le premier !';
 else{const me=authSession?.user?.id,top=sorted[0],mine=me?sorted.find(r=>r.user_id===me):null;
  const second=sorted[1];
  if(mine&&top.user_id===me)txt='Semaine · Toi : '+fmt(top.points)+(second?' · 2e : '+fmt(second.points):' · 1er');
  else if(mine)txt='Semaine · Toi : '+fmt(mine.points)+' · 1er : '+fmt(top.points);
  else txt='Semaine · '+esc(top.pseudo)+' en tête : '+fmt(top.points)}
 return `<span class="hl-faces" aria-hidden="true">${[0,1,2].map(i=>faces[i]?avatarHTML(faces[i].avatar,faces[i].pseudo):'<i class="hl-ph"></i>').join('')}</span><span class="hl-txt"><b>Classement</b><small>${txt}</small></span><span class="hl-go" aria-hidden="true">›</span>`;
}
function homeLbRow(){return `<button type="button" class="tile hl-row" id="hl-open">${homeLbInner(HOMELB?HOMELB.rows:null)}</button>`}
async function homeLbRefresh(){
 if(homeLbBusy||!supabaseClient||!navigator.onLine)return;
 if(HOMELB&&Date.now()-HOMELB.at<120000)return;
 homeLbBusy=true;
 try{const rows=await leaderboardLoad('week');HOMELB={at:Date.now(),rows};const b=app.dataset.view==='home'&&$('#hl-open');if(b)b.innerHTML=homeLbInner(rows)}
 catch(e){console.warn('Aperçu du classement indisponible :',e);const t=app.dataset.view==='home'&&!HOMELB&&$('#hl-open small');if(t)t.textContent='Touche pour ouvrir le classement'}
 finally{homeLbBusy=false}
}

let srcOpen=false;
const srcSummary=()=>{const t=[...S.tomes].length,e=S.ext.size;return (t===9?'Les 9 tomes':t+' tome'+(t>1?'s':''))+(e?' + '+e+' liste'+(e>1?'s':''):'')+' · Modifier'};
function home(){
 const pool=poolOf().length,due=REVIEW.filter(x=>x.due<=Date.now()).length,xp=ST.xp||0,{L,into,need}=levelInfo(xp);
 app.dataset.view='home';
 app.innerHTML=`
 <section class="hero">
  <button class="menu-access" id="menu" type="button" aria-label="Ouvrir le menu" aria-haspopup="dialog">${ICON.menu}</button>
  <button class="profile-access${authSession?' on':''}" id="account" type="button" aria-label="${authSession?'Mon profil':'Connexion'}" title="${authSession?'Mon profil':'Connexion'}">${authSession?profileBtnInner():ICON.user}</button>
  ${homeScene()}
  <p class="kicker">Entraînement au génie en herbe</p>
  <h1 class="title"><span>Amoursan’s</span><span>Quiz</span></h1>
  <i class="rule"></i>
  <dl class="stats">
   <div><dt>Points</dt><dd>${fmt(xp)}</dd></div>
   <div><dt>Série max</dt><dd>${ST.best||0}</dd></div>
   <div><dt>Niveau</dt><dd class="lvl-cell"><span class="gauge" style="--v:${into/need*100}" role="img" aria-label="Niveau ${L}, ${into} points sur ${need} vers le niveau suivant">${gaugeCircles()}<b>${L}</b></span>${tierChip(L)}<small class="lvl-xp">${fmt(into)} / ${fmt(need)} pts</small></dd></div>
  </dl>
 </section>
 <section class="setup">
  <div class="home-duo">${homeLbRow()}${typeof duelRow==='function'?duelRow():''}</div>
  <div>
   <h2>Session</h2>
   <div class="field"><span class="lbl" id="lq">Questions</span><div class="seg" role="group" aria-labelledby="lq">${[10,20,50].map(n=>`<button aria-pressed="${S.n===n}" data-n="${n}">${n}</button>`).join('')}</div></div>
   <div class="field"><span class="lbl" id="lc">Chrono</span><div class="seg" role="group" aria-labelledby="lc">${[0,15,30,45,60].map(n=>`<button aria-pressed="${S.chrono===n}" data-c="${n}">${n===0?'Sans':n+' s'}</button>`).join('')}</div></div>
  </div>
  <details class="src-fold"${srcOpen?' open':''}>
   <summary><span class="src-t">Sources</span><span class="src-n" id="src-n">${srcSummary()}</span></summary>
   <div class="tiles">${[1,2,3,4,5,6,7,8,9].map(i=>`<button class="tile" aria-pressed="${S.tomes.has(i)}" data-t="${i}"><b>Tome ${i}</b><small>${fmt(COUNTS[i]||0)} fiches</small></button>`).join('')}</div>
   ${IM.length?`<h3 class="src-sub">Tes listes</h3><div class="tiles lists">${IM.map(x=>`<button class="tile" aria-pressed="${S.ext.has(x.id)}" data-e="${esc(x.id)}"><b>${esc(x.name.replace(/_/g,' '))}</b><small>${fiches(x.items.length)}</small></button>`).join('')}</div>`:''}
  </details>
  <div class="dock stack"><span class="count" id="cnt">${fmt(pool)} questions disponibles</span><div class="dock-row"><button class="btn ghost review-btn" id="review" ${due?'':'disabled aria-label="Réviser : rien à réviser pour le moment"'}><span class="rv-top">Réviser${due?` <span class="pill-n">${due}</span>`:''}</span><small class="rv-sub">${due?'erreurs à revoir':'rien à revoir'}</small></button><button class="btn lg" id="go" ${pool?'':'disabled'}>Commencer</button></div></div>
 </section>`;
 const srcEl=app.querySelector('.src-fold');
 if(srcEl)srcEl.addEventListener('toggle',()=>{srcOpen=srcEl.open;if(srcEl.open)requestAnimationFrame(()=>srcEl.scrollIntoView({behavior:'smooth',block:'start'}))});
 const refresh=()=>{const sn=$('#src-n');if(sn)sn.textContent=srcSummary();const n=poolOf().length;$('#cnt').textContent=fmt(n)+' questions disponibles';$('#go').disabled=!n};
 app.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.t){const k=+d.t;S.tomes.has(k)?S.tomes.delete(k):S.tomes.add(k);b.setAttribute('aria-pressed',String(S.tomes.has(k)));refresh();settingsSave()}
  else if(d.e){S.ext.has(d.e)?S.ext.delete(d.e):S.ext.add(d.e);b.setAttribute('aria-pressed',String(S.ext.has(d.e)));refresh();settingsSave()}
  else if(d.n||d.c!==undefined){/* on met seulement les boutons à jour : pas de reconstruction de la page (défilement et animations conservés) */
   if(d.n)S.n=+d.n;else S.chrono=+d.c;
   b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));settingsSave()}
  else if(b.id==='account'){authMode=authMode==='recovery'?'recovery':'signin';go(authView)}else if(b.id==='menu')homeMenu();else if(b.id==='go')go(start);else if(b.id==='review')go(()=>reviewStart());else if(b.id==='hl-open')go(leaderboardView);else if(b.id==='duel-open')go(()=>duelHome())}
 if(authSession&&!PROFILE)loadProfile().then(()=>{const b=app.dataset.view==='home'&&$('#account');if(b&&PROFILE)b.innerHTML=profileBtnInner()}).catch(()=>{});
 homeLbRefresh();
}

/* ----- Menu de l'accueil : les outils secondaires, rangés derrière le bouton en haut à gauche ----- */
function homeMenu(){
 const items=[
  ['Importer','Ajouter tes propres questions',importView,'#1B9EAA'],
  ['Communauté','Listes partagées',communityView,'#F27658'],
  ['Classement','Les meilleurs joueurs',leaderboardView,'#C98A12'],
  ['Gérer les listes','Tes listes importées',manageLists,'#172A79'],
  ['Historique','Tes parties passées',historyView,'#1B9EAA'],
  ['Sauvegarde','Exporter ou restaurer',backupView,'#F27658'],
  ['Confidentialité','Données et droits',privacyView,'#172A79']
 ];
 const overlay=document.createElement('div');overlay.className='aq-dialog-backdrop';
 overlay.innerHTML=`<section class="aq-dialog aq-menu" role="dialog" aria-modal="true" aria-labelledby="aq-menu-title"><h2 id="aq-menu-title">Menu</h2><div class="aq-menu-list">${items.map((x,i)=>`<button type="button" class="aq-menu-item" data-i="${i}" style="--dot:${x[3]}"><i></i><span><b>${esc(x[0])}</b><small>${esc(x[1])}</small></span></button>`).join('')}</div><div class="aq-dialog-actions"><button type="button" class="btn ghost" data-close="1">Fermer</button></div></section>`;
 document.body.appendChild(overlay);
 const close=()=>{document.removeEventListener('keydown',key);overlay.classList.add('closing');setTimeout(()=>overlay.remove(),140)};
 const key=e=>{if(e.key==='Escape')close()};
 document.addEventListener('keydown',key);
 overlay.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b.dataset.i!==undefined){close();go(items[+b.dataset.i][2])}else if((b&&b.dataset.close)||e.target===overlay)close()});
 overlay.querySelector('.aq-menu-item')?.focus();
}

/* ----- Confidentialité ----- */
function privacyView(){
 const backTo=privacyReturn;privacyReturn='';
 app.dataset.view='privacy';
 app.innerHTML=`${backBtn()}<h1 class="page-title">Confidentialité</h1>
 <section class="item"><h2>Sans compte</h2><p class="muted">Tout reste dans ton navigateur (IndexedDB) : progression, révisions, historique et listes importées. Rien n’est envoyé à un serveur, et tes fichiers importés ne quittent pas ton appareil.</p></section>
 <section class="item"><h2>Avec un compte</h2><p class="muted">Sont stockés chez Supabase : ton adresse e-mail et ton mot de passe (chiffré, jamais lisible), ton pseudo et ton avatar, ta progression, ton historique de parties, tes réglages et tes listes importées (pour les retrouver sur tes autres appareils).</p><p class="muted">Sont visibles par tous les joueurs : ton pseudo, ton avatar, ton niveau et tes points (classement), ainsi que les listes que tu choisis de publier. Ton e-mail n’est jamais affiché.</p></section>
 <section class="item"><h2>Qui voit quoi</h2><p class="muted">Le site est hébergé par Vercel, les données de compte par Supabase, et certaines bibliothèques sont chargées depuis jsDelivr (ton adresse IP est alors visible de ces services, comme pour tout site web). Aucun traceur publicitaire ni outil de mesure d’audience n’est utilisé.</p></section>
 <section class="item"><h2>Tes droits</h2><p class="muted">Tu peux à tout moment modifier ton pseudo et ton avatar (Mon compte), exporter tes données (Sauvegarde) et supprimer définitivement ton compte et ses données synchronisées (Mon compte → Supprimer). Les données sont conservées tant que ton compte existe. Pour toute autre demande (accès, rectification, effacement), contacte l’éditeur au <b>+229 01 91 68 13 63</b>.</p></section>
 <section class="item"><h2>Éditeur</h2><p class="muted">Amoursan’s Quiz — <b>Amoursan</b>.</p></section>`;
 $('#back').onclick=()=>go(backTo==='auth'?authView:home);
}
/* ----- Compte Supabase : connexion, inscription, mot de passe oublié ----- */
function rateOf(a){const g=a.reduce((n,x)=>n+(x.score||0),0),t=a.reduce((n,x)=>n+(x.score||0)+((x.misses||[]).length),0);return t?g/t*100:null}
function profHead(email){
 const since=authSession?.user?.created_at?new Date(authSession.user.created_at).toLocaleDateString('fr-FR',{month:'long',year:'numeric'}):'';
 const name=PROFILE?PROFILE.pseudo:(profileProblem?'Profil indisponible':'Chargement…');
 return `${avatarHTML(PROFILE?.avatar||AVATAR_DEFAULT,PROFILE?.pseudo||'?','lg')}<div><b class="prof-name">${esc(name)}</b>${since?`<small>Membre depuis ${esc(since)}</small>`:''}<small class="prof-email">${esc(maskEmail(email))}</small>${PROFILE&&/^joueur_[0-9a-f]{10}$/.test(PROFILE.pseudo)?'<small class="prof-hint">Choisis ton pseudo avec « Modifier ».</small>':''}</div>${PROFILE?'<button type="button" class="btn ghost sm prof-edit" id="prof-edit">Modifier</button>':''}`;
}
/* Badge « Meilleure semaine » : meilleure semaine TERMINÉE (calculée côté serveur sur user_sessions, comme le classement).
   Il ne change donc qu'en fin de semaine. Gardé en cache pour l'affichage hors ligne. */
const BW_KEY='amoursan-best-week-v2:';
const bestWeekCached=()=>{try{const u=authSession?.user?.id;const r=u?JSON.parse(localStorage.getItem(BW_KEY+u)||'null'):null;return r&&r.points>0?r:null}catch(_){return null}};
const bestWeekDate=d=>{const t=new Date(String(d)+'T00:00:00Z');return isNaN(t)?'':t.toLocaleDateString('fr-FR',{day:'numeric',month:'short',timeZone:'UTC'})};
const bestWeekHTML=r=>r&&r.points>0?`<svg class="bw-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v5a5 5 0 0 1-10 0V3z" fill="currentColor"/><path d="M7 5H4v2a3 3 0 0 0 3 3M17 5h3v2a3 3 0 0 1-3 3" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 13v4m-4 4h8m-6-4h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span class="bw-txt"><small>Meilleure semaine</small><b>${fmt(r.points)} pts</b><small>Semaine du ${esc(bestWeekDate(r.week))}</small></span>`:'';
async function bestWeekRefresh(){
 const u=authSession?.user?.id;if(!u||!supabaseClient)return;
 try{const {data,error}=await supabaseClient.rpc('get_my_best_week');if(error)throw error;
  const row=Array.isArray(data)?data[0]:data;const r=row?{points:Math.max(0,Number(row.points)||0),week:row.week_start}:null;
  try{if(r&&r.points>0)localStorage.setItem(BW_KEY+u,JSON.stringify(r));else localStorage.removeItem(BW_KEY+u)}catch(_){}
  const el=document.getElementById('best-week');if(el&&app.dataset.view==='account'){el.innerHTML=bestWeekHTML(r);el.hidden=!(r&&r.points>0)}}
 catch(e){console.warn('Meilleure semaine indisponible :',e)}
}
function profileBody(email){
 const xp=ST.xp||0,{L,into,need}=levelInfo(xp),t=tierOf(L),nt=nextTier(L);
 const sess=SESS||[],played=sess.length,good=sess.reduce((a,x)=>a+(x.score||0),0),total=sess.reduce((a,x)=>a+(x.score||0)+((x.misses||[]).length),0);
 const rate=total?Math.round(good/total*100)+' %':'–';
 /* Tendance : les 10 dernières parties comparées aux précédentes (parmi les 30 gardées). */
 let trend='';
 const recent=sess.slice(0,10),older=sess.slice(10),ra=rateOf(recent),rb=rateOf(older);
 if(recent.length>=5&&older.length>=5&&ra!=null&&rb!=null){const d=Math.round(ra-rb),n=Math.abs(d);trend=d===0?'<small class="trend">= stable</small>':`<small class="trend ${d>0?'up':'down'}">${d>0?'↗ +':'↘ −'}${n} pt${n>1?'s':''}</small>`}
 const due=REVIEW.filter(x=>x.due<=Date.now()).length;
 const stat=(v,l,extra='')=>`<div><dd>${v}${extra}</dd><dt>${l}</dt></div>`;
 return `<div class="prof-head" id="prof-head">${profHead(email)}</div>
  <div class="prof-level">${tierChip(L,'big')}<div><small>Niveau ${L}</small><b class="prof-title">${esc(t.name)}</b><div class="prof-bar" role="img" aria-label="${into} points sur ${need} vers le niveau ${L+1}"><i style="width:${Math.round(into/need*100)}%"></i></div><small>${fmt(into)} / ${fmt(need)} points vers le niveau ${L+1}</small></div></div>
  <div class="prof-badge" id="best-week" style="--c:${t.color}"${bestWeekCached()?'':' hidden'}>${bestWeekHTML(bestWeekCached())}</div>
  <p class="prof-next">Prochain titre : <b>${esc(nt.name)}</b> au niveau ${nt.from} (encore ${nt.from-L} niveau${nt.from-L>1?'x':''}).</p>
  <dl class="prof-stats">${stat(fmt(xp),'Points')}${stat(ST.best||0,'Record de série')}${stat(played,'Parties récentes')}${stat(rate,'Réussite',trend)}${stat(due,'Fiches à réviser')}${stat(IM.length,'Listes importées')}</dl>
  <p class="prof-note">Parties récentes et réussite portent sur tes 30 dernières parties.${trend?' La flèche compare tes 10 dernières parties aux précédentes.':''}</p>
  <div class="prof-actions">${due?`<button type="button" class="btn sm" id="prof-review">Réviser maintenant (${due})</button>`:''}<button type="button" class="btn ghost sm" id="prof-lb">Classement</button></div>
  <h2 class="prof-h">Titres</h2>
  <ul class="tiers">${TIERS.map(x=>x===TIERS[TIERS.length-1]&&t.rank?t:x).map(x=>`<li class="${L>=x.from?'got':''}${x.name===t.name?' cur':''}" style="--c:${x.color}"><span class="tier-chip" aria-hidden="true">${x.icon}${x.rank>1?`<sup class="tier-rank">${toRoman(x.rank)}</sup>`:''}</span><b>${esc(x.name)}</b><small>niv. ${x.from}</small></li>`).join('')}</ul>
  <p class="prof-note">Après ${esc(TIERS[TIERS.length-1].name)}, un nouveau rang arrive tous les ${RANK_STEP} niveaux, sans limite.</p>
  <p class="prof-sync" id="sync-status" role="status" aria-live="polite"><i aria-hidden="true"></i><span>${esc(syncLabel())}</span></p><p class="muted">Ta progression est liée à ton compte et se synchronise automatiquement dès que tu as Internet. Tes données locales sont toujours conservées.</p><div class="actions"><button class="btn danger" id="signout">Se déconnecter</button></div><p class="prof-del"><button type="button" class="link-btn" id="delacc">Supprimer mon compte</button></p>`;
}
function pwField(id,label,ac,ph,val=''){
 return `<div class="field-block"><label class="lbl" for="${id}">${label}</label><div class="pw-wrap"><input id="${id}" type="password" autocomplete="${ac}" minlength="8" required placeholder="${ph}" value="${esc(val)}"><button type="button" class="pw-eye" data-eye="${id}" aria-label="Afficher le mot de passe" aria-pressed="false">${ICON.eye}</button></div></div>`;
}
function authView(){
 app.dataset.view='account';
 const email=authSession?.user?.email||'';
 const mode=authMode==='recovery'?'recovery':authSession?'account':authMode;
 const titles={account:'Mon compte',signin:'Connexion',signup:'Créer un compte',forgot:'Mot de passe oublié',recovery:'Nouveau mot de passe'};
 const pseudoField=`<div class="field-block"><label class="lbl" for="auth-pseudo">Pseudo</label><input id="auth-pseudo" type="text" maxlength="20" autocomplete="nickname" autocapitalize="off" spellcheck="false" required placeholder="Visible par les autres joueurs" value="${esc(authPseudoDraft)}"><p class="pw-hint" id="pseudo-hint" aria-live="polite">3 à 20 caractères. Les autres joueurs voient ton pseudo, jamais ton e-mail.</p></div>`;
 const emailField=`<div class="field-block"><label class="lbl" for="auth-email">Adresse e-mail</label><input id="auth-email" type="email" autocomplete="email" required placeholder="toi@exemple.com" value="${esc(authEmailDraft)}"></div>`;
 const bodies={
  account:profileBody(email),
  signin:`<p class="muted">Connecte-toi pour retrouver ta progression sur tous tes appareils. Tu peux aussi continuer à jouer sans compte.</p>${emailField}${pwField('auth-password','Mot de passe','current-password','Ton mot de passe')}<div class="auth-forgot"><button type="button" class="link-btn" id="to-forgot">Mot de passe oublié ?</button></div><button class="btn auth-main" id="auth-submit">Se connecter</button><p class="auth-switch">Pas encore de compte ? <button type="button" class="link-btn" id="to-signup">Créer un compte</button></p>`,
  signup:`<p class="muted">Crée ton compte pour retrouver ta progression sur plusieurs appareils. Tu peux continuer à jouer sans compte.</p>${pseudoField}${emailField}${pwField('auth-password','Mot de passe','new-password','8 caractères minimum',authPwDraft)}${pwField('auth-password2','Confirmer le mot de passe','new-password','Retape ton mot de passe',authPw2Draft)}<p class="pw-hint" id="pw-hint" aria-live="polite"></p><p class="muted">En créant un compte, tu confirmes avoir lu la <button type="button" class="link-btn" id="to-privacy">politique de confidentialité</button>.</p><button class="btn auth-main" id="auth-submit">Créer mon compte</button><p class="auth-switch">Tu as déjà un compte ? <button type="button" class="link-btn" id="to-signin">Se connecter</button></p>`,
  forgot:`<p class="muted">Indique l’adresse e-mail de ton compte : on t’envoie un lien pour choisir un nouveau mot de passe.</p>${emailField}<button class="btn auth-main" id="auth-submit">Envoyer le lien</button><p class="auth-switch"><button type="button" class="link-btn" id="to-signin">Retour à la connexion</button></p>`,
  recovery:`<p class="muted">Choisis ton nouveau mot de passe, puis confirme-le.</p>${pwField('auth-password','Nouveau mot de passe','new-password','8 caractères minimum')}${pwField('auth-password2','Confirmer le mot de passe','new-password','Retape ton mot de passe')}<p class="pw-hint" id="pw-hint" aria-live="polite"></p><button class="btn auth-main" id="auth-submit">Enregistrer le mot de passe</button>`
 };
 app.innerHTML=`${backBtn()}<h1 class="page-title">${titles[mode]}</h1>
 <section class="item">
  <div class="auth-msg ${authKind}" id="auth-msg" role="status" aria-live="polite"${authMessage?'':' hidden'}><span class="auth-msg-ico" aria-hidden="true"></span><span class="auth-msg-txt">${esc(authMessage)}</span></div>
  ${bodies[mode]}
 </section>`;
 $('#back').onclick=()=>{if(authMode!=='recovery')authMode='signin';authMessage='';authKind='';authPwDraft=authPw2Draft='';go(home)};
 const msg=(t,kind='')=>{authMessage=t;authKind=kind;const el=$('#auth-msg');if(!el)return;el.className='auth-msg '+kind;el.hidden=!t;el.querySelector('.auth-msg-txt').textContent=t;if(t&&kind)el.scrollIntoView({block:'nearest',behavior:'smooth'})};
 /* Erreur sur un champ précis : cadre rouge, message sous le champ, focus et défilement jusqu'à lui. */
 const clearField=b=>{if(!b)return;b.classList.remove('has-err');b.querySelector('input')?.removeAttribute('aria-invalid');b.querySelector('.field-err')?.remove()};
 const fieldErr=(id,t)=>{app.querySelectorAll('.field-block.has-err').forEach(clearField);const inp=$('#'+id);if(!inp)return msg(t,'err');msg('');const b=inp.closest('.field-block');b.classList.add('has-err');inp.setAttribute('aria-invalid','true');const p=document.createElement('p');p.className='field-err';p.setAttribute('role','alert');p.textContent='⚠ '+t;b.appendChild(p);b.scrollIntoView({block:'center',behavior:'smooth'});inp.focus({preventScroll:true})};
 const saveDrafts=()=>{if(mode!=='signup')return;authPseudoDraft=$('#auth-pseudo').value;authEmailDraft=$('#auth-email').value.trim();authPwDraft=$('#auth-password').value;authPw2Draft=$('#auth-password2').value};
 app.querySelectorAll('.field-block input').forEach(i=>i.addEventListener('input',()=>{clearField(i.closest('.field-block'));saveDrafts()}));
 const switchTo=m=>()=>{authEmailDraft=$('#auth-email')?.value.trim()||authEmailDraft;authPseudoDraft=$('#auth-pseudo')?.value.trim()||authPseudoDraft;authPwDraft=authPw2Draft='';authMode=m;authMessage='';authKind='';authView()};
 if($('#to-privacy'))$('#to-privacy').onclick=()=>{saveDrafts();privacyReturn='auth';go(privacyView)};
 if($('#to-signup'))$('#to-signup').onclick=switchTo('signup');
 if($('#to-signin'))$('#to-signin').onclick=switchTo('signin');
 if($('#to-forgot'))$('#to-forgot').onclick=switchTo('forgot');
 app.querySelectorAll('[data-eye]').forEach(btn=>btn.onclick=()=>{const inp=$('#'+btn.dataset.eye),show=inp.type==='password';inp.type=show?'text':'password';btn.innerHTML=show?ICON.eyeoff:ICON.eye;btn.setAttribute('aria-pressed',String(show));btn.setAttribute('aria-label',show?'Masquer le mot de passe':'Afficher le mot de passe')});
 const hint=$('#pw-hint');
 if(hint){const upd=()=>{const a=$('#auth-password').value,b=$('#auth-password2').value;if(!b){hint.textContent='';hint.className='pw-hint';return}const same=a===b;hint.textContent=same?'✓ Les deux mots de passe correspondent.':'Les deux mots de passe sont différents.';hint.className='pw-hint '+(same?'ok':'ko')};$('#auth-password').oninput=upd;$('#auth-password2').oninput=upd;upd()}
 const pin=$('#auth-pseudo'),ph=$('#pseudo-hint');
 if(pin&&ph){const base='3 à 20 caractères. Les autres joueurs voient ton pseudo, jamais ton e-mail.';pin.oninput=()=>{const v=pin.value.trim(),e=v?pseudoError(v):'';ph.textContent=!v?base:(e||'✓ Pseudo valide (on vérifie qu’il est libre à la création du compte).');ph.className='pw-hint '+(!v?'':e?'ko':'ok')}}
 const submit=$('#auth-submit');
 /* Entrée ne valide plus : il faut toucher le bouton (évite la connexion automatique avec les identifiants enregistrés). Entrée ferme seulement le clavier. */
 app.querySelectorAll('input').forEach(i=>i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();i.blur()}});
 if(!supabaseClient){msg('Connexion indisponible : la bibliothèque Supabase n’a pas pu être chargée. Vérifie ta connexion Internet puis recharge la page.','err');return}
 if(mode==='account'){
  autoSync('profil');bestWeekRefresh();
  const refreshHead=()=>{const box=$('#prof-head');if(!box)return;box.innerHTML=profHead(email);bindEdit()};
  const bindEdit=()=>{const eb=$('#prof-edit');if(eb)eb.onclick=async()=>{if(await profileEditDialog()){refreshHead();msg('Profil enregistré ✓','ok')}}};
  bindEdit();
  loadProfile().then(()=>{if(app.dataset.view==='account')refreshHead()}).catch(()=>{if(app.dataset.view==='account')refreshHead()});
  if($('#prof-review'))$('#prof-review').onclick=()=>go(()=>reviewStart());
  $('#prof-lb').onclick=()=>go(leaderboardView);
  $('#signout').onclick=async()=>{
   const button=$('#signout');if(!button||button.disabled)return;
   button.disabled=true;button.textContent='Déconnexion en cours…';msg('Déconnexion en cours…');
   try{
    const {error}=await supabaseClient.auth.signOut({scope:'local'});
    if(error)throw error;
    authSession=null;PROFILE=null;authMode='signin';authMessage='Tu es déconnecté.';authKind='';go(home);
   }catch(error){
    button.disabled=false;button.textContent='Se déconnecter';
    msg('Déconnexion impossible : '+authErrorText(error,error.message),'err');
   }
  };
  $('#delacc').onclick=async()=>{
   if(!await uiDialog({title:'Supprimer ton compte ?',message:'Ton compte, ton pseudo, ta place au classement et les données synchronisées (progression, historique, listes publiées) seront effacés définitivement. Les données déjà présentes sur cet appareil restent en local.',confirmText:'Supprimer définitivement',danger:true}))return;
   msg('Suppression du compte…');
   const {error}=await supabaseClient.rpc('delete_my_account');
   if(error)return msg('Suppression impossible : '+authErrorText(error,error.message||'réessaie plus tard.'),'err');
   try{await supabaseClient.auth.signOut({scope:'local'})}catch(_){}
   authSession=null;PROFILE=null;authMode='signin';authMessage='Ton compte a été supprimé.';authKind='';go(home);
  };
  return;
 }
 const credentials=()=>({email:$('#auth-email').value.trim(),password:$('#auth-password').value});
 const busy=b=>{submit.disabled=b};
 /* Succès bien visible, puis retour à l'accueil après un court instant. */
 const doneThenHome=(text,ms=1500)=>{msg(text,'ok');busy(true);setTimeout(()=>{authMessage='';authKind='';authPwDraft=authPw2Draft='';go(home)},ms)};
 if(mode==='signin'){submit.onclick=async()=>{
  const c=credentials();authEmailDraft=c.email;
  if(!c.email)return fieldErr('auth-email','Renseigne ton adresse e-mail.');
  if(!c.password)return fieldErr('auth-password','Renseigne ton mot de passe.');
  busy(true);msg('Connexion…');
  const {data,error}=await supabaseClient.auth.signInWithPassword(c);
  if(error){busy(false);const t=authErrorText(error,error.message);return /incorrect/.test(t)?fieldErr('auth-password',t):msg('Connexion impossible : '+t,'err')}
  authSession=data.session;authPwDraft='';authMode='signin';
  authMessage='Connexion réussie. Synchronisation en arrière-plan…';authKind='ok';go(home);
  syncAccountData().then(synced=>{
   if(app.dataset.view==='home'&&authSession?.user?.id===data.session?.user?.id){
    authMessage=synced.ok?'Compte synchronisé ✓':'Connexion réussie. Synchronisation à relancer.';
    authKind=synced.ok?'ok':'';
    home();
   }
  }).catch(error=>console.warn('Synchronisation après connexion :',error));
 }}
 else if(mode==='signup'){submit.onclick=async()=>{
  const c=credentials(),confirm=$('#auth-password2').value,pseudo=cleanPseudo($('#auth-pseudo').value);
  authPseudoDraft=pseudo;authEmailDraft=c.email;
  const pe=pseudoError(pseudo);if(pe)return fieldErr('auth-pseudo',pe);
  if(!c.email)return fieldErr('auth-email','Renseigne ton adresse e-mail.');
  if(!$('#auth-email').checkValidity())return fieldErr('auth-email','Cette adresse e-mail n’est pas valide.');
  if(c.password.length<8)return fieldErr('auth-password','Le mot de passe doit contenir au moins 8 caractères.');
  if(c.password!==confirm)return fieldErr('auth-password2','Les deux mots de passe ne correspondent pas.');
  busy(true);msg('Vérification du pseudo…');
  if(!await pseudoFree(pseudo)){busy(false);return fieldErr('auth-pseudo','Ce pseudo est déjà pris. Choisis-en un autre.')}
  msg('Création du compte…');
  const {data,error}=await supabaseClient.auth.signUp({email:c.email,password:c.password,options:{data:{pseudo,avatar:AVATAR_DEFAULT}}});
  if(error){busy(false);const t=authErrorText(error,error.message);return /existe déjà|invalide/.test(t)?fieldErr('auth-email',t):/faible/.test(t)?fieldErr('auth-password',t):msg('Inscription impossible : '+t,'err')}
  authPwDraft=authPw2Draft='';
  if(data.session){authSession=data.session;msg('Compte créé ✓ Synchronisation…','ok');const synced=await syncAccountData();authMode='signin';doneThenHome(synced.ok?'Compte créé avec succès ! Bienvenue 🎉':'Compte créé avec succès. La synchronisation sera relancée.',1800)}
  else{msg('Compte créé avec succès ! Consulte ta boîte e-mail pour confirmer ton adresse, puis reviens te connecter.','ok')}}}
 else if(mode==='forgot'){submit.onclick=async()=>{
  const e=$('#auth-email').value.trim();authEmailDraft=e;
  if(!e)return fieldErr('auth-email','Renseigne l’adresse e-mail de ton compte.');
  busy(true);msg('Envoi du lien…');
  const {error}=await supabaseClient.auth.resetPasswordForEmail(e,{redirectTo:location.origin+location.pathname});
  busy(false);
  if(error){const t=authErrorText(error,error.message);return /invalide/.test(t)?fieldErr('auth-email',t):msg('Envoi impossible : '+t,'err')}
  msg('Si un compte existe avec cette adresse, un lien de réinitialisation vient d’être envoyé. Pense à regarder dans les courriers indésirables.','ok')}}
 else if(mode==='recovery'){submit.onclick=async()=>{
  const p=$('#auth-password').value,p2=$('#auth-password2').value;
  if(p.length<8)return fieldErr('auth-password','Le mot de passe doit contenir au moins 8 caractères.');
  if(p!==p2)return fieldErr('auth-password2','Les deux mots de passe ne correspondent pas.');
  busy(true);msg('Enregistrement…');
  const {error}=await supabaseClient.auth.updateUser({password:p});
  if(error){busy(false);const t=authErrorText(error,error.message);return /différent|faible/.test(t)?fieldErr('auth-password',t):msg('Modification impossible : '+t,'err')}
  try{history.replaceState(null,'',location.pathname)}catch(e){}
  authMode='signin';if(authSession)await syncAccountData();doneThenHome('Mot de passe modifié ✓ Tu es connecté.')}}
}

/* ----- Clavier mobile : compacte la carte pour que la saisie reste visible ----- */
(()=>{const vv=window.visualViewport;if(!vv)return;
 let base=Math.max(window.innerHeight,vv.height);
 const typing=()=>{const a=document.activeElement;return !!a&&a.id==='a'&&a.tagName==='INPUT'};
 const update=()=>{
  const open=typing()&&vv.height<base*.8;
  if(!typing()&&vv.height>base*.8)base=Math.max(base,vv.height,window.innerHeight);
  const was=document.documentElement.classList.contains('kb-open');
  document.documentElement.classList.toggle('kb-open',open);
  if(open&&!was)requestAnimationFrame(()=>{const a=document.getElementById('a');if(a)a.scrollIntoView({block:'nearest'})})};
 vv.addEventListener('resize',update);
 document.addEventListener('focusin',()=>setTimeout(update,250));
 document.addEventListener('focusout',()=>setTimeout(update,100));
 window.addEventListener('orientationchange',()=>{setTimeout(()=>{base=Math.max(window.innerHeight,vv.height);update()},400)});
})();

/* ----- Partie ----- */
const newSessionId=()=>{try{if(crypto.randomUUID)return crypto.randomUUID()}catch(_){}return Date.now()+'-'+Math.random().toString(36).slice(2,10)};
function start(pool){pool=pool||poolOf();for(let i=pool.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[pool[i],pool[j]]=[pool[j],pool[i]]}G={qs:pool.slice(0,S.n),i:0,ok:0,pts:0,st:0,best:0,miss:[],res:[],done:false,transitioning:false,ended:false,endPromise:null,sessionId:newSessionId()};if(!G.qs.length)return home();history.pushState({amoursanQuizGame:true},'',location.href);gameHistoryActive=true;ask()}
function ask(){
 clearGameTimers();const[q,,src]=G.qs[G.i];const CH=G.chrono??S.chrono;G.done=false;G.transitioning=false;let k=0;
 app.dataset.view='game';
 document.documentElement.style.setProperty('--chrono',CH+'s');
 const segs=G.qs.map((_,j)=>`<i class="${G.res[j]===true?'ok':G.res[j]===false?'ko':j===G.i?'cur':''}"></i>`).join('');
 app.innerHTML=`
 <div class="hud"><button class="game-back" id="gameBack" type="button" aria-label="Quitter la partie et revenir à l’accueil">${ICON.back}<span>Quitter</span></button><p class="pts"><b id="pt">${G.pts}</b><span>pts</span></p>${G.st>1?`<p class="streak">${ICON.flame}Série ×${G.st}</p>`:''}</div>
 <div class="prog" role="progressbar" aria-label="Progression" aria-valuemin="0" aria-valuemax="${G.qs.length}" aria-valuenow="${G.i}">${segs}</div>
 ${CH?'<div class="tm" role="timer" aria-label="Temps restant"><i></i></div><span id="timeannounce" class="sr-only" aria-live="polite"></span>':''}
 <div class="game-art" aria-hidden="true"><span class="art-index">${String(G.i+1).padStart(2,'0')}</span><span class="art-orbit"></span><span class="art-prism"></span><span class="art-satellite"></span></div>
 <div class="deck"><div class="shaker" id="sk"><div class="tilt"><div class="flipper" id="fp">
  <div class="face" id="cd"><div class="tag"><span>${esc(src)}</span><span>${G.i+1} / ${G.qs.length}</span></div>
   <p class="q">${q.split(/(\s+)/).map(w=>/^\s+$/.test(w)?w:`<span style="animation-delay:${Math.min(k++*30,1100)+250}ms">${esc(w)}</span>`).join('')}</p>
   <label class="answer-label" for="a">Ta réponse</label><input id="a" type="text" inputmode="text" enterkeyhint="done" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="Saisis ta réponse ici"></div>
  <div class="face back-face" id="bk" aria-live="polite"></div>
 </div></div></div></div>
 <div class="dock"><button class="btn lg" id="ok">Valider</button><button class="btn quiet" id="skip">Je passe</button></div>`;
 const inp=$('#a');G.t0=Date.now();
 // Sur mobile, attendre la fin de l’insertion du champ avant de demander le clavier.
 requestAnimationFrame(()=>setTimeout(()=>{if(!G.done&&app.contains(inp)&&!document.hidden){inp.focus({preventScroll:true})}},90));
 if(CH){gameTimer(()=>{if($('#timeannounce'))$('#timeannounce').textContent='Temps écoulé';verdict(inp.value,false,true)},CH*1000);for(const sec of [10,5])if(CH>=sec)gameTimer(()=>{if(!G.done&&$('#timeannounce'))$('#timeannounce').textContent=sec+' secondes restantes'},(CH-sec)*1000);gameTimer(()=>{$('.tm')?.classList.add('hot')},Math.max(0,CH-5)*1000)}
 inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();G.done?next():verdict(inp.value)}};
 app.onclick=e=>{const b=e.target.closest('button');if(b?.id==='gameBack'){leaveGame();return}if(b?.id==='ok')G.done?next():verdict(inp.value);if(b?.id==='skip')verdict('',true)}
 if(G.duel&&typeof duelOnAsk==='function')duelOnAsk();
}
async function verdict(val,skip,late){
 if(G.done)return;G.done=true;clearGameTimers();
 const[q,a]=G.qs[G.i],elapsed=Date.now()-G.t0,CH=G.chrono??S.chrono,left=CH?Math.max(0,CH-elapsed/1000):0;
 if(CH&&!skip&&elapsed>=CH*1000)late=true; /* le temps est mesuré à l’horloge : un minuteur gelé en arrière-plan ne donne pas de seconde chance */
 const block=new Set(G.qs.filter((_,i)=>i!==G.i).flatMap(x=>canonicals(x[1])));
 const good=!skip&&!late&&check(val,a,{block});let gain=0;
 if(good){G.ok++;G.st++;G.best=Math.max(G.best,G.st);gain=10+Math.floor(left/3)+(G.st>=3?G.st*2:0);G.pts+=gain;buzz(30)}
 else{G.st=0;G.miss.push({q,a,g:val.trim(),reason:late?'temps':skip?'passe':'faux'});buzz([60,40,60])}
 G.res[G.i]=good;if(G.duel&&typeof duelOnVerdict==='function')duelOnVerdict({skip,late,elapsed});
 const key=tokens(q).join(' '),old=REVIEW.find(x=>x.key===key)||{key,q,a,src:G.qs[G.i][2],box:0,due:0,lapses:0};
 old.q=q;old.a=a;old.src=G.qs[G.i][2];
 if(good){old.box=Math.min(5,old.box+1);old.due=Date.now()+[0,86400000,259200000,604800000,1814400000,5184000000][old.box]}else{old.box=0;old.due=Date.now();old.lapses++}
 if(!G.duel){await put('review',old);const ri=REVIEW.findIndex(x=>x.key===key);if(ri>=0)REVIEW[ri]=old;else REVIEW.push(old)}
 const kind=good?'ok':late?'time':skip?'skip':'ko',word={ok:'Juste',time:'Temps écoulé',skip:'Passée',ko:'Faux'}[kind],icon={ok:ICON.check,ko:ICON.cross,skip:ICON.skip,time:ICON.time}[kind];
 const bk=$('#bk');bk.classList.add(good?'ok':'ko');
 const seg=document.querySelectorAll('.prog i')[G.i];if(seg)seg.className=good?'ok':'ko';
 const pt=$('#pt');if(pt){pt.textContent=G.pts;if(good){pt.classList.remove('pop');void pt.offsetWidth;pt.classList.add('pop')}}
 if(!good)$('#sk')?.classList.add('shake');
 bk.innerHTML=`<div class="verdict ${kind}"><span class="v-ico">${icon}</span><span class="v-word">${word}</span>${good?`<span class="gain">+${gain} pts</span>`:''}</div>
 <div><p class="ans-label">Réponse</p><p class="ans">${esc(pretty(a))}${otherForms(a)?`<small>${esc(otherForms(a))}</small>`:''}${!good&&val.trim()?`<small>Ta réponse : ${esc(val.trim())}</small>`:''}</p></div>`;
 $('#fp').classList.add('is-flipped');
 if(good)setTimeout(()=>burst($('.tilt')),350);
 $('#a').readOnly=true;$('#skip')?.remove();$('#ok').textContent=G.i+1<G.qs.length?'Suivante':'Voir le score';
}
function next(){if(!G||!G.done||G.transitioning||G.ended)return;G.transitioning=true;G.i++;G.i<G.qs.length?ask():(G.duel?duelEnd():end())}
async function end(){if(!G||G.ended)return G?.endPromise;const game=G;game.ended=true;game.endPromise=endRun(game);return game.endPromise}
async function endRun(game){clearGameTimers();
 gameHistoryActive=false;
 if(history.state?.amoursanQuizGame)history.replaceState({amoursanQuizGame:false},'',location.href);
 const n=G.qs.length,pc=G.ok/n,r=pc===1?'Génie':pc>=.8?'Fleur':pc>=.6?'Tige':pc>=.4?'Pousse':'Graine';
 const before=levelInfo(ST.xp).L;await commitPoints();const after=levelInfo(ST.xp).L;
 const misses=G.miss;await put('sessions',{id:game.sessionId,date:Date.now(),score:G.ok,points:G.pts,streak:G.best,misses});
 SESS=await all('sessions');SESS.sort((a,b)=>b.date-a.date);for(const x of SESS.slice(30))await del('sessions',x.id);
 app.dataset.view='end';
 app.innerHTML=`<p class="kicker">Session terminée</p>
 <div class="result"><div class="big-gauge" style="--v:${pc*100}" role="img" aria-label="${G.ok} bonnes réponses sur ${n}">${gaugeCircles()}<span class="num">${G.ok}<small> / ${n}</small></span></div>
  <div><p class="rank">${r}</p><p class="summary"><b>${G.pts}</b> points<br>meilleure série <b>${G.best}</b>${after>before?`<br>Niveau <b>${after}</b> atteint${tierOf(after).name!==tierOf(before).name?` · nouveau titre : <b>${esc(tierOf(after).name)}</b>`:''}`:''}</p></div></div>
 ${misses.length?`<h2>À revoir</h2><ol class="miss">${misses.map(m=>`<li><span class="mq">${esc(m.q)}</span><b>${esc(pretty(m.a))}</b>${otherForms(m.a)?`<small>${esc(otherForms(m.a))}</small>`:''}<span class="why">${esc(m.reason)}</span></li>`).join('')}</ol><div class="row"><button class="btn" id="retry">Rejouer les ratées</button></div>`:'<p class="summary">Sans faute.</p>'}
 <div class="row"><button class="btn ghost" id="again">Rejouer</button><button class="btn quiet" id="h">Accueil</button></div>`;
 app.onclick=e=>{const b=e.target.closest('button');if(b?.id==='retry')go(()=>start(misses.map(m=>[m.q,m.a,'À revoir'])));else if(b?.id==='again')go(start);else if(b?.id==='h')go(home)}
 if(authSession&&navigator.onLine)setTimeout(()=>syncAccountData(),0);
}

/* Word → texte pour le parseur. Les tableaux « Pt | Question | Réponse » deviennent une ligne « Question Réponse : … »
   (le numéro est écarté) ; chaque bloc (paragraphe, titre, cellule, saut de ligne) finit sur un retour à la ligne,
   sinon une réponse en titre ou en cellule se collait au numéro ou à la rubrique suivante. */
function docxToText(html){
 const d=new DOMParser().parseFromString(html.replace(/<\/?strong>/g,'**'),'text/html');
 d.querySelectorAll('tr').forEach(tr=>{
  const c=[...tr.children].map(x=>x.textContent.replace(/\s+/g,' ').trim());
  if(c.length<2)return;
  const header=/^(?:pts?|n°?)?$/i.test(c[0])&&/^question/i.test(c[1])&&/^réponse/i.test(c[2]||'');
  const q=c.length>=3?c[1]:c[0],a=(c.length>=3?c.slice(2):c.slice(1)).filter(Boolean).join(' ').trim();
  const p=d.createElement('p');
  p.textContent=header?'':(a?q+' Réponse : '+a:q);
  tr.replaceWith(p);
 });
 d.querySelectorAll('br').forEach(b=>b.replaceWith('\n'));
 d.querySelectorAll('p,li,h1,h2,h3,h4,h5,h6,td,th,div').forEach(el=>el.append('\n'));
 return d.body.textContent;
}
function csvToParserText(text){
 const sample=String(text).split(/\r?\n/,3).join('\n'),delims=[';','\t',','];
 const delimiter=delims.reduce((best,d)=>sample.split(d).length>sample.split(best).length?d:best,delims[0]);
 const rows=[];let row=[],cell='',quoted=false;
 for(let i=0;i<String(text).length;i++){
  const c=String(text)[i];
  if(c==='"'&&quoted&&String(text)[i+1]==='"'){cell+='"';i++;continue}
  if(c==='"'){quoted=!quoted;continue}
  if(!quoted&&c===delimiter){row.push(cell.trim());cell='';continue}
  if(!quoted&&(c==='\n'||c==='\r')){if(c==='\r'&&String(text)[i+1]==='\n')i++;row.push(cell.trim());if(row.some(Boolean))rows.push(row);row=[];cell='';continue}
  cell+=c;
 }
 row.push(cell.trim());if(row.some(Boolean))rows.push(row);
 if(rows.length<2)return String(text);
 const headers=rows[0].map(x=>x.toLocaleLowerCase('fr'));
 let qi=headers.findIndex(x=>/question|énoncé|enonce|intitulé|intitule|libellé|libelle/.test(x));
 let ai=headers.findIndex(x=>/réponse|reponse|answer|solution/.test(x));
 const hasHeader=qi>=0&&ai>=0;if(!hasHeader){qi=0;ai=1}
 const out=rows.slice(hasHeader?1:0).map(r=>[r[qi]||'',r[ai]||'']).filter(x=>x[0]&&x[1]).map(([q,a])=>q+' R- '+a);
 return out.length?out.join('\n'):String(text);
}
function rtfToText(text){
 return String(text).replace(/\\'[0-9a-f]{2}/gi,m=>String.fromCharCode(parseInt(m.slice(2),16)))
  .replace(/\\par[d]?\b/g,'\n').replace(/\\line\b/g,'\n').replace(/\\tab\b/g,'\t')
  .replace(/\\u(-?\d+)\??/g,(_,n)=>String.fromCharCode((Number(n)+65536)%65536))
  .replace(/\\[a-zA-Z]+-?\d* ?/g,'').replace(/\\([{}\\])/g,'$1')
  .replace(/[{}]/g,'').replace(/\r/g,'').replace(/\n{3,}/g,'\n\n').trim();
}
function jsonToParserText(text){
 try{const data=JSON.parse(text),rows=Array.isArray(data)?data:(data.questions||data.items||data.data||[]);if(!Array.isArray(rows))return String(text);
  const out=rows.map(x=>Array.isArray(x)?[x[0],x[1]]:[x.question??x.q??x.enonce??x.énoncé,x.answer??x.a??x.reponse??x.réponse]).filter(x=>x[0]&&x[1]).map(([q,a])=>String(q)+' R- '+String(a));return out.length?out.join('\n'):String(text)
 }catch(_){return String(text)}
}
/* ----- Import ----- */
const backBtn=()=>`<button class="back" id="back">${ICON.back}Retour</button>`;
function importView(){
 app.dataset.view='import';
 app.innerHTML=`${backBtn()}<h1 class="page-title">Importer</h1><p class="muted">Fichier .pdf, .docx, .txt, .md, .csv, .json, .rtf ou .html. Vérifie l’aperçu avant d’ajouter.</p><div class="drop"><input type="file" id="f" accept=".docx,.txt,.md,.pdf,.csv,.json,.rtf,.html,.htm,application/pdf,text/plain,text/csv,text/html,application/rtf" aria-label="Choisir un fichier"></div><div id="res"></div>`;
 $('#back').onclick=()=>go(home);
 $('#f').onchange=async e=>{const f=e.target.files[0];if(!f)return;const r=$('#res');r.textContent='Lecture…';try{let txt;if(/\.docx$/i.test(f.name)){if(!window.mammoth){await new Promise((resolve,reject)=>{const sc=document.createElement('script');sc.src='vendor/mammoth.browser.min.js';sc.onload=resolve;sc.onerror=reject;document.head.append(sc)})}txt=docxToText((await mammoth.convertToHtml({arrayBuffer:await f.arrayBuffer()})).value)}else if(/\.pdf$/i.test(f.name)){txt=await readPdfText(f)}else if(/\.(?:html?)$/i.test(f.name)){const d=new DOMParser().parseFromString(await f.text(),'text/html');txt=docxToText(d.body.innerHTML)}else if(/\.csv$/i.test(f.name)){txt=csvToParserText(await f.text())}else if(/\.rtf$/i.test(f.name)){txt=rtfToText(await f.text())}else if(/\.json$/i.test(f.name)){txt=jsonToParserText(await f.text())}else txt=await f.text();const parsed=parse(txt);preview(f.name.replace(/\.\w+$/,''),parsed.items,parsed.bad)}catch(x){r.innerHTML=`<p class="err">Lecture impossible : ${esc(x.message)}</p>`}}
}
function importReviewReason(q){
 // A text-only question that explicitly depends on an external visual/source is not
 // safe to import as a self-contained card: keep it visible, but unchecked by default.
 if(/\b(?:photo|image|illustration|document|carte)\s+(?:jointe?|ci[- ]jointe?|ci[- ]dessus)|\bvoir\s+(?:la\s+)?(?:photo|image|illustration|document|carte)\b|\bvoir\s+(?:p(?:age)?\.?\s*\d+)/i.test(q))return'énoncé dépendant d’un visuel ou d’une page externe non intégré à la fiche';
 return null;
}
const dupNorm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/œ/g,'oe').replace(/[^a-z0-9]+/g,' ').trim();
const dupKey=(q,a)=>dupNorm(q)+'|'+dupNorm(a);
function preview(name,items,bad){
 const r=$('#res'),healthy=[],grave=[],review=[];
 /* Doublons stricts : même question et même réponse, déjà dans la base, dans une liste importée ou plus haut dans le fichier. */
 const seen=new Set(BASE.map(x=>dupKey(x[1],x[2])));for(const l of IM)for(const i of l.items||[])seen.add(dupKey(i[0],i[1]));
 for(const [q0,a0] of items){const[q,a]=repair(q0,a0),reason=isGrave(q,a),warning=reason?null:importReviewReason(q),k=dupKey(q,a),dup=!reason&&seen.has(k);if(!reason)seen.add(k);if(reason)grave.push({q,a,reason});else if(warning)review.push({q,a,reason:warning});else if(dup)review.push({q,a,reason:'même question et même réponse qu’une fiche déjà présente'});else healthy.push({q,a})}
 r.innerHTML=`<h2>Aperçu</h2><p class="muted">${healthy.length} fiches saines · ${review.length} à vérifier · ${grave.length} fiches écartées · ${bad.length} non lues</p>
 <h3>Fiches ajoutables</h3><div class="preview">${healthy.map((x,i)=>`<label><input type="checkbox" data-i="${i}" checked><span>${esc(x.q)}<b>${esc(x.a)}</b></span></label>`).join('')||'<p class="empty">Aucune fiche saine.</p>'}</div>
 <h3>Fiches à vérifier</h3><div class="preview">${review.map((x,i)=>`<label><input type="checkbox" data-review="${i}"><span>${esc(x.q)}<b>${esc(x.a)}</b><small>${esc(x.reason)}</small></span></label>`).join('')||'<p class="empty">Aucune.</p>'}</div>
 <h3>Fiches refusées</h3><div class="preview bad">${grave.map(x=>`<p><span>${esc(x.q)}<b>${esc(x.a)}</b><small>${esc(x.reason)}</small></span></p>`).join('')||'<p class="empty">Aucune.</p>'}</div>
 <p class="sm muted" style="margin-top:.75rem">Les fiches à vérifier ne sont pas sélectionnées automatiquement. Contrôle le texte et les éventuelles pièces visuelles avant de les ajouter.</p>
 <div class="field-block"><label class="lbl" for="nm">Nom de la liste</label><input id="nm" value="${esc(name)}"></div>
 <div class="row"><button class="btn" id="add" ${healthy.length?'':'disabled'}>Ajouter</button></div><p class="err" id="e"></p>`;
 const update=()=>{$('#add').disabled=!r.querySelector('[data-i]:checked, [data-review]:checked')};
 r.querySelectorAll('[data-i], [data-review]').forEach(x=>x.onchange=update);
 $('#add').onclick=async()=>{const selected=[...r.querySelectorAll('[data-i]:checked')].map(x=>healthy[+x.dataset.i]).concat([...r.querySelectorAll('[data-review]:checked')].map(x=>review[+x.dataset.review])).map(x=>[x.q,x.a]);if(!selected.length)return;const id='x'+Date.now();await put('imports',{id,name:$('#nm').value.trim()||name,items:selected,created:Date.now()});IM=await all('imports');S.ext.add(id);await settingsSave();go(home)}
}

/* ----- Listes, historique, révision ----- */
/* ----- Communauté : parties publiques et signalements ----- */
let pubMessage='';
const REPORT_REASONS=[['inappropriate','Inapproprié'],['incorrect_content','Réponses fausses'],['spam','Spam'],['copyright','Droits d’auteur'],['other','Autre']];
const validPair=i=>Array.isArray(i)&&i.length===2&&typeof i[0]==='string'&&typeof i[1]==='string'&&i[0].length>=1&&i[0].length<=600&&i[1].length>=1&&i[1].length<=300;
const pubBtn=x=>x.fromPub?'':x.pubId?`<button class="btn ghost sm" data-unpub="${esc(x.id)}">Dépublier</button>`:`<button class="btn ghost sm" data-pub="${esc(x.id)}">Publier</button>`;
async function publishToggle(id,publish){
 const x=IM.find(v=>v.id===id);if(!x)return;
 if(!supabaseClient||!authSession){pubMessage='Connecte-toi à ton compte pour publier une liste.';return}
 try{
  if(publish){
   const title=String(x.name||'').trim();
   if(title.length<3||title.length>100){pubMessage='Le nom de la liste doit faire entre 3 et 100 caractères. Renomme-la d’abord.';return}
   if(!x.items.length||x.items.length>500){pubMessage='Une partie publique doit contenir de 1 à 500 fiches.';return}
   const bad=x.items.filter(i=>!validPair(i)).length;
   if(bad){pubMessage=bad+' fiche(s) sont vides ou trop longues (question 600 caractères max, réponse 300 max). Corrige-les avant de publier.';return}
   if(!await uiDialog({title:'Publier cette liste ?',message:'« '+title+' » · '+fiches(x.items.length)+'. Tout le monde pourra la voir et y jouer.',confirmText:'Continuer'}))return;
   const entered=await uiDialog({title:'Présenter ta liste',message:'Ajoute une description pour aider la communauté à comprendre son contenu (facultatif).',kind:'prompt',placeholder:'Description (300 caractères maximum)',confirmText:'Publier'});
   if(entered===null)return;const description=entered.trim().slice(0,300);
   const {data,error}=await supabaseClient.rpc('publish_public_game',{p_title:title,p_description:description,p_items:x.items});
   if(error)throw error;
   x.pubId=data;await put('imports',x);pubMessage='Liste publiée dans la communauté.';syncAccountData();
  }else{
   const {error}=await supabaseClient.rpc('unpublish_public_game',{p_game_id:x.pubId});
   if(error)throw error;
   delete x.pubId;await put('imports',x);pubMessage='Liste retirée des parties publiques.';syncAccountData();
  }
 }catch(e){pubMessage='Action impossible : '+(e.message||e)}
}
let communityState={q:'',games:null,msg:'',reporting:null};
async function communityLoad(q){
 if(!supabaseClient)throw new Error('Connexion indisponible. Vérifie ta connexion Internet puis recharge la page.');
 let req=supabaseClient.from('public_games').select('id,author_id,title,description,question_count,published_at').eq('status','published').order('published_at',{ascending:false}).limit(50);
 const t=String(q||'').replace(/[\\%_]/g,' ').trim();
 if(t)req=req.ilike('title','%'+t+'%');
 const {data,error}=await req;if(error)throw error;
 const rows=data||[],ids=[...new Set(rows.map(g=>g.author_id).filter(Boolean))],authors={};
 if(ids.length){const pr=await supabaseClient.from('profiles').select('id,username,avatar').in('id',ids);if(!pr.error)for(const r of pr.data||[])authors[r.id]={pseudo:r.username,avatar:r.avatar}}
 return rows.map(g=>({...g,owner_id:g.author_id,item_count:g.question_count,author:authors[g.author_id]||null}));
}
async function communityItems(id){
 const game=await supabaseClient.from('public_games').select('title').eq('id',id).eq('status','published').maybeSingle();
 if(game.error)throw game.error;if(!game.data)throw new Error('Cette partie n’est plus disponible.');
 const qs=await supabaseClient.from('public_game_questions').select('question,answer').eq('game_id',id).order('position',{ascending:true});
 if(qs.error)throw qs.error;
 return {title:game.data.title,items:(qs.data||[]).map(r=>[r.question,r.answer]).filter(validPair)};
}
function communityView(){
 app.dataset.view='community';
 const st=communityState;
 app.innerHTML=`${backBtn()}<h1 class="page-title">Parties publiques</h1>
 <section class="item"><div class="field-block" style="margin-top:0"><label class="lbl" for="cq">Rechercher</label><input id="cq" type="search" maxlength="80" value="${esc(st.q)}" placeholder="Titre de la partie"></div>
 <div class="actions"><button class="btn ghost sm" id="csearch">Rechercher</button></div>
 <p class="muted" id="cmsg" role="status" aria-live="polite">${esc(st.msg)}</p>${authSession?'':'<p class="muted">Tu peux jouer sans compte. Il faut te connecter pour signaler une partie ou publier la tienne.</p>'}</section>
 <div id="clist"></div>`;
 const msg=t=>{st.msg=t;const el=$('#cmsg');if(el)el.textContent=t};
 const draw=()=>{
  const el=$('#clist');if(!el)return;
  if(!st.games){el.innerHTML='<p class="muted" style="margin-top:1rem">Chargement…</p>';return}
  if(!st.games.length){el.innerHTML='<p class="muted" style="margin-top:1rem">Aucune partie publique trouvée.</p>';return}
  const mine=g=>!!authSession&&g.owner_id===authSession.user.id,kept=g=>IM.some(x=>x.fromPub===g.id||x.pubId===g.id);
  el.innerHTML=st.games.map(g=>`<section class="item"><div class="head"><b>${esc(g.title)}</b><span>${fiches(g.item_count)}</span></div>${g.author?`<p class="byline">${avatarHTML(g.author.avatar,g.author.pseudo,'sm')}<span>par <b>${esc(g.author.pseudo)}</b></span></p>`:''}${g.description?`<p class="muted">${esc(g.description)}</p>`:''}
  <div class="actions"><button class="btn sm" data-play="${esc(g.id)}">Jouer</button><button class="btn ghost sm" data-keep="${esc(g.id)}" ${kept(g)?'disabled':''}>${kept(g)?'Dans tes listes':'Garder'}</button>${mine(g)?'<span class="muted">Ta partie</span>':`<button class="btn ghost sm" data-report="${esc(g.id)}">Signaler</button>`}</div>
  ${st.reporting===g.id?`<p class="muted">Pourquoi signaler cette partie ?</p><div class="actions">${REPORT_REASONS.map(([k,l])=>`<button class="btn danger sm" data-reason="${k}" data-gid="${esc(g.id)}">${l}</button>`).join('')}<button class="btn ghost sm" data-rcancel="1">Annuler</button></div>`:''}</section>`).join('');
 };
 const load=async keep=>{st.games=null;draw();try{st.games=await communityLoad(st.q);if(!keep)msg('')}catch(e){st.games=[];msg('Chargement impossible : '+(e.message||e))}draw()};
 $('#back').onclick=()=>go(home);
 $('#cq').onkeydown=e=>{if(e.key==='Enter'){st.q=$('#cq').value.trim();load()}};
 app.onclick=async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(b.id==='back')return go(home);
  if(b.id==='csearch'){st.q=$('#cq').value.trim();return load()}
  if(d.rcancel){st.reporting=null;return draw()}
  if(d.report){if(!authSession){msg('Connecte-toi pour signaler une partie.');return}st.reporting=d.report;return draw()}
  if(d.reason){
   b.disabled=true;
   const {error}=await supabaseClient.rpc('report_public_game',{p_game_id:d.gid,p_reason:d.reason});
   st.reporting=null;
   msg(error?(error.code==='23505'?'Tu as déjà signalé cette partie.':'Signalement impossible : '+(error.message||'réessaie plus tard.')):'Merci, ton signalement a bien été envoyé.');
   return load(true);
  }
  if(d.play||d.keep){
   b.disabled=true;msg('Chargement de la partie…');
   try{
    const g=await communityItems(d.play||d.keep);
    if(!g.items.length){msg('Cette partie est vide.');b.disabled=false;return}
    if(d.play){const pool=g.items.map(i=>[i[0],i[1],g.title]);return go(()=>start(pool))}
    if(!IM.some(x=>x.fromPub===d.keep)){await put('imports',{id:'x'+Date.now(),name:g.title,items:g.items,created:Date.now(),fromPub:d.keep});IM=await all('imports');if(authSession)syncAccountData()}
    msg('Partie ajoutée à tes listes. Tu la retrouves sur l’accueil.');draw();
   }catch(err){msg('Action impossible : '+(err.message||err));b.disabled=false}
  }
 };
 load();
}

/* Signalement d'un pseudo (classement et fiche joueur). */
async function reportPseudo(userId,name){
 if(!await uiDialog({title:'Signaler ce pseudo ?',message:'Le pseudo « '+name+' » sera transmis pour vérification (inapproprié, injurieux ou usurpation).',confirmText:'Signaler',danger:true}))return;
 const {error}=await supabaseClient.rpc('report_profile',{p_user_id:userId,p_reason:'pseudo'});
 await uiDialog({title:error?'Signalement impossible':'Merci',message:error?'Réessaie plus tard.':'Le pseudo a été signalé.',kind:'alert'});
}
/* Fiche d'un joueur du classement : uniquement ce que le classement expose déjà (pseudo, avatar, rang, points). */
function playerCard(r,period){
 if(!r)return;
 const L=levelInfo(r.xp).L,tier=tierOf(L),mine=r.user_id===authSession?.user?.id;
 const stats=[[ordinal(r.rank),'Rang'],[fmt(r.points),period==='week'?'Cette semaine':'Meilleure semaine']];
 const overlay=document.createElement('div');overlay.className='aq-dialog-backdrop';
 overlay.innerHTML=`<section class="aq-dialog aq-player" role="dialog" aria-modal="true" aria-labelledby="pl-name">${avatarHTML(r.avatar,r.pseudo,'lg')}<h2 id="pl-name">${esc(r.pseudo)}${mine?' <em>(toi)</em>':''}</h2><p class="pl-sub">Niveau ${L} · ${esc(tier.name)}</p><div class="pl-stats">${stats.map(x=>`<div><b>${x[0]}</b><small>${esc(x[1])}</small></div>`).join('')}</div><div class="aq-dialog-actions">${authSession&&!mine?'<button type="button" class="btn ghost" data-r="report">Signaler le pseudo</button>':''}<button type="button" class="btn" data-r="close">Fermer</button></div></section>`;
 document.body.appendChild(overlay);
 const close=()=>{document.removeEventListener('keydown',key);overlay.classList.add('closing');setTimeout(()=>overlay.remove(),140)};
 const key=e=>{if(e.key==='Escape')close()};document.addEventListener('keydown',key);
 overlay.addEventListener('click',async e=>{const b=e.target.closest('[data-r]');
  if(!b){if(e.target===overlay)close();return}
  if(b.dataset.r==='close')return close();
  if(b.dataset.r==='report'){close();await reportPseudo(r.user_id,r.pseudo)}});
 const first=overlay.querySelector('[data-r="close"]');if(first)first.focus();
}

/* ----- Classement : cache local persistant, affichage immédiat et actualisation discrète ----- */
let lbState={period:'week'};
const LB_CACHE_TTL=90*1000,LB_TIMEOUT=7000,LB_STORAGE='amoursan-leaderboard-cache-v1:',LB_CACHE=new Map(),LB_PENDING=new Map();
function lbNormalizeRows(input){
 const rows=(Array.isArray(input)?input:[]).map(r=>({...r,points:Math.max(0,Number(r.points)||0)}));
 rows.sort((a,b)=>b.points-a.points||String(a.pseudo||'').localeCompare(String(b.pseudo||''),'fr',{sensitivity:'base'}));
 let previous=null,currentRank=0;
 rows.forEach((r,index)=>{if(previous===null||r.points!==previous)currentRank=index+1;r.rank=currentRank;previous=r.points});
 return rows;
}
function lbReadCache(period){
 try{const raw=localStorage.getItem(LB_STORAGE+period);if(!raw)return null;const saved=JSON.parse(raw);if(!saved||!Array.isArray(saved.rows)||!Number.isFinite(Number(saved.at)))return null;return {at:Number(saved.at),rows:lbNormalizeRows(saved.rows)}}
 catch(_){return null}
}
function lbWriteCache(period,entry){
 try{localStorage.setItem(LB_STORAGE+period,JSON.stringify(entry))}catch(_){/* Le classement reste utilisable même si le stockage local est plein ou désactivé. */}
}
for(const period of ['week']){const saved=lbReadCache(period);if(saved)LB_CACHE.set(period,saved)}
if(!HOMELB&&LB_CACHE.has('week'))HOMELB=LB_CACHE.get('week');
function leaderboardNetworkMessage(error){
 const message=String(error?.message||error||'');
 if(/failed to fetch|networkerror|load failed|fetch failed|network request failed/i.test(message))return 'Connexion instable : les données enregistrées sont conservées. Réessaie quand Internet sera meilleur.';
 return message||'Impossible de charger le classement. Réessaie dans un instant.';
}
async function leaderboardLoad(period,{force=false}={}){
 const cached=LB_CACHE.get(period);
 if(!force&&cached&&Date.now()-cached.at<LB_CACHE_TTL)return cached.rows;
 if(!supabaseClient) {if(cached)return cached.rows;throw new Error('Classement indisponible hors connexion. Connecte-toi à Internet pour le premier chargement.');}
 if(LB_PENDING.has(period))return LB_PENDING.get(period);
 const request=(async()=>{
  let timer,controller;
  try{
   controller=typeof AbortController!=='undefined'?new AbortController():null;
   let query=supabaseClient.rpc('get_leaderboard',{p_period:'week',p_limit:50});
   if(controller&&typeof query.abortSignal==='function')query=query.abortSignal(controller.signal);
   const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{controller?.abort();reject(new Error('Connexion trop lente. Les dernières données disponibles restent affichées.'))},LB_TIMEOUT)});
   const {data,error}=await Promise.race([query,timeout]);
   if(error)throw error;
   /* Le rang renvoyé par le serveur peut être périmé ou incohérent. Le classement visible est recalculé à partir des points réels, du plus grand au plus petit. */
   const rows=lbNormalizeRows(data||[]);
   const entry={at:Date.now(),rows};LB_CACHE.set(period,entry);lbWriteCache(period,entry);
   if(period==='week')HOMELB=entry;
   return rows;
  }finally{clearTimeout(timer);LB_PENDING.delete(period)}
 })();
 LB_PENDING.set(period,request);return request;
}
function leaderboardView(){
 app.dataset.view='leaderboard';
 const st=lbState;st.period='week';const cached=LB_CACHE.get(st.period);let rows=cached?.rows||null;
 app.innerHTML=`${backBtn()}<h1 class="page-title">Classement</h1>
 <p class="muted" id="lbmsg" role="status" aria-live="polite">${rows?'':'Chargement du classement…'}</p>
 <ol class="lb" id="lblist"></ol>
 <p class="muted lb-foot" id="lbfoot"></p>`;
 const draw=()=>{
  const list=$('#lblist'),foot=$('#lbfoot');if(!list)return;
  if(rows===null){list.innerHTML='<li class="lb-empty">Chargement…</li>';foot.textContent='';return}
  const me=authSession?.user?.id;
  list.innerHTML=rows.length?rows.map((r,ix)=>{const L=levelInfo(r.xp).L,mine=r.user_id===me,rk=Number(r.rank);return `<li class="lb-row r${rk<=3?rk:0}${mine?' me':''}${rk>50?' far':''}"><span class="lb-rank">${rk}</span><button type="button" class="lb-open" data-pf="${ix}" aria-label="Voir le profil de ${esc(r.pseudo)}">${avatarHTML(r.avatar,r.pseudo)}<div class="lb-who"><b>${esc(r.pseudo)}${mine?' <em>(toi)</em>':''}</b><small>Niveau ${L} · ${esc(tierOf(L).name)}</small></div><span class="lb-pts"><b>${fmt(r.points)}</b><small>pts</small></span></button>${authSession&&!mine?`<button type="button" class="lb-report" data-report="${esc(r.user_id)}" data-name="${esc(r.pseudo)}" aria-label="Signaler le pseudo ${esc(r.pseudo)}" title="Signaler ce pseudo">⚑</button>`:''}</li>`}).join(''):'<li class="lb-empty">Personne au classement pour le moment. Joue une partie pour ouvrir le bal !</li>';
  const inList=!!me&&rows.some(r=>r.user_id===me),weekNote=' Le classement repart de zéro chaque lundi (heure de Paris).';
  foot.textContent=!authSession?'Connecte-toi pour apparaître dans le classement.'+weekNote:(PROFILE&&PROFILE.show_in_leaderboard===false)?'Tu as choisi de ne pas apparaître au classement (réglage dans Mon compte, bouton Modifier).':(inList?'':'Tu n’y es pas encore : marque des points pour y entrer.')+weekNote;
 };
 draw();
 const refresh=async(force=false)=>{try{const fresh=await leaderboardLoad(st.period,{force});if(app.dataset.view!=='leaderboard'||lbState.period!==st.period)return;rows=fresh;const msg=$('#lbmsg');if(msg)msg.textContent='';draw()}catch(e){const msg=$('#lbmsg');if(msg)msg.innerHTML=(rows!==null?'Actualisation impossible. Dernières données conservées.':'')+esc(leaderboardNetworkMessage(e))+' <button type="button" class="btn ghost sm" id="lbretry">Réessayer</button>';if(rows===null){const list=$('#lblist');if(list)list.innerHTML='<li class="lb-empty">Classement indisponible pour le moment. Réessaie dès que la connexion revient.</li>';const foot=$('#lbfoot');if(foot)foot.textContent='Aucun classement en cache sur cet appareil.'}}};
 $('#back').onclick=()=>go(home);
 app.onclick=async e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='lbretry'){refresh(true);return}
  if(b.dataset.pf!==undefined){if(rows?.[+b.dataset.pf])playerCard(rows[+b.dataset.pf],st.period);return}
  if(b.dataset.report)await reportPseudo(b.dataset.report,b.dataset.name);
 };
 if(authSession&&!PROFILE)loadProfile().then(draw).catch(()=>{});
 if(!cached||Date.now()-cached.at>=LB_CACHE_TTL)refresh(!cached);
}

function manageLists(){
 app.dataset.view='manage';
 app.innerHTML=`${backBtn()}<h1 class="page-title">Gérer les listes</h1><p class="muted" id="pubmsg" role="status" aria-live="polite">${esc(pubMessage)}</p>${IM.map(x=>`<section class="item"><div class="head"><b>${esc(x.name)}</b><span>${fiches(x.items.length)}</span></div><input data-name="${esc(x.id)}" value="${esc(x.name)}" aria-label="Nom de la liste"><div class="actions"><button class="btn ghost sm" data-rename="${esc(x.id)}">Renommer</button><button class="btn ghost sm" data-export="${esc(x.id)}">Exporter JSON</button>${pubBtn(x)}<button class="btn danger sm" data-delete="${esc(x.id)}">Supprimer</button></div>${x.pubId?'<p class="muted">Publiée dans la communauté.</p>':''}</section>`).join('')||'<p class="muted" style="margin-top:1rem">Aucune liste importée.</p>'}`;
 app.onclick=async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.pub||b.dataset.unpub){b.disabled=true;await publishToggle(b.dataset.pub||b.dataset.unpub,!!b.dataset.pub);IM=await all('imports');manageLists();return}const x=IM.find(v=>v.id===b.dataset.rename||v.id===b.dataset.export||v.id===b.dataset.delete);
  if(b.dataset.rename){x.name=$(`[data-name="${x.id}"]`).value.trim()||x.name;await put('imports',x)}
  if(b.dataset.delete&&await uiDialog({title:'Supprimer cette liste ?',message:x.pubId?'Cette liste sera supprimée de tes listes et retirée de la communauté. Cette action est définitive.':'Cette liste sera définitivement supprimée de tes listes.',confirmText:'Supprimer',danger:true})){if(x.pubId&&supabaseClient&&authSession){try{await supabaseClient.rpc('unpublish_public_game',{p_game_id:x.pubId})}catch(_){}}TOMB.imports[x.id]=Date.now();await put('settings',{key:'tombstones',value:TOMB});await del('imports',x.id);S.ext.delete(x.id);await settingsSave()}
  if(b.dataset.export){const blob=new Blob([JSON.stringify({name:x.name,items:x.items},null,2)],{type:'application/json'}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=x.name+'.json';a.click();URL.revokeObjectURL(u)}
  IM=await all('imports');if(b.id==='back')go(home);else manageLists()};
 $('#back').onclick=()=>go(home)
}
/* Sauvegarde : export / import de toute la progression (points, révisions, historique, listes importées, réglages). */
const BK_STORES=['imports','review','sessions','settings'];
const isNum=v=>typeof v==='number'&&Number.isFinite(v),isStr=v=>typeof v==='string',isObj=v=>v&&typeof v==='object'&&!Array.isArray(v);
function validateBackup(f){
 if(!isObj(f)||f.app!=='amoursan-quiz'||f.version!==1||!isObj(f.data))throw new Error('Ce fichier n’est pas une sauvegarde d’Amoursan’s Quiz.');
 const d=f.data;for(const k of BK_STORES)if(!Array.isArray(d[k]))throw new Error('Sauvegarde incomplète : « '+k+' » manquant.');
 for(const x of d.imports)if(!isObj(x)||!isStr(x.id)||!isStr(x.name)||!Array.isArray(x.items)||!x.items.every(i=>Array.isArray(i)&&isStr(i[0])&&isStr(i[1])))throw new Error('Sauvegarde invalide : une liste importée est corrompue.');
 for(const x of d.review)if(!isObj(x)||!isStr(x.key)||!isStr(x.q)||!isStr(x.a)||!isNum(x.due))throw new Error('Sauvegarde invalide : une fiche de révision est corrompue.');
 for(const x of d.sessions)if(!isObj(x)||!isNum(x.id)||!isNum(x.date)||!isNum(x.score)||!isNum(x.points)||!isNum(x.streak)||!Array.isArray(x.misses))throw new Error('Sauvegarde invalide : une session est corrompue.');
 const st=d.settings.find(x=>x&&x.key==='stats'),pr=d.settings.find(x=>x&&x.key==='prefs');
 if(d.settings.some(x=>!isObj(x)||!['stats','prefs','tombstones'].includes(x.key)))throw new Error('Sauvegarde invalide : réglages inconnus.');
 const tb=d.settings.find(x=>x&&x.key==='tombstones');if(tb&&(!isObj(tb.value)||(tb.value.imports!==undefined&&!isObj(tb.value.imports))))throw new Error('Sauvegarde invalide : suppressions corrompues.');
 if(st&&(!isObj(st.value)||(st.value.xp!==undefined&&(!isNum(st.value.xp)||st.value.xp<0))||(st.value.best!==undefined&&!isNum(st.value.best))))throw new Error('Sauvegarde invalide : points corrompus.');
 if(pr&&!isObj(pr.value))throw new Error('Sauvegarde invalide : préférences corrompues.');
 return d;
}
async function exportBackup(){
 const data={};for(const k of BK_STORES)data[k]=await all(k);
 const blob=new Blob([JSON.stringify({app:'amoursan-quiz',version:1,date:new Date().toISOString(),data})],{type:'application/json'}),u=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=u;a.download='amoursan-quiz-sauvegarde-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);
 return data;
}
/* Remplacement atomique : si une écriture échoue, la transaction est annulée et rien n'est modifié. */
function restoreBackup(d){return new Promise((ok,no)=>{const tx=DB.transaction(BK_STORES,'readwrite');tx.oncomplete=ok;tx.onerror=()=>no(tx.error);tx.onabort=()=>no(tx.error||new Error('Écriture annulée'));for(const k of BK_STORES){const os=tx.objectStore(k);os.clear();for(const x of d[k])os.put(x)}})}
function backupView(){
 app.dataset.view='backup';
 const nImp=IM.length,nRev=REVIEW.length,nSes=SESS.length;
 app.innerHTML=`${backBtn()}<h1 class="page-title">Sauvegarde</h1>
 <section class="item"><p class="muted">Tout est stocké dans ce navigateur. Si tu vides ses données, désinstalles l’appli ou changes de téléphone, ta progression disparaît. Exporte un fichier de temps en temps et garde-le (Drive, WhatsApp à toi-même…).</p>
 <p class="muted">Actuellement : ${fmt(ST.xp||0)} points, ${fmt(nRev)} fiche${nRev>1?'s':''} en révision, ${fmt(nSes)} session${nSes>1?'s':''}, ${fmt(nImp)} liste${nImp>1?'s':''} importée${nImp>1?'s':''}.</p>
 <div class="actions"><button class="btn" id="bkexp">Exporter ma progression</button><button class="btn ghost" id="bkimp">Importer une sauvegarde</button></div>
 <input type="file" id="bkfile" accept="application/json,.json" hidden>
 <p class="muted" id="bkmsg" role="status" aria-live="polite"></p></section>`;
 const msg=t=>{$('#bkmsg').textContent=t};
 $('#back').onclick=()=>go(home);
 $('#bkexp').onclick=async()=>{try{await exportBackup();msg('Fichier exporté. Vérifie qu’il est bien dans tes téléchargements.')}catch(e){msg('Échec de l’export : '+(e.message||e))}};
 $('#bkimp').onclick=()=>$('#bkfile').click();
 $('#bkfile').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  if(file.size>30*1024*1024)return msg('Fichier trop volumineux pour une sauvegarde.');
  let d;try{d=validateBackup(JSON.parse(await file.text()))}catch(err){return msg(err instanceof SyntaxError?'Fichier illisible (JSON invalide).':err.message)}
  const st=d.settings.find(x=>x.key==='stats');
  if(!await uiDialog({title:'Remplacer la progression ?',message:`Le fichier contient ${fmt(st?.value?.xp||0)} points, ${fmt(d.review.length)} fiches en révision et ${fmt(d.imports.length)} liste(s). Ta progression actuelle sera remplacée.`,confirmText:'Remplacer',danger:true}))return;
  try{const stamp=Date.now();d.imports.forEach(x=>{x.restoredAt=stamp});await restoreBackup(d);msg('Sauvegarde restaurée. Rechargement…');setTimeout(()=>location.reload(),600)}catch(err){msg('Échec de la restauration, rien n’a été modifié : '+(err.message||err))}
 };
}
function historyView(){
 app.dataset.view='history';
 app.innerHTML=`${backBtn()}<h1 class="page-title">Historique</h1>${SESS.map(x=>`<section class="session"><p class="when">${new Date(x.date).toLocaleString('fr-FR')}</p><div class="line"><div><b>${x.score}</b><span>bonnes réponses</span></div><div><b>${x.points}</b><span>points</span></div><div><b>${x.streak}</b><span>meilleure série</span></div></div>${x.misses.length?`<details><summary>${x.misses.length} ratée${x.misses.length>1?'s':''}</summary>${x.misses.map(m=>`<p>${esc(m.q)} <b>${esc(pretty(m.a))}</b> <small>${esc(m.reason)}</small></p>`).join('')}</details>`:''}</section>`).join('')||'<p class="muted" style="margin-top:1rem">Aucune session.</p>'}`;
 $('#back').onclick=()=>go(home)
}
async function reviewStart(){const due=REVIEW.filter(x=>x.due<=Date.now()).sort((a,b)=>a.due-b.due||(b.lapses||0)-(a.lapses||0)).slice(0,20);if(!due.length){await uiDialog({title:'Révision',message:'Aucune fiche à réviser pour le moment.',kind:'alert'});return home()}start(due.map(x=>[x.q,x.a,x.src]))}
function go(fn){if(matchMedia('(prefers-reduced-motion:reduce)').matches)return fn();app.classList.add('out');setTimeout(()=>{fn();app.classList.remove('out');app.classList.add('in');setTimeout(()=>app.classList.remove('in'),600)},240)}

/* Migration unique de l'ancien stockage (localStorage) vers IndexedDB. */
async function migrateLegacyData(){
 try{if(!localStorage.getItem('herbier-imports'))return;try{const old=JSON.parse(localStorage.getItem('herbier-imports'))||[];for(const x of old)await put('imports',x)}catch(e){}localStorage.removeItem('herbier-imports')}catch(e){}
}
async function init(){try{DB=await dbOpen();if(supabaseClient){const {data}=await supabaseClient.auth.getSession();authSession=data?.session||null;if(EMAIL_CONFIRMED){try{await supabaseClient.auth.signOut({scope:'local'})}catch(e){}authSession=null;PROFILE=null;authMode='signin';authMessage='Adresse e-mail confirmée ✓ Connecte-toi avec ton e-mail et ton mot de passe.';authKind='ok';try{history.replaceState(null,'',location.pathname)}catch(e){}}supabaseClient.auth.onAuthStateChange((event,session)=>{authSession=session;HOMELB=null;if(!session||(PROFILE&&PROFILE.user_id!==session.user?.id))PROFILE=null;if(event==='PASSWORD_RECOVERY'){authMode='recovery';authView();return}if(app.dataset.view==='home')home()})}await migrateLegacyData();IM=await all('imports');const stats=await new Promise(ok=>{const r=DB.transaction('settings').objectStore('settings').get('stats');r.onsuccess=()=>ok(r.result?.value||{});r.onerror=()=>ok({})});ST=stats;if(!Object.keys(ST).length&&localStorage.getItem('herbier-stats')){try{ST=JSON.parse(localStorage.getItem('herbier-stats'))||{};await saveSt();localStorage.removeItem('herbier-stats')}catch(e){}}const prefs=await new Promise(ok=>{const r=DB.transaction('settings').objectStore('settings').get('prefs');r.onsuccess=()=>ok(r.result?.value);r.onerror=()=>ok(null)});if(prefs){S.tomes=new Set(prefs.tomes||[]);S.ext=new Set((prefs.ext||[]).filter(id=>IM.some(x=>x.id===id)));S.n=prefs.n||20;S.chrono=prefs.chrono??30}TOMB=(await all('settings')).find(x=>x.key==='tombstones')?.value||{imports:{}};if(!TOMB.imports)TOMB.imports={};REVIEW=await all('review');SESS=(await all('sessions')).sort((a,b)=>b.date-a.date);authMode==='recovery'||EMAIL_CONFIRMED?authView():home();if(authSession)startupSync();if(authMode!=='recovery'&&typeof duelBoot==='function')duelBoot()}catch(e){app.innerHTML='<p class="err">IndexedDB est indisponible dans ce navigateur.</p>'}}
/* Synchronisation automatique : au retour d'Internet, quand l'appli revient au premier plan, puis toutes les 2 minutes.
   Jamais pendant une partie. Hors connexion, rien ne se passe et tout reste en local. */
function syncLabel(){
 if(!navigator.onLine)return 'Hors connexion : synchronisation dès le retour d’Internet';
 if(lastSyncAt)return 'Synchronisé à '+new Date(lastSyncAt).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
 return 'Synchronisation automatique activée';
}
/* Synchro du démarrage : l'accueil est déjà affiché avec les données locales, on le redessine seulement si la synchro a changé quelque chose. */
async function startupSync(){
 const sig=()=>[ST.xp,ST.best,[...S.tomes].join(),S.n,S.chrono,IM.length,REVIEW.length,PROFILE?.pseudo].join('|');
 const before=sig(),r=await syncAccountData();
 if(!r.ok){console.warn('Données conservées localement, synchronisation à relancer.');return}
 if(app.dataset.view==='home'&&sig()!==before)home();
}
async function autoSync(){
 if(!authSession||!navigator.onLine||!supabaseClient||document.hidden)return;
 const view=app.dataset.view;if(view==='game')return;
 const xpBefore=ST.xp||0,r=await syncAccountData();
 if(app.dataset.view==='account'){const el=$('#sync-status span');if(el)el.textContent=r.ok?syncLabel():'Synchronisation à relancer : nouvelle tentative automatique bientôt'}
 else if(r.ok&&app.dataset.view==='home'&&(ST.xp||0)!==xpBefore)home();
}
window.addEventListener('online',()=>autoSync());
window.addEventListener('offline',()=>{const el=$('#sync-status span');if(el)el.textContent=syncLabel()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)autoSync()});
setInterval(()=>autoSync(),120000);
init();

/* Inclinaison 3D : souris sur ordinateur, gyroscope sur téléphone. Désactivée avec prefers-reduced-motion. */
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){const tl={r:0,x:0,y:0};function setTilt(x,y){tl.x=x;tl.y=y;if(tl.r)return;tl.r=requestAnimationFrame(()=>{tl.r=0;document.documentElement.style.setProperty('--rx',(-tl.y*5).toFixed(1)+'deg');document.documentElement.style.setProperty('--px',tl.x.toFixed(3));document.documentElement.style.setProperty('--py',tl.y.toFixed(3));document.documentElement.style.setProperty('--ry',(tl.x*7).toFixed(1)+'deg')})}addEventListener('pointermove',e=>setTilt(e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1));addEventListener('deviceorientation',e=>{if(e.gamma==null)return;setTilt(Math.max(-1,Math.min(1,e.gamma/30)),Math.max(-1,Math.min(1,((e.beta||45)-45)/30)))});let requested=false;app.addEventListener('click',async e=>{if(!requested&&e.target.closest('#go')){requested=true;try{if(typeof DeviceOrientationEvent!=='undefined'&&DeviceOrientationEvent.requestPermission)await DeviceOrientationEvent.requestPermission()}catch(e){}}})}else{document.documentElement.style.setProperty('--rx','0deg');document.documentElement.style.setProperty('--ry','0deg')}
/* Au retour dans l’appli, une question dont le temps est écoulé est clôturée tout de suite. */
document.addEventListener('visibilitychange',()=>{if(document.hidden||!G||G.done||G.t0==null||app.dataset.view!=='game')return;const CH=G.chrono??S.chrono;if(CH&&Date.now()-G.t0>=CH*1000){const i=$('#a');if($('#timeannounce'))$('#timeannounce').textContent='Temps écoulé';verdict(i?i.value:'',false,true)}});
