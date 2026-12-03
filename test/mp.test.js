const {Room}=require('../src/room.js');const map=require('../src/map.json');const Gv=require('../src/gov.js');
let now=1e12; let room=Room.create({id:'M',name:'T',owner:'a',opts:{turnSec:60,govSec:60,weeks:4,termQ:8},map,seed:21,now});
const persist=()=>{room=Room.load(JSON.parse(JSON.stringify(room)));};
const log=[]; const h=(u,m)=>{const out=room.handle(u,m,now);persist();for(const o of out){const t=o.msg.t;if(['err','toast'].includes(t)&&(o.to===u))log.push(`${u} ${t}: ${o.msg.msg}`);if(t==='vote')log.push(`VOTE ${o.msg.v.title} ${o.msg.v.passed} ${o.msg.v.yes}/${o.msg.v.no} rows:${JSON.stringify(o.msg.v.rows.filter(r=>r.members||r.free).map(r=>r.members?r.members.map(m=>m.name+':'+m.w+':'+m.c+(m.fire?'(FIRE)':'')):r.name+':'+r.seats+':'+r.choice))}`);}};
for(const u of ['a','b','c','d','e']) room.connect(u,'O'+u,now);
h('a',{t:'join',mode:'party',pid:0}); h('b',{t:'join',mode:'party',pid:0}); h('c',{t:'join',mode:'party',pid:0}); h('d',{t:'join',mode:'party',pid:1});h('e',{t:'join',mode:'party',pid:0});
h('b',{t:'act',a:{type:'miting',prov:6}}); h('c',{t:'act',a:{type:'miting',prov:34}});
for(let k=0;k<40&&(room.phase==='campaign'||room.phase==='debate');k++){ if(room.phase==='debate'){now+=50000;room.tick(now);persist();} for(const u of ['a','b','c','d','e'])h(u,{t:'ready',v:true}); }
const r=room.st.result; r.president=0; r.seats=[200,180,100,70,50];
for(const u of ['a','b','c','d','e'])h(u,{t:'ready',v:true});
if(room.phase==='coalition'){ h('a',{t:'coalPick',idx:room.coal.options.findIndex(o=>o.set.includes(2))}); }
console.log('phase',room.phase,'gov',room.st.gov&&room.st.gov.parties);
const g=()=>room.st.gov;
console.log('mp',JSON.stringify(g().mp));
h('a',{t:'propose',kind:'budget'}); const v=room.pending[0];
h('b',{t:'vote',id:v.id,choice:'hayir'}); h('a',{t:'vote',id:v.id,choice:'evet'}); h('d',{t:'vote',id:v.id,choice:'hayir'}); h('c',{t:'vote',id:v.id,choice:'evet'}); h('e',{t:'vote',id:v.id,choice:'evet'});
console.log('fires',g().fires);
h('b',{t:'leave'}); console.log('after b leave seats',room.st.result.seats.slice(0,2),'free',g().free,'mp',JSON.stringify(g().mp));
h('b',{t:'join',mode:'party',pid:1}); console.log('after b joins 1 seats',room.st.result.seats.slice(0,2),'mp b',JSON.stringify(g().mp.b),'d',JSON.stringify(g().mp.d));
h('a',{t:'expel',uid:'e'}); console.log('after expel seats',room.st.result.seats[0],'free',g().free, 'total', Gv.seatTotal(room.st));
// mp bill
h('c',{t:'mpBill',id:'m6'}); console.log('bills',JSON.stringify(g().bills), 'pending',room.pending.map(p=>p.kind));
h('d',{t:'mpBill',id:'m2'}); h('e',{t:'sign',n:2}); console.log('bill2', JSON.stringify(g().bills[1]), room.pending.map(p=>p.kind+':'+p.title));
for(const p of room.pending.slice()) for(const u of ['a','b','c','d','e']) h(u,{t:'vote',id:p.id,choice:'evet'});
// questions
h('d',{t:'question',target:'cb',text:'Enflasyon neden düşmüyor?'}); h('d',{t:'question',target:'cb',text:'ikinci'}); h('a',{t:'answer',n:1,text:'Sıkı para politikası uyguluyoruz.'}); h('c',{t:'question',target:'hazine',text:'Bütçe açığı ne olacak?'});
h('d',{t:'inquiry',topic:'deprem'}); for(const p of room.pending.slice()) for(const u of ['a','b','c','d','e']) h(u,{t:'vote',id:p.id,choice:'evet'});
now+=61000; room.tick(now); persist(); now+=61000; room.tick(now); persist();
console.log('questions',JSON.stringify(g().questions.map(q=>[q.byName,q.target,q.answer])), 'inq',JSON.stringify(g().inquiries));
console.log(log.join('\n'));
