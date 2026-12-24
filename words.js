const BANKS=window.SNOWFALL_BANKS;
const WORD_LOOKUP=new Map(window.SNOWFALL_WORDS.map(([key,word,thai,definition,syn,ant,sentence,pos])=>[key,{word,thai,definition,syn,ant,sentence,pos}]));
for(const [key,fix] of Object.entries(window.SNOWFALL_FIXES||{})){const v=WORD_LOOKUP.get(key);if(v)Object.assign(v,fix)}
for(const [key,fix] of Object.entries(window.SNOWFALL_LEARNING||{})){const v=WORD_LOOKUP.get(key);if(v)Object.assign(v,fix)}
const VOCAB=Object.entries(BANKS).flatMap(([category,keys])=>keys.filter(key=>WORD_LOOKUP.has(key)).map(key=>({id:category+':'+key,category,...WORD_LOOKUP.get(key)})));
const VOCAB_UNIQUE=[...new Map(VOCAB.map(v=>[v.word.toLowerCase(),v])).values()];
