const {Room}=require('../src/room.js');const map=require('../src/map.json');
let now=1e12; let room=Room.create({id:'F',name:'T',owner:'a',opts:{turnSec:60,govSec:60,weeks:4,termQ:8},map,seed:9,now});
const persist=()=>{room=Room.load(JSON.parse(JSON.stringify(room)));};
const log=[];
const h=(u,m)=>{const out=room.handle(u,m,now);persist();for(const o of out){const t=o.msg.t;if(['err','toast'].includes(t))log.push(`${u} ${t}: ${o.msg.msg}`);if(['kicked','hide','kurultay','debateEnd','talk','vote','local','referendum'].includes(t))log.push(`EVT ${t} -> ${o.to} ${JSON.stringify(o.msg.r||o.msg.v&&{t:o.msg.v.title,p:o.msg.v.passed,y:o.msg.v.yes,n:o.msg.v.note}||{id:o.msg.id,c:o.msg.c,deal:o.msg.deal}).slice(0,160)}`);}};
const tick=ms=>{now+=ms;const out=room.tick(now);persist();for(const o of out){const t=o.msg.t;if(['kurultay','debateEnd','local','referendum','report'].includes(t))log.push(`EVT ${t} ${JSON.stringify(o.msg.r).slice(0,140)}`);}};
for(const u of ['a','b','c','d']) room.connect(u,'O'+u,now);
const top=room.st.parties.map(p=>[room.st.polls.shown[p.id],p.id]).sort((x,y)=>y[0]-x[0]);
h('a',{t:'join',mode:'party',pid:top[0][1]}); h('b',{t:'join',mode:'party',pid:top[1][1]}); h('c',{t:'join',mode:'party',pid:top[0][1]}); 
// moderation
h('c',{t:'chat',text:'selam siktir lan'}); console.log('chat censored:',room.chat.slice(-1)[0].text);
h('b',{t:'report',id:room.chat.slice(-1)[0].id}); h('d',{t:'report',id:room.chat.slice(-1)[0].id});
h('c',{t:'chat',text:'yazabiliyor muyum'});
h('b',{t:'kick',uid:'d'}); h('a',{t:'mute',uid:'d',min:5}); h('a',{t:'unmute',uid:'c'});
h('a',{t:'kick',uid:'d'}); console.log('d banned',!!room.banned.d); const out=room.connect('d','Od',now); console.log('reconnect',out.map(o=>o.msg.t));
// feed
h('a',{t:'post',text:'Umut geliyor, sandıkta görüşürüz!'}); h('a',{t:'post',text:'ikinci'}); h('b',{t:'like',id:room.feed.slice(-1)[0].id}); console.log('feed',room.feed.length,'likes',room.feed.slice(-1)[0].likes);
// kurultay
h('c',{t:'kurultay'}); console.log('kurultay',room.kurultay);
h('a',{t:'kurultayOy',cand:'c'}); tick(61000); console.log('leader now', room.st.parties[top[0][1]].leader);
// campaign to debate
let g=0; while(room.phase==='campaign'&&g++<10){ for(const u of ['a','b','c']) h(u,{t:'ready',v:true}); }
console.log('phase',room.phase, room.debate&&{a:room.debate.a,b:room.debate.b,topics:room.debate.topics});
const leaderA=room.st.parties[room.debate.a].leader, leaderB=room.st.parties[room.debate.b].leader;
for(let r=0;r<3;r++){ if(leaderA)h(leaderA,{t:'debateAnswer',s:1,text:'Halkımızı enflasyona ezdirmeyeceğiz, söz!'}); if(leaderB)h(leaderB,{t:'debateAnswer',s:0}); 
  console.log(' stage',room.debate&&room.debate.stage); for(const u of ['a','b','c']) h(u,{t:'debateVote',side:'a'}); if(room.phase!=='debate')break; if(room.debate.stage==='vote') tick(26000); }
console.log('after debate phase',room.phase,'week',room.st.week);
while(room.phase==='campaign'){ for(const u of ['a','b','c']) h(u,{t:'ready',v:true}); }
tick(30000); if(room.phase==='coalition') tick(100000);
console.log('gov phase',room.phase,'pres party',room.st.gov&&room.st.gov.president,'presUid',room.st.gov&&room.st.gov.presUid);
// force a/c party to be president for negotiation test
const gv=room.st.gov; const pid=room.party('a').id; gv.president=pid; gv.presUid=room.st.parties[pid].leader; gv.parties=[pid]; room.st.result.seats[pid]=400;
const P=gv.presUid; h(P,{t:'negotiate',c:'AZE',text:'Enerji anlaşması yapalım, doğalgaz hattını genişletelim'}); console.log('aiQueue',room.aiQueue.length);
const outF=room.runFallbackAI(now); persist(); console.log('talks',JSON.stringify(room.st.gov.talks.AZE), 'pending',room.pending.map(p=>p.title));
h(P,{t:'propose',kind:'anayasa',arg:'a1'}); console.log('pending',room.pending.map(p=>p.kind));
for(const v of room.pending.slice()) for(const u of ['a','b','c']) h(u,{t:'vote',id:v.id,choice:'evet'});
console.log('ref',room.st.gov.referendum, 'threshold', room.st.threshold);
let q=0; while(room.phase==='govern'&&q++<12){ tick(61000);}
console.log('phase',room.phase,'local',room.st.local&&room.st.local.count);
console.log(log.join('\n'));
