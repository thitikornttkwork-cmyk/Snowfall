"use strict";
// All data stays on device. Stable per-word identity across overlapping categories.
const LEARN_KEY='snowfall-learning-v1';
const dayID=(date=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
const wordKey=v=>v.word.toLowerCase();
const READY=VOCAB_UNIQUE.filter(v=>v.studyReady&&v.pos&&v.thai&&v.definition&&v.sentence&&v.exampleThai);
const LEX_KEYS=new Set(VOCAB_UNIQUE.map(wordKey));
const validKey=k=>typeof k==='string'&&LEX_KEYS.has(k);
function sanitizeProgress(raw){
 const p={goal:20,records:Object.create(null),favorites:[],days:Object.create(null),dailyScores:Object.create(null)};
 if(!raw||typeof raw!=='object')return p;
 if([10,20,30,50,100].includes(Number(raw.goal)))p.goal=Number(raw.goal);
 for(const [k,v] of Object.entries(raw.records||{})){if(!validKey(k)||!v||typeof v!=='object')continue;p.records[k]={box:Math.max(0,Math.min(5,Math.floor(Number(v.box)||0))),due:Math.max(0,Math.min(Date.now()+365*86400000,Number(v.due)||0)),seen:Math.max(0,Math.min(100000,Math.floor(Number(v.seen)||0))),correct:Math.max(0,Math.min(100000,Math.floor(Number(v.correct)||0))),last:Math.max(0,Math.min(Date.now(),Number(v.last)||0))}}
 p.favorites=[...new Set((Array.isArray(raw.favorites)?raw.favorites:[]).filter(validKey))];
 for(const [d,a] of Object.entries(raw.days||{}).slice(-366)){if(/^\d{4}-\d{2}-\d{2}$/.test(d)&&Array.isArray(a))p.days[d]=[...new Set(a.filter(validKey))]}
 for(const [d,x] of Object.entries(raw.dailyScores||{}).slice(-366)){if(/^\d{4}-\d{2}-\d{2}$/.test(d)&&x&&typeof x==='object')p.dailyScores[d]={score:Math.max(0,Math.min(1000000,Number(x.score)||0)),correct:Math.max(0,Math.min(20,Number(x.correct)||0))}}
 return p;
}
let learning;try{learning=sanitizeProgress(JSON.parse(localStorage.getItem(LEARN_KEY)||'{}'))}catch{learning=sanitizeProgress({})}
function saveLearning(){try{localStorage.setItem(LEARN_KEY,JSON.stringify(learning))}catch{}}
function dueWord(v){let r=learning.records[wordKey(v)];return !!r&&r.due<=Date.now()}
function mastered(v){return (learning.records[wordKey(v)]?.box||0)>=4}
function favorite(v){return learning.favorites.includes(wordKey(v))}
function toggleFavorite(v){let k=wordKey(v);learning.favorites=favorite(v)?learning.favorites.filter(x=>x!==k):[...learning.favorites,k];saveLearning()}
function recordWord(v,correct){let k=wordKey(v),now=Date.now(),old=learning.records[k]||{box:0,due:0,seen:0,correct:0,last:0};
 // repeated arcade guesses on the same day cannot advance the spaced repetition box early
 let box=correct?(old.seen&&old.due>now?old.box:Math.min(5,old.box+1)):0;
 let interval=[0,1,3,7,14,30][box];
 learning.records[k]={box,due:correct&&old.seen&&old.due>now?old.due:now+(correct?interval*86400000:600000),seen:old.seen+1,correct:old.correct+(correct?1:0),last:now};
 let d=dayID();learning.days[d]??=[];if(!learning.days[d].includes(k))learning.days[d].push(k);saveLearning();
}
function setDailyGoal(n){learning.goal=[10,20,30,50,100].includes(Number(n))?Number(n):20;saveLearning()}
function dailyWords(date=dayID()){let hash=2166136261;for(let c of date){hash=(hash^c.charCodeAt(0))>>>0;hash=Math.imul(hash,16777619)>>>0}const rng=()=>{hash^=hash<<13;hash^=hash>>>17;hash^=hash<<5;return (hash>>>0)/4294967296};let a=[...READY];for(let i=a.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,20)}
let reviewQueue=[],reviewAt=0,revealed=false,reviewType='';
function lessonFilter(v,filter){return filter==='ready'?!!v.studyReady:filter==='favorite'?favorite(v):filter==='due'?dueWord(v):filter==='mastered'?mastered(v):true}
function learnSummary(){
 let r=Object.values(learning.records),today=learning.days[dayID()]?.length||0;
 return {seen:r.filter(x=>x.seen).length,mastered:r.filter(x=>x.box>=4).length,due:r.filter(x=>x.due<=Date.now()).length,today};
}
