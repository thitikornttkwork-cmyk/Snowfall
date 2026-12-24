"use strict";
const $=id=>document.getElementById(id);
const modes=[
["translation","Translation","เลือกคำแปลภาษาไทยจากศัพท์อังกฤษ"],
["pairs","True or False","แตะคู่ศัพท์และคำแปลที่ตรงกันเท่านั้น"],
["listening","Listening","ฟังเสียงอ่าน แล้วเลือกคำศัพท์ที่ได้ยิน"],
["spelling","Spelling","เลือกคำที่สะกดถูกต้อง"],
["synonym","Synonyms","เลือกคำที่มีความหมายใกล้เคียง"],
["antonym","Antonyms","เลือกคำที่มีความหมายตรงข้าม"],
["sentence","Sentence Completion","เติมคำที่ขาดหายในประโยค"],
["definition","English Only","อ่านศัพท์อังกฤษ แล้วเลือกความหมายภาษาอังกฤษ"],
["typing","Typing","พิมพ์คำภาษาอังกฤษจากคำแปลก่อนตกถึงพื้น"],
["mixed","Blizzard","สุ่มโจทย์จากโหมดที่เล่นได้"]
];
const FALL_SPEED=Object.freeze({easy:12,normal:19,hard:27,blizzard:38});
const capitalizeSentence=s=>String(s||'').trim().replace(/^([“"'(]*)([a-z])/,(_,p,c)=>p+c.toUpperCase());
const renderExample=v=>capitalizeSentence((v.sentence||'').replace(/___/g,v.word));
const wordLabel=v=>v.word+(v.pos?" ("+v.pos+")":"");
const label=m=>modes.find(x=>x[0]===m)?.[1]||m;
const categories=["All Vocabulary",...Object.keys(BANKS)];
const subtitles=["ทุกหมวด","ระดับพื้นฐาน","ระดับกลาง–สูง","ธุรกิจ","วิชาการ","เตรียมสอบ","กริยาวลี","สำนวน","วลีในชีวิตจริง"];
let category=categories[0],difficulty='normal',muted=false;
let log=[],errors={};
try{log=JSON.parse(localStorage.getItem('snowfall-log-v1')||'[]');errors=JSON.parse(localStorage.getItem('snowfall-errors-v1')||'{}');muted=localStorage.getItem('snowfall-muted')==='true'}catch{}
for(const [oldId,n] of Object.entries(errors)){if(oldId.startsWith('Oxford 3000:')||oldId.startsWith('Oxford 5000:')){let id=oldId.replace('Oxford','Core');errors[id]=(errors[id]||0)+n;delete errors[oldId]}}
const save=()=>{try{localStorage.setItem('snowfall-log-v1',JSON.stringify(log));localStorage.setItem('snowfall-errors-v1',JSON.stringify(errors));localStorage.setItem('snowfall-muted',String(muted))}catch{}};
const shuffle=arr=>{let a=[...arr];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pool=cat=>cat===categories[0]?VOCAB_UNIQUE:VOCAB.filter(v=>v.category===cat);
const eligible=(arr,mode)=>arr.filter(v=>mode==='synonym'?!!v.syn:mode==='antonym'?!!v.ant:mode==='sentence'?!!v.sentence:mode==='definition'?!!v.definition&&v.definition.length<=220:mode==='spelling'?v.word.length>=3: true);
const fmt=seconds=>[Math.floor(seconds/60),Math.floor(seconds%60)].map(z=>String(z).padStart(2,'0')).join(':');
const clean=s=>s.trim().toLowerCase().replace(/\s+/g,' ').replace(/[.!?]+$/,'').replace(/[’‘]/g,"'");
const elem=(tag,text,cls)=>{let e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
// Audio controls are persisted separately; spoken prompts use the device's English voice.
const audioPrefs={music:true,effects:true,voice:true,musicVolume:.18,effectsVolume:.38,voiceVolume:.95};
try{Object.assign(audioPrefs,JSON.parse(localStorage.getItem('snowfall-audio-v4')||'{}'))}catch{}
for(const k of ['musicVolume','effectsVolume','voiceVolume'])audioPrefs[k]=Math.max(0,Math.min(1,Number(audioPrefs[k])||0));
const bgm=new Audio('winter-theme.mp3?v=4'),tapAudio=new Audio('snow-tap.mp3?v=4');
bgm.loop=true;bgm.preload='auto';tapAudio.preload='auto';
let audioReady=false,speechToken=0,currentUtterance=null,speechBusyUntil=0;
const synth=window.speechSynthesis;
let englishVoices=[];
function refreshVoices(){if(synth)englishVoices=synth.getVoices().filter(v=>/^en(?:[-_]|$)/i.test(v.lang))}
refreshVoices();if(synth)synth.addEventListener('voiceschanged',refreshVoices);
function stopSpeech(){speechToken++;currentUtterance=null;speechBusyUntil=0;if(synth&&(synth.speaking||synth.pending)){try{synth.cancel()}catch{}}}
function pronounce(text,manual=false,attempt=0,token=null){
 if(!synth||!String(text||'').trim()||muted||!audioPrefs.voice||audioPrefs.voiceVolume===0)return;
 if(token===null){stopSpeech();token=speechToken}
 const spoken=String(text).replace(/___/g,' ').replace(/\s+/g,' ').trim();
 if(!spoken)return;
 try{
  synth.resume();refreshVoices();
  const u=new SpeechSynthesisUtterance(spoken);currentUtterance=u;
  u.lang='en-US';u.rate=.95;u.volume=audioPrefs.voiceVolume;u.pitch=1;
  const voice=englishVoices.find(v=>/^en[-_]US$/i.test(v.lang)&&/natural|premium|enhanced|google/i.test(v.name))||englishVoices.find(v=>/^en[-_]US$/i.test(v.lang))||englishVoices[0];
  if(voice&&attempt===0){u.voice=voice;u.lang=voice.lang}
  speechBusyUntil=performance.now()+Math.min(4500,Math.max(1100,spoken.length*75));
  let started=false;u.onstart=()=>{started=true;if(token===speechToken) speechBusyUntil=performance.now()+Math.min(4500,Math.max(1100,spoken.length*75))};
  u.onend=()=>{if(token===speechToken){currentUtterance=null;speechBusyUntil=0}};
  u.onerror=e=>{if(token!==speechToken)return;currentUtterance=null;speechBusyUntil=0;
   if(attempt===0&&!['canceled','interrupted','not-allowed'].includes(e.error))setTimeout(()=>{if(token===speechToken)pronounce(spoken,manual,1,token)},90)
  };
  synth.speak(u);
  if(attempt===0)setTimeout(()=>{if(token===speechToken&&currentUtterance===u&&!started){try{synth.cancel()}catch{};if(token===speechToken)pronounce(spoken,manual,1,token)}},1600);
 }catch{speechBusyUntil=0}
}
function say(text,force=false){pronounce(text,force)}
function syncAudio(){
 bgm.volume=audioPrefs.musicVolume;tapAudio.volume=audioPrefs.effectsVolume;
 if(audioReady&&!document.hidden&&!muted&&audioPrefs.music&&audioPrefs.musicVolume>0)bgm.play().catch(()=>{});else bgm.pause();
 if(muted||!audioPrefs.voice||audioPrefs.voiceVolume===0)stopSpeech();
}
function unlockAudio(){audioReady=true;syncAudio()}
function playTap(){if(!audioReady||muted||!audioPrefs.effects||audioPrefs.effectsVolume===0)return;try{tapAudio.currentTime=0;tapAudio.play().catch(()=>{})}catch{}}
function soundState(){
 $('soundToggle').textContent=muted?'🔇':'🔊';$('soundToggle').setAttribute('aria-pressed',String(!muted));
 for(const k of ['music','effects','voice']){$('audio-'+k).checked=!!audioPrefs[k];$('vol-'+k).value=Math.round(audioPrefs[k+'Volume']*100);$('val-'+k).textContent=$('vol-'+k).value+'%'}
}
function saveAudio(){try{localStorage.setItem('snowfall-audio-v4',JSON.stringify(audioPrefs))}catch{}save()}
soundState();
$('soundToggle').onclick=()=>{muted=!muted;unlockAudio();soundState();saveAudio()};
$('audioSettings').onclick=()=>{$('audioPanel').classList.toggle('hidden');$('audioSettings').setAttribute('aria-expanded',String(!$('audioPanel').classList.contains('hidden')))};
$('audioClose').onclick=()=>{$('audioPanel').classList.add('hidden');$('audioSettings').setAttribute('aria-expanded','false')};
for(const k of ['music','effects','voice']){
 $('audio-'+k).onchange=e=>{audioPrefs[k]=e.target.checked;unlockAudio();soundState();saveAudio()};
 $('vol-'+k).oninput=e=>{audioPrefs[k+'Volume']=Number(e.target.value)/100;unlockAudio();soundState();saveAudio()};
}
document.addEventListener('pointerdown',()=>{if(!audioReady)unlockAudio()},{once:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){bgm.pause();stopSpeech()}else syncAudio()});
function menuSetup(){const c=$('categories');c.replaceChildren();categories.forEach((cat,i)=>{let b=elem('button',cat,'category'+(cat===category?' picked':''));b.append(elem('span',subtitles[i]+' · '+pool(cat).length));b.onclick=()=>{category=cat;menuSetup()};b.setAttribute('aria-pressed',String(cat===category));c.append(b)});$('selectedCount').textContent=pool(category).length+' รายการ';const select=$('gameMode'),prev=select.value;select.replaceChildren();for(const [key,title] of modes){let opt=elem('option',title);opt.value=key;opt.disabled=eligible(pool(category),key).length===0;select.append(opt)}if([...select.options].some(o=>o.value===prev&&!o.disabled))select.value=prev;modeHint();$('totalCount').textContent=VOCAB_UNIQUE.length.toLocaleString();$('heroBest').textContent=Math.max(0,...log.map(x=>x.score)).toLocaleString()}
function modeHint(){let m=$('gameMode').value,n=eligible(pool(category),m).length;let r=$('rules').value;let count=eligible((category===categories[0]?VOCAB:pool(category)).filter(v=>errors[v.id]),m).length;$('modeHint').textContent=(modes.find(x=>x[0]===m)?.[2]||'')+' · '+n+' คำที่ใช้ได้'+(r==='review'?' · คำที่พลาด '+count+' คำ':'');$('start').disabled= r==='review'&&count===0}
$('gameMode').onchange=modeHint;$('rules').onchange=modeHint;
$('difficulty').onclick=e=>{let b=e.target.closest('button');if(!b)return;difficulty=b.dataset.difficulty;for(let k of $('difficulty').children){k.classList.toggle('picked',k===b);k.setAttribute('aria-pressed',String(k===b))}};
let view='menu';function show(id){view=id;document.querySelectorAll('.view').forEach(v=>v.classList.toggle('hidden',v.id!==id));document.querySelectorAll('.navbtn').forEach(b=>b.classList.toggle('active',b.dataset.view===id));if(id==='menu')menuSetup();if(id==='study')renderStudy();if(id==='stats')renderStats();window.scrollTo(0,0)}
document.querySelectorAll('.navbtn').forEach(b=>b.onclick=()=>navigate(b.dataset.view));$('homeLink').onclick=e=>{e.preventDefault();navigate('menu')};
function navigate(id){if(view==='game'&&game?.phase!=='over'){if(!confirm('จบเกมรอบนี้และบันทึกคะแนน?'))return;endGame('จบรอบด้วยตนเอง',false)}show(id)}
let game=null,frame=0,feedbackTimer=0;
function makeGame(){unlockAudio();stopSpeech();const mode=$('gameMode').value,rules=$('rules').value;let list=pool(category);if(rules==='review'&&category===categories[0])list=VOCAB.filter(v=>errors[v.id]);else if(rules==='review')list=list.filter(v=>errors[v.id]);list=eligible(list,mode);if(!list.length)return;cancelAnimationFrame(frame);game={category,difficulty,mode,rules,list,deck:shuffle(list),phase:'playing',elapsed:0,score:0,combo:0,bestCombo:0,correct:0,misses:0,maxLives:rules==='hearts'?3:rules==='endless'?5:1,cards:[],round:null,last:performance.now(),gap:0,lastId:null};$('overlay').classList.add('hidden');$('pause').disabled=false;$('pause').textContent='Ⅱ พัก';$('feedback').style.opacity=0;show('game');$('sessionInfo').textContent=category+' · '+label(mode)+' · '+difficulty;renderHud();nextRound();frame=requestAnimationFrame(tick)}
$('start').onclick=makeGame;
function drawWord(){if(!game.deck.length)game.deck=shuffle(game.list);let v=game.deck.pop();if(v.id===game.lastId&&game.deck.length){game.deck.unshift(v);v=game.deck.pop()}game.lastId=v.id;return v}
function spellingVariants(word){let out=new Set();let s=word.toLowerCase();for(let i=0;i<s.length&&out.size<10;i++){if(!/[a-z]/.test(s[i]))continue;out.add(s.slice(0,i)+s[i]+s.slice(i));if(s.length>3)out.add(s.slice(0,i)+s.slice(i+1));if(/[a-z]/.test(s[i+1]||''))out.add(s.slice(0,i)+s[i+1]+s[i]+s.slice(i+2))}out.delete(s);const dictionary=new Set(VOCAB.map(x=>x.word));return shuffle([...out].filter(s=>!dictionary.has(s)))}
function makeQuestion(v,mode){let others=shuffle(pool(game.category).filter(w=>w.word.toLowerCase()!==v.word.toLowerCase()&&w.thai!==v.thai&&!(w.thai.length>3&&v.thai.length>3&&(w.thai.includes(v.thai)||v.thai.includes(w.thai)))));let q={v,mode,prompt:'',choices:[],answer:v.word};let correct={main:v.word,sub:'',correct:true,spoken:v.word};
switch(mode){
case 'pairs':q.prompt='แตะคู่คำศัพท์ที่แปลถูกต้อง';correct.sub=v.thai;break;
case 'listening':q.prompt='ฟังเสียง แล้วเลือกคำที่ได้ยิน';break;
case 'spelling':q.prompt=v.thai+' · สะกดให้ถูก';break;
case 'synonym':q.prompt='ความหมายใกล้เคียงกับ '+v.word;correct.main=v.syn;correct.spoken=v.syn;q.answer=v.syn;break;
case 'antonym':q.prompt='ความหมายตรงข้ามกับ '+v.word;correct.main=v.ant;correct.spoken=v.ant;q.answer=v.ant;break;
case 'sentence':q.prompt=capitalizeSentence(v.sentence);break;
case 'definition':q.prompt=wordLabel(v);correct.main=v.definition;q.answer=v.definition;q.example=v.sentence;break;
case 'typing':q.prompt='พิมพ์คำศัพท์ที่มีความหมายนี้';correct.main=v.thai;correct.sub='TYPE IN ENGLISH';break;
default:q.prompt=wordLabel(v);correct.main=v.thai;q.answer=v.thai;q.example=v.sentence}
if(mode==='typing'){q.choices=[correct];return q}
let need=game.difficulty==='easy'?2:game.difficulty==='normal'?3:4;if(mode==='definition'&&innerWidth<720)need=2;let wrong=[];
if(mode==='spelling'){wrong=spellingVariants(v.word).map(w=>({main:w,sub:'',correct:false,spoken:w}))}
else if(mode==='pairs'){const selectedWords=new Set([v.word]);for(let w of others){if(selectedWords.has(w.word))continue;selectedWords.add(w.word);let bad=others.find(z=>z.thai!==w.thai&&z.word!==w.word);if(bad)wrong.push({main:w.word,sub:bad.thai,correct:false,spoken:w.word})}}
else{let seen=new Set([clean(correct.main),clean(v.word)]);const meaningMode=mode==='translation'||mode==='definition';const parts=x=>new Set(clean(x).split(/[,;，/]+/).map(x=>x.trim()).filter(Boolean));const shares=(a,b)=>[...parts(a)].some(x=>parts(b).has(x));if(meaningMode)others.sort((a,b)=>Number(b.pos===v.pos)-Number(a.pos===v.pos));for(let w of others){let main=mode==='translation'?w.thai:mode==='definition'?w.definition:w.word;if(!main||(mode==='definition'&&main.length>220)||(mode==='translation'&&main.length>100)||seen.has(clean(main))||w.word===v.syn||w.word===v.ant||w.syn===v.word||shares(v.thai,w.thai)||meaningMode&&shares(correct.main,main))continue;let ca=clean(correct.main),cb=clean(main);if(meaningMode&&Math.min(ca.length,cb.length)>3&&(ca.includes(cb)||cb.includes(ca)))continue;seen.add(clean(main));wrong.push({main,sub:'',correct:false,spoken:w.word});if(wrong.length>=need-1)break}}
q.choices=shuffle([correct,...wrong.slice(0,need-1)]);return q}
function clearCards(){for(let c of game.cards)c.el.remove();game.cards=[]}
function nextRound(){if(!game||game.phase!=='playing')return;clearCards();const v=drawWord();let m=game.mode;if(m==='mixed'){let possible=modes.map(x=>x[0]).filter(x=>x!=='mixed'&&eligible([v],x).length);m=shuffle(possible)[0]}game.round=makeQuestion(v,m);let q=game.round;$('questionType').textContent=label(m).toUpperCase();$('prompt').textContent=q.prompt;const ex=$('questionExample');ex.textContent=q.example?renderExample(v):'';ex.hidden=!ex.textContent;$('listenAgain').classList.remove('hidden');$('typing').classList.toggle('hidden',m!=='typing');$('typeAnswer').value='';say(v.word);
const zone=$('fallZone');q.choices.forEach((choice,i)=>{let el=elem('button',null,'fall-card');el.append(elem('span',String(i+1),'key'),elem('span',choice.main));if(choice.sub)el.append(elem('small',choice.sub));el.setAttribute('aria-label',choice.main+(choice.sub?' '+choice.sub:''));el.onclick=()=>{if(m!=='typing')choose(i)};if(m==='typing')el.disabled=true;zone.append(el);game.cards.push({el,choice,y:0,index:i})});layoutCards(true);game.gap=0}
function layoutCards(reset=false){if(!game?.cards.length)return;let z=$('fallZone'),width=z.clientWidth,n=game.cards.length,cols=n===1?1:width<720?2:n,space=9,slot=width/cols;for(let c of game.cards){let col=c.index%cols,row=Math.floor(c.index/cols);let cardWidth=Math.min(n===1?350:310,slot-space*2);c.el.style.width=cardWidth+'px';c.el.style.left=(col*slot+(slot-cardWidth)/2)+'px';if(reset)c.y=row*120+7;c.el.style.transform='translateY('+c.y+'px)'}}
window.addEventListener('resize',()=>{if(view==='game'&&game)layoutCards()});
$('listenAgain').onclick=()=>game?.round&&say(game.round.v.word,true);
function tick(now){if(!game||game.phase==='over')return;let dt=Math.min(.1,Math.max(0,(now-game.last)/1000));game.last=now;if(game.phase==='playing'){game.elapsed+=dt;if(game.rules==='time'&&game.elapsed>=180){game.elapsed=180;endGame('ครบเวลา 3 นาที',true);return}if(game.gap>0){game.gap-=dt;if(game.gap<=0){if(speechBusyUntil>performance.now())game.gap=.08;else nextRound()}}else if(game.cards.length){const speed=FALL_SPEED[game.difficulty];let h=$('fallZone').clientHeight;for(const card of game.cards){card.y+=dt*speed;card.el.style.transform='translateY('+card.y+'px)'}let correct=game.cards.find(c=>c.choice.correct);if(correct&&correct.y+correct.el.offsetHeight>=h-7){miss('คำตอบตกถึงพื้น')}}renderHud()}if(game.phase!=='over')frame=requestAnimationFrame(tick)}
function renderHud(){$('score').textContent=game.score.toLocaleString();$('clock').textContent=fmt(game.rules==='time'?Math.max(0,180-game.elapsed):game.elapsed);$('combo').textContent='×'+game.combo;$('lifeLabel').textContent=game.rules==='zen'||game.rules==='time'||game.rules==='review'?'พลาด':'ชีวิต';$('lives').textContent=game.rules==='zen'||game.rules==='time'||game.rules==='review'?game.misses:'♥'.repeat(Math.max(0,game.maxLives-game.misses))||'—'}
function sparkle(el){const z=$('fallZone'),zr=z.getBoundingClientRect(),r=el.getBoundingClientRect();for(let i=0;i<18;i++){let p=elem('i',null,'particle');p.style.left=(r.left-zr.left+r.width/2)+'px';p.style.top=(r.top-zr.top+r.height/2)+'px';let a=Math.random()*Math.PI*2,d=45+Math.random()*90;p.style.setProperty('--dx',Math.cos(a)*d+'px');p.style.setProperty('--dy',Math.sin(a)*d+'px');z.append(p);setTimeout(()=>p.remove(),600)}}
function feedback(t){clearTimeout(feedbackTimer);$('feedback').textContent=t;$('feedback').style.opacity=1;feedbackTimer=setTimeout(()=>$('feedback').style.opacity=0,1000)}
function choose(i){if(!game||game.phase!=='playing'||game.gap>0)return;let c=game.cards[i];if(!c)return;playTap();if(c.choice.correct)hit(c);else miss('เลือกคำตอบผิด')}
function typeAnswer(){if(!game||game.phase!=='playing'||game.gap>0||game.round.mode!=='typing')return;let s=clean($('typeAnswer').value);if(!s)return;playTap();if(s===clean(game.round.answer))hit(game.cards[0]);else miss('สะกดคำไม่ถูก')}
$('submitType').onclick=typeAnswer;$('typeAnswer').addEventListener('keydown',e=>{if(e.key==='Enter')typeAnswer()});
function hit(c){game.correct++;game.combo++;game.bestCombo=Math.max(game.bestCombo,game.combo);let points=100+Math.min(100,(game.combo-1)*10);game.score+=points;if(game.rules==='review'&&errors[game.round.v.id]){delete errors[game.round.v.id];save()}sparkle(c.el);c.el.classList.add('correct');for(let other of game.cards)if(other!==c)other.el.remove();game.gap=.7;feedback('+'+points+' ❄ · '+game.round.v.word+' — '+game.round.v.thai);renderHud()}
function miss(reason){if(!game||game.phase!=='playing'||game.gap>0)return;game.misses++;game.combo=0;let v=game.round.v;errors[v.id]=(errors[v.id]||0)+1;game.lastMiss={v,answer:game.round.answer};save();if(!['time','zen','review'].includes(game.rules)&&game.misses>=game.maxLives){endGame(reason,false)}else{clearCards();game.gap=1.25;feedback('คำตอบ: '+wordLabel(v)+' — '+game.round.answer);renderHud()}}
function endGame(reason,complete){if(!game||game.phase==='over')return;game.phase='over';stopSpeech();cancelAnimationFrame(frame);clearCards();$('pause').disabled=true;let rec={date:new Date().toISOString(),category:game.category,mode:game.mode,difficulty:game.difficulty,rules:game.rules,score:game.score,time:Math.floor(game.elapsed),correct:game.correct,misses:game.misses,combo:game.bestCombo};log.unshift(rec);log=log.slice(0,200);save();const r=$('result');r.replaceChildren(elem('div','❄','flake'),elem('h2',complete?'TIME COMPLETE':'GAME OVER'),elem('p',reason));let grid=elem('div',null,'result-grid');for(let [k,val] of [['คะแนน',game.score.toLocaleString()],['เวลาที่รอด',fmt(game.elapsed)],['ตอบถูก',game.correct+' คำ'],['Combo สูงสุด','×'+game.bestCombo]]){let x=elem('div');x.append(elem('strong',String(val)),elem('span',k));grid.append(x)}r.append(grid);if(game.lastMiss){r.append(elem('p','คำตอบที่พลาด: '+wordLabel(game.lastMiss.v)+' — '+game.lastMiss.v.thai));if(game.lastMiss.v.sentence)r.append(elem('p',renderExample(game.lastMiss.v),'definition'));let hear=elem('button','🔊 ฟังคำตอบ','secondary');hear.onclick=()=>say(game.lastMiss.v.word,true);r.append(hear)}let again=elem('button','เล่นอีกครั้ง','primary');again.onclick=makeGame;let back=elem('button','กลับเมนู','secondary');back.onclick=()=>show('menu');r.append(again,back);$('overlay').classList.remove('hidden');renderHud()}
function togglePause(){if(!game||game.phase==='over')return;if(game.phase==='paused'){game.phase='playing';game.last=performance.now();$('overlay').classList.add('hidden');$('pause').textContent='Ⅱ พัก';if(game.gap<=0&&game.round)say(game.round.v.word);return}game.phase='paused';stopSpeech();$('pause').textContent='▶ เล่นต่อ';let r=$('result');r.replaceChildren(elem('h2','PAUSED'),elem('p','พักหายใจสักครู่ หิมะจะรอคุณ'));let b=elem('button','เล่นต่อ','primary');b.onclick=togglePause;let q=elem('button','จบรอบ','secondary');q.onclick=()=>endGame('จบรอบด้วยตนเอง',false);r.append(b,q);$('overlay').classList.remove('hidden')}
$('pause').onclick=togglePause;$('quit').onclick=()=>navigate('menu');
document.addEventListener('keydown',e=>{if(view!=='game'||e.target.matches('input,select,textarea')||!$('audioPanel').classList.contains('hidden'))return;if(e.key==='Escape'){togglePause();return}if(/^[1-4]$/.test(e.key)&&game?.round?.mode!=='typing')choose(Number(e.key)-1)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&view==='game'&&game?.phase==='playing')togglePause()});
let studyIndex=0,studyArray=[],studyPage=0;const PAGE_SIZE=100;
for(let c of categories){let o=elem('option',c);o.value=c;$('studyCat').append(o)}
function renderStudy(reset=false){let input=clean($('studySearch').value);studyArray=pool($('studyCat').value||categories[0]).filter(v=>!input||v.word.toLowerCase().includes(input)||v.thai.includes(input));if(reset){studyIndex=0;studyPage=0}if(studyIndex>=studyArray.length)studyIndex=0;let v=studyArray[studyIndex],flash=$('flash');flash.replaceChildren();$('prevWord').disabled=!v||studyIndex===0;$('nextWord').disabled=!v||studyIndex===studyArray.length-1;$('studyPosition').textContent=studyArray.length?studyIndex+1+' / '+studyArray.length:'0 คำ';if(v){flash.append(elem('span',v.category,'kicker'),elem('h2',wordLabel(v)),elem('p',v.thai),elem('p',v.definition||'ยังไม่มีความหมายภาษาอังกฤษที่ตรงกัน','definition'));let b=elem('button','🔊 ฟังคำศัพท์','secondary');b.onclick=()=>say(v.word,true);flash.append(b);if(v.sentence){let sentence=renderExample(v);let s=elem('button',sentence+' 🔊','textbutton');s.onclick=()=>say(sentence,true);flash.append(s)}else flash.append(elem('p','ยังไม่มีประโยคตัวอย่างสำหรับความหมายนี้','definition'))}else flash.append(elem('p','ไม่พบคำศัพท์'));let list=$('wordList');list.replaceChildren();studyPage=Math.min(studyPage,Math.max(0,Math.ceil(studyArray.length/PAGE_SIZE)-1));$('pagePosition').textContent=studyArray.length?'หน้า '+(studyPage+1)+' / '+Math.ceil(studyArray.length/PAGE_SIZE):'0 หน้า';$('prevPage').disabled=studyPage===0;$('nextPage').disabled=(studyPage+1)*PAGE_SIZE>=studyArray.length;studyArray.slice(studyPage*PAGE_SIZE,(studyPage+1)*PAGE_SIZE).forEach((v,i)=>{let b=elem('button',null,'wordrow');b.append(elem('strong',wordLabel(v)),elem('span',v.thai+' 🔊'));b.onclick=()=>{studyIndex=studyPage*PAGE_SIZE+i;renderStudy();say(v.word,true);flash.scrollIntoView({behavior:'smooth',block:'center'})};list.append(b)})}
$('prevPage').onclick=()=>{studyPage--;renderStudy()};$('nextPage').onclick=()=>{studyPage++;renderStudy()};$('studyCat').onchange=()=>renderStudy(true);$('studySearch').oninput=()=>renderStudy(true);$('prevWord').onclick=()=>{studyIndex--;renderStudy()};$('nextWord').onclick=()=>{studyIndex++;renderStudy()};$('shuffleStudy').onclick=()=>{if(studyArray.length){studyIndex=Math.floor(Math.random()*studyArray.length);renderStudy()}};
function renderStats(){let grid=$('statgrid');grid.replaceChildren();for(let [name,value] of [['คะแนนสูงสุด',Math.max(0,...log.map(x=>x.score)).toLocaleString()],['รอดนานที่สุด',fmt(Math.max(0,...log.map(x=>x.time)))],['ตอบถูกสะสม',log.reduce((s,x)=>s+x.correct,0)],['รอบที่บันทึก',log.length]]){let box=elem('div',null,'metric');box.append(elem('strong',String(value)),elem('span',name));grid.append(box)}let history=$('history');history.replaceChildren();if(!log.length)history.append(elem('p','ยังไม่มีประวัติ เริ่มเล่นเกมแรกได้เลย!','empty'));for(let x of log.slice(0,30)){let row=elem('div',null,'history-row'),left=elem('div',x.category);left.append(elem('small',label(x.mode)+' · '+new Date(x.date).toLocaleDateString('th-TH')));row.append(left,elem('div',x.score.toLocaleString()+' คะแนน'),elem('div',fmt(x.time)+' · '+x.correct+' ถูก'));history.append(row)}let missed=$('mistakes');missed.replaceChildren();let v=Object.entries(errors).sort((a,b)=>b[1]-a[1]);if(!v.length)missed.append(elem('p','ไม่มีคำที่ต้องทบทวน','empty'));else{let b=elem('button','เล่น Review Mode','primary small');b.onclick=()=>{category=categories[0];$('rules').value='review';$('gameMode').value='translation';show('menu')};missed.append(b);for(let [id,n] of v){let w=VOCAB.find(x=>x.id===id);if(!w)continue;let row=elem('button',null,'wordrow');row.style.width='100%';row.style.marginTop='7px';row.append(elem('strong',w.word+' · '+w.thai),elem('span','พลาด '+n+' ครั้ง 🔊'));row.onclick=()=>say(w.word,true);missed.append(row)}}}
menuSetup();
const cv=$('snow'),ctx=cv.getContext('2d');let flakes=[];function resizeSnow(){cv.width=innerWidth;cv.height=innerHeight;flakes=Array.from({length:Math.min(110,Math.round(innerWidth/10))},()=>({x:Math.random()*cv.width,y:Math.random()*cv.height,r:.6+Math.random()*2,s:.25+Math.random()*.75,drift:-.4+Math.random()*.8,a:.15+Math.random()*.55}))}resizeSnow();window.addEventListener('resize',resizeSnow);
function snow(){ctx.clearRect(0,0,cv.width,cv.height);for(let f of flakes){ctx.fillStyle='rgba(210,242,255,'+f.a+')';ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,Math.PI*2);ctx.fill();f.y+=f.s;f.x+=f.drift;if(f.y>cv.height){f.y=-4;f.x=Math.random()*cv.width}if(f.x>cv.width)f.x=0;if(f.x<0)f.x=cv.width}requestAnimationFrame(snow)}if(!matchMedia('(prefers-reduced-motion: reduce)').matches)snow();
