import WebSocket from 'ws';
const B='http://127.0.0.1:8787';
const post=(p,b)=>fetch(B+p,{method:'POST',body:JSON.stringify(b)}).then(r=>r.json());
const sfx=Math.random().toString(36).slice(2,6);
const a=await post('/api/login',{name:'ahmet_'+sfx}); const b=await post('/api/login',{name:'mehmet_'+sfx});
console.log('login',!!a.token,!!b.token, (await post('/api/login',{name:'ahmet_'+sfx})).error, (await post('/api/login',{token:a.token})).name);
const room=await post('/api/rooms',{token:a.token,name:'Test odası',opts:{turnSec:5,weeks:4,govSec:5,termQ:4}}); console.log('room',room);
console.log('list',(await (await fetch(B+'/api/rooms')).json()).length);
function connect(tok,label){return new Promise(res=>{const ws=new WebSocket(`ws://127.0.0.1:8787/api/rooms/${room.id}/ws?token=${tok}`);const c={ws,last:null,msgs:[]};ws.on('message',d=>{const m=JSON.parse(d);c.msgs.push(m.t);if(m.t==='state')c.last=m.s;if(m.t==='err')console.log(label,'ERR',m.msg);if(m.t==='welcome')res(c);});ws.on('error',e=>console.log('wserr',e.message));});}
const ca=await connect(a.token,'a'), cb=await connect(b.token,'b');
const send=(c,m)=>c.ws.send(JSON.stringify(m)); const wait=ms=>new Promise(r=>setTimeout(r,ms));
send(ca,{t:'join',mode:'found',name:'Umut Partisi',short:'UP',econ:0,soc:0}); send(cb,{t:'join',mode:'party',pid:0});
await wait(300); send(ca,{t:'act',a:{type:'miting',prov:39}}); send(ca,{t:'chat',text:'merhaba kanka'});
await wait(300); console.log('state phase',ca.last.phase,'week',ca.last.st.week,'parties',ca.last.st.parties.map(p=>p.short+(p.human?'*':'')).join(','),'users',Object.keys(ca.last.st.users).length,'chat msgs b', cb.msgs.filter(t=>t==='chat').length);
send(ca,{t:'ready',v:true}); send(cb,{t:'ready',v:true}); await wait(400); console.log('after ready week',ca.last.st.week);
// let timers run (alarms) 
await wait(26000); console.log('later phase',ca.last.phase,'week',ca.last.st.week,'q',ca.last.st.gov&&ca.last.st.gov.q);
ca.ws.close(); cb.ws.close(); await wait(500);
console.log('list',(await (await fetch(B+'/api/rooms')).json()).find(r=>r.id===room.id));
process.exit(0);
