const BANKS=window.SNOWFALL_BANKS;
const WORD_LOOKUP=new Map(window.SNOWFALL_WORDS.map(([key,word,thai,definition,syn,ant,sentence])=>[key,{word,thai,definition,syn,ant,sentence}]));
const REVIEWED_BASICS = `i|The speaker referring to themselves|___ am ready.
you|The person or people being spoken to|Are ___ ready?
he|A male person already mentioned|___ is my friend.
she|A female person already mentioned|___ is my sister.
it|A thing, animal or situation already mentioned|___ is cold today.
we|The speaker and one or more other people|___ are learning English.
they|People or things already mentioned|___ are waiting outside.
me|The speaker as the object of an action|Please help ___.
him|A male person as the object of an action|I called ___ yesterday.
her|A female person as the object of an action|I met ___ at school.
them|People or things as the object of an action|Please invite ___.
my|Belonging to the speaker|This is ___ bag.
your|Belonging to the person being spoken to|What is ___ name?
his|Belonging to a male person|That is ___ jacket.
their|Belonging to the people already mentioned|This is ___ house.
our|Belonging to the speaker and others|This is ___ classroom.
this|The thing or person close to the speaker|___ book is mine.
that|A particular thing or person farther away|I like ___ coat.
these|The plural form of this|___ shoes are new.
those|The plural form of that|Look at ___ mountains.
the|Used before a particular noun known to the speaker and listener|Close ___ door, please.
a|Used before a singular countable noun that is not specific|I bought ___ book.
an|Used before a singular noun beginning with a vowel sound|She ate ___ apple.
and|Used to join related words or ideas|I bought tea ___ milk.
or|Used to introduce another choice|Would you like tea ___ coffee?
but|Used to introduce a contrast|It is small ___ useful.
because|Used to introduce a reason|I stayed home ___ it rained.
if|Used to introduce a condition|Call me ___ you need help.
of|Shows a relation between two things|A cup ___ tea.
to|Shows direction or destination|We went ___ the library.
from|Shows a starting point or source|I come ___ Thailand.
at|Shows a particular point, place, or time|Meet me ___ noon.
in|Inside a place, area, or container|The keys are ___ the bag.
on|On the surface of something|The book is ___ the desk.
by|Shows the person or thing that performs an action|This book was written ___ my teacher.
for|Shows purpose or the person receiving something|This gift is ___ you.
with|Together with someone or something|I went ___ my friend.
without|Not having or using something|Do not leave ___ your keys.
as|In the role or position of|She works ___ a nurse.
not|Used to make a statement negative|I am ___ tired.
no|Used to express refusal or denial|___, I do not want any.
yes|Used to express agreement|___, I can help.
who|Used to ask about a person|___ is at the door?
what|Used to ask about a thing or information|___ is your name?
where|Used to ask about a place|___ do you live?
when|Used to ask about a time|___ does class start?
why|Used to ask for a reason|___ are you late?
how|Used to ask about a method or condition|___ do you spell it?
be|To exist or have a particular state|Please ___ careful.
am|Present form of be used with I|I ___ a student.
is|Present form of be used with one person or thing|She ___ happy.
are|Present form of be used with you or plural subjects|They ___ at school.
was|Past form of be used with I or a singular subject|I ___ tired yesterday.
were|Past form of be used with you or plural subjects|We ___ at home yesterday.
have|To own or possess something|I ___ a bicycle.
has|Present form of have used with a singular subject|She ___ a bicycle.
had|Past form of have|We ___ a great time.
do|To perform an action or task|Please ___ your homework.
does|Present form of do used with a singular subject|He ___ his homework every day.
did|Past form of do|She ___ her homework yesterday.
can|To be able to do something|I ___ swim.
will|Used to talk about the future|I ___ call you tomorrow.
would|Used to make a polite request or describe a possible action|___ you like some tea?
should|Used to give advice or express what is advisable|You ___ rest.
must|Used to express a strong requirement|You ___ wear a seat belt.
may|Used to express a possibility or permission|It ___ rain later.
might|Used to express a possibility|It ___ snow tonight.
go|To move from one place to another|We ___ to school every day.
come|To move toward a person or place|Please ___ here.
get|To receive or obtain something|I hope to ___ a new book.
make|To create or produce something|Let's ___ a cake.
take|To carry or move something away|Please ___ this bag.
give|To hand something to another person|Please ___ me the book.
see|To notice something with the eyes|I can ___ the moon.
know|To have information or understanding|I ___ the answer.
think|To use the mind to consider something|I ___ about my future.
want|To wish to have or do something|I ___ a cup of tea.
need|To require something|We ___ water.
look|To direct your eyes toward something|___ at the sky.
find|To discover something you were looking for|Can you ___ your keys?
tell|To give information to someone|Please ___ me your name.
ask|To request information|You can ___ a question.
call|To contact someone by telephone|Please ___ me later.
help|To assist someone|Can you ___ me?
try|To make an effort to do something|Please ___ again.
use|To employ something for a purpose|You can ___ a dictionary.
put|To place something somewhere|___ the cup on the table.
keep|To retain something|You can ___ this book.
leave|To go away from a place|We will ___ soon.
say|To speak words|Please ___ your name.
mean|To express a particular idea|What does this word ___?
work|To do a job or perform a task|I ___ at a school.
light|Brightness that makes things visible|The room needs more ___.
bank|A place that provides financial services|I went to the ___ to get money.
present|The time happening now|Try to enjoy the ___.
time|The measured duration or moment when something happens|What ___ is it?
book|A written or printed collection of pages|I read a ___ every week.
read|To understand written words|I like to ___ novels.
write|To form letters or words|Please ___ your name.
speak|To communicate by talking|I can ___ English.
listen|To pay attention to sound|Please ___ to the teacher.
learn|To gain knowledge or skill|We ___ new words every day.`.split('\n').map(line=>line.split('|'));
for(const [key,definition,sentence] of REVIEWED_BASICS){const v=WORD_LOOKUP.get(key);if(v){v.definition=definition;v.sentence=sentence;if(['i','you','he','she','it','we','they','me','him','her','them','my','your','his','their','our','this','that','these','those','the','a','an','and','or','but','because','if','of','to','from','at','in','on','by','for','with','without','as','not','no','yes','who','what','where','when','why','how','be','am','is','are','was','were','have','has','had','do','does','did','can','will','would','should','must','may','might'].includes(key)){v.syn='';v.ant='';}}}
const VOCAB=Object.entries(BANKS).flatMap(([category,keys])=>keys.map(key=>({id:category+':'+key,category,...WORD_LOOKUP.get(key)})));
const VOCAB_UNIQUE=[...new Map(VOCAB.map(v=>[v.word.toLowerCase(),v])).values()];
