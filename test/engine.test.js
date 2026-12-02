const E=require('../src/engine.js');const Gv=require('../src/gov.js');const map=require('../src/map.json');
const st=E.createGame(map,{bots:5},7);
['a','b','c','d'].forEach(u=>E.addUser(st,u,'Oyuncu '+u));
console.log(E.foundParty(st,'a',{name:'Umut Partisi',short:'UP',econ:-0.1,soc:0.1}));
console.log(E.joinParty(st,'b',1), E.joinParty(st,'c',0), E.foundIndependent(st,'d',{prov:39,econ:0,soc:0}));
console.log(E.foundParty(st,'b',{name:'x',short:'x'}));
console.log(E.act(st,'c',{type:'vaat',promise:'n1'}), E.act(st,'a',{type:'vaat',promise:'n4'}), E.act(st,'d',{type:'miting',prov:6}), E.act(st,'d',{type:'miting',prov:39}));
const big=st.provs.map((p,i)=>[p.voters,i]).sort((a,b)=>b[0]-a[0]);
while(st.phase==='campaign'){ for(const u of ['a','c']){E.act(st,u,{type:'miting',prov:big[st.week%5][1]});E.act(st,u,{type:'miting',prov:big[(st.week+2)%7][1]});E.act(st,u,{type:'saha',prov:big[0][1]});}
 E.act(st,'d',{type:'miting',prov:39});E.act(st,'d',{type:'miting',prov:39});E.act(st,'d',{type:'vaat',promise:'l1',prov:39});E.act(st,'d',{type:'saha',prov:39}); E.endTurn(st);}
const r=E.runElection(st);
console.log(st.parties.map(p=>`${p.short}${p.human?'*':''} ${(r.natShare[p.id]*100).toFixed(1)}% ${r.seats[p.id]}`).join(' | '),'CB',st.parties[r.president].short, 'Ist indep votes', (r.provVotes[39].votes[6]/r.provVotes[39].cast*100).toFixed(1)+'%', 'Ist seats', r.provSeats[39].join(','));
const f=Gv.formGovernment(st); console.log('gov',f.parties, f.options.map(o=>o.set.join('+')));
Gv.start(st,f.parties); let res;do{res=Gv.endQuarter(st)}while(!res.ended);
console.log('term end appr',st.gov.approval.toFixed(0)); Gv.closeTerm(st); console.log(st.phase, st.term, st.polls.shown.map(x=>(x*100).toFixed(1)).join(' '));
