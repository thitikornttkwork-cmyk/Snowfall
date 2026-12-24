const BANKS=window.SNOWFALL_BANKS;
const WORD_LOOKUP=new Map(window.SNOWFALL_WORDS.map(([key,word,thai,definition,syn,ant,sentence,pos])=>[key,{word,thai,definition,syn,ant,sentence,pos}]));
const VOCAB=Object.entries(BANKS).flatMap(([category,keys])=>keys.filter(key=>WORD_LOOKUP.has(key)).map(key=>({id:category+':'+key,category,...WORD_LOOKUP.get(key)})));
const VOCAB_UNIQUE=[...new Map(VOCAB.map(v=>[v.word.toLowerCase(),v])).values()];
