const {Room}=require('../src/room.js');const map=require('../src/map.json');
let now=1e12; let room=Room.create({id:'ABC123',name:'Test',owner:'a',opts:{turnSec:60,govSec:60,weeks:4,termQ:4},map,seed:42,now});
const log=[]; const persist=()=>{room=Room.load(JSON.parse(JSON.stringify(room)));};
const h=(u,m)=>{const out=room.handle(u,m,now);persist();for(const o of out){if(o.msg.t==='err')log.push(u+' ERR '+o.msg.msg);if(o.msg.t==='vote')log.push('VOTE '+o.msg.v.title+' '+o.msg.v.passed+' '+o.msg.v.yes+'/'+o.msg.v.no);}return out;};
for(const u of ['a','b','c']) room.connect(u,'Oyuncu '+u,now);
h('a',{t:'join',mode:'found',name:'Umut Partisi',short:'UP',econ:0,soc:0});
h('b',{t:'join',mode:'party',pid:1}); // MKP liderliği
h('c',{t:'join',mode:'party',pid:5}); // UP üyesi
h('c',{t:'act',a:{type:'vaat',promise:'n1'}}); // üye ulusal vaat veremez -> ERR
h('a',{t:'act',a:{type:'vaat',promise:'n4'}});
h('c',{t:'chat',text:'selam',ch:'party'});
let guard=0;
while(room.phase==='campaign'&&guard++<20){ for(const u of ['a','b','c']){h(u,{t:'act',a:{type:'miting',prov:39}});h(u,{t:'ready',v:true});} }
while(room.phase==='debate'){now+=50000;room.tick(now);persist(); let g2=0; while(room.phase==='campaign'&&g2++<10){ for(const u of ['a','b','c']){h(u,{t:'ready',v:true});} } }
console.log('phase after campaign',room.phase,'week',room.st.week);
now+=30000; room.tick(now); persist(); console.log('after night',room.phase, room.coal&&{offer:room.coal.offer,answers:room.coal.answers,opts:room.coal.options.map(o=>o.set)});
if(room.phase==='coalition'){ // answer for human partners / pick if pres human
  const P=room.coal.president; const pl=room.st.parties[P].leader; if(pl&&!room.coal.offer) h(pl,{t:'coalPick',idx:0});
  for(const u of ['a','b']) if(room.coal&&room.coal.offer) h(u,{t:'coalAnswer',accept:true});
  if(room.phase==='coalition'){now+=100000;room.tick(now);persist();}
}
console.log('gov',room.phase, room.st.gov&&room.st.gov.parties, 'pres', room.st.parties[room.st.gov.president].short, 'leader', room.st.parties[room.st.gov.president].leader);
const pres=room.st.parties[room.st.gov.president].leader;
if(pres){ h(pres,{t:'appoint',key:'hazine',idx:0}); h(pres,{t:'propose',kind:'budget'}); h(pres,{t:'propose',kind:'reform',arg:'r1'}); h(pres,{t:'dip',c:'AZE',a:'ziyaret'}); h(pres,{t:'dip',c:'AZE',a:'enerji'});}
console.log('pending',room.pending.map(p=>p.title+' voters '+room.humanVoters()));
for(const v of room.pending.slice()) for(const u of ['a','b']) h(u,{t:'vote',id:v.id,choice:'hayir'});
// opposition
const opp=['a','b'].find(u=>{const p=room.party(u);return p&&!room.st.gov.parties.includes(p.id)&&room.seatsOf(p.id)>0;});
if(opp){h(opp,{t:'opp',kind:'elestiri'});h(opp,{t:'propose',kind:'gensoru'});}
now+=40000; room.tick(now); persist();
let q=0; while(room.phase==='govern'&&q++<10){ now+=61000; room.tick(now); persist(); }
console.log('phase',room.phase,room.termSummary); now+=21000; room.tick(now); persist(); console.log('phase',room.phase,'term',room.st.term,'week',room.st.week);
room.disconnect('a',now);room.disconnect('b',now);room.disconnect('c',now); console.log('paused',room.paused>0,room.deadline);
console.log(log.join('\n'));
console.log('state bytes',JSON.stringify(room.publicState()).length,'persist bytes',JSON.stringify(room).length);
