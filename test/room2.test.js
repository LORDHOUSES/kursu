const {Room}=require('../src/room.js');const map=require('../src/map.json');
let now=1e12; let room=Room.create({id:'X',name:'T',owner:'a',opts:{turnSec:60,govSec:60,weeks:4,termQ:4},map,seed:5,now});
const persist=()=>{room=Room.load(JSON.parse(JSON.stringify(room)));};
const h=(u,m)=>{const out=room.handle(u,m,now);persist();for(const o of out){if(o.msg.t==='err'||o.msg.t==='toast')console.log(u,o.msg.t,o.msg.msg);if(o.msg.t==='vote')console.log('VOTE',o.msg.v.title,o.msg.v.passed,o.msg.v.yes+'/'+o.msg.v.no);if(o.msg.t==='report')console.log('REPORT',o.msg.r.year);}};
for(const u of ['a','b','d']) room.connect(u,'O'+u,now);
h('a',{t:'join',mode:'party',pid:0}); h('b',{t:'join',mode:'party',pid:1}); h('d',{t:'join',mode:'party',pid:0});
for(let k=0;k<30&&(room.phase==='campaign'||room.phase==='debate');k++){ if(room.phase==='debate'){now+=50000;room.tick(now);persist();} for(const u of ['a','b','d'])h(u,{t:'ready',v:true}); }
// hack: a's party president, seats 250 so coalition needed with b
const r=room.st.result; r.president=0; r.seats=[250,200,80,40,30]; 
for(const u of ['a','b','d'])h(u,{t:'ready',v:true});
console.log('phase',room.phase, room.coal && room.coal.options.map(o=>o.set.join('+')));
h('b',{t:'coalPick',idx:0}); // not allowed
h('a',{t:'coalPick',idx:room.coal.options.findIndex(o=>o.set.includes(1))});
console.log('offer',room.coal.offer,room.coal.answers);
h('b',{t:'coalAnswer',accept:false});
console.log('after reject',room.phase,room.coal.options.map(o=>o.set.join('+')),room.coal.rejected);
h('a',{t:'coalPick',idx:0});
console.log('phase',room.phase,room.st.gov&&room.st.gov.parties);
const g=room.st.gov; console.log('cands',g.cands.hazine.map(c=>c.name+(c.uid?'*':'')));
h('a',{t:'appoint',key:'hazine',idx:g.cands.hazine.findIndex(c=>c.uid==='d')});
h('d',{t:'budget',patch:{rate:55,tax:{kdv:2}}}); console.log('rate',g.econ.rate, room.st.gov.econ.rate, room.st.gov.tax);
h('b',{t:'budget',patch:{rate:10}});
h('a',{t:'propose',kind:'budget'}); console.log('pending',room.pending.map(p=>p.title+' voters:'+room.humanVoters().join(',')));
h('b',{t:'vote',id:room.pending[0]&&room.pending[0].id,choice:'hayir'});
h('a',{t:'propose',kind:'promise',arg:0}); h('a',{t:'propose',kind:'promise',arg:1}); h('a',{t:'propose',kind:'reform',arg:'r2'});
h('b',{t:'opp',kind:'elestiri'}); h('b',{t:'opp',kind:'elestiri'}); h('b',{t:'propose',kind:'erken'});
console.log('pending',room.pending.map(p=>p.kind));
now+=40000; room.tick(now); persist();
h('a',{t:'earlyCB'}); console.log('phase',room.phase);
