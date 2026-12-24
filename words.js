const BANKS=window.SNOWFALL_BANKS;
const WORD_LOOKUP=new Map(window.SNOWFALL_WORDS.map(([key,word,thai,definition,syn,ant,sentence])=>[key,{word,thai,definition,syn,ant,sentence}]));
const VOCAB=Object.entries(BANKS).flatMap(([category,keys])=>keys.map(key=>({id:category+':'+key,category,...WORD_LOOKUP.get(key)})));
const VOCAB_UNIQUE=[...new Map(VOCAB.map(v=>[v.word.toLowerCase(),v])).values()];
