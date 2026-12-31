require('./workspace.test.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('./model.js');

test('seed is independent and metrics reflect synthetic records',()=>{
  const a=M.seed(),b=M.seed();a.employees.pop();assert.equal(b.employees.length,6);
  assert.deepEqual(M.metrics(b),{employees:6,teams:4,present:3,remote:2,absent:0,unknown:1,pending:1});
});
test('employee validation, sequential IDs and editing',()=>{
  const s=M.seed();assert.throws(()=>M.addEmployee(s,{name:' ',role:'Lead',department:'People'}));
  assert.throws(()=>M.addEmployee(s,{name:'Demo',role:'Lead',department:'Invalid'}));
  const e=M.addEmployee(s,{name:' Demo Person ',role:'Tester',department:'People'});
  assert.equal(e.id,'EMP-007');assert.equal(e.name,'Demo Person');
  M.editEmployee(s,e.id,{name:'Demo Person',role:'Engineer',department:'Engineering'});assert.equal(e.department,'Engineering');
  M.setAttendance(s,e.id,'Remote');assert.equal(M.metrics(s).remote,3);assert.throws(()=>M.setAttendance(s,e.id,'Unknown'));
});
test('team management blocks duplicates and occupied deletions',()=>{
  const s=M.seed();assert.throws(()=>M.addDepartment(s,'engineering'));
  M.addDepartment(s,'Research');assert.ok(s.departments.includes('Research'));
  assert.throws(()=>M.removeDepartment(s,'Engineering'));M.removeDepartment(s,'Research');
  assert.equal(s.departments.length,4);
});
test('leave validates dates and rejects overlapping active requests',()=>{
  const s=M.seed();assert.throws(()=>M.addLeave(s,{employeeId:'EMP-006',type:'Annual',start:'2027-01-08',end:'2027-01-09'}));
  for(const d of ['2027-02-29','2027-02-30','2027-13-01','foo'])assert.equal(M.validDate(d),false);
  assert.throws(()=>M.addLeave(s,{employeeId:'EMP-006',type:'Annual',start:'2027-02-04',end:'2027-02-01'}));
  const row=M.addLeave(s,{employeeId:'EMP-006',type:'Annual',start:'2027-01-09',end:'2027-01-09'});
  assert.equal(row.status,'Pending');M.decideLeave(s,row.id,'Approved');assert.equal(row.status,'Approved');
  assert.throws(()=>M.decideLeave(s,row.id,'Declined'));
});
test('decline permits a new non-active replacement request',()=>{
  const s=M.seed();M.decideLeave(s,'LV-001','Declined');
  const row=M.addLeave(s,{employeeId:'EMP-006',type:'Annual',start:'2027-01-07',end:'2027-01-08'});assert.equal(row.id,'LV-003');
});
test('storage round trip and malformed/unavailable records fallback',()=>{
  let data=null;const storage={getItem:()=>data,setItem:(_,v)=>{data=v;}};
  const s=M.seed();M.addDepartment(s,'QA');assert.equal(M.save(storage,s),true);assert.deepEqual(M.load(storage),s);
  data='{bad';assert.deepEqual(M.load(storage),M.seed());data='{"employees":[]}';assert.deepEqual(M.load(storage),M.seed());
  assert.equal(M.save({setItem(){throw Error('no storage');}},s),false);
});

test('dated attendance is independent, validated, and idempotent per date',()=>{
  const s=M.seed();
  const n=s.history.length;
  M.recordAttendance(s,{employeeId:'EMP-001',date:'2027-01-04',status:'Absent'});
  assert.equal(s.history.length,n);
  assert.equal(M.filterHistory(s,{employeeId:'EMP-001',date:'2027-01-04'})[0].status,'Absent');
  assert.equal(s.employees[0].attendance,'Present');
  M.recordAttendance(s,{employeeId:'EMP-001',date:'2027-01-06',status:'Present'});
  assert.equal(s.history.length,n+1);
  assert.deepEqual(M.filterHistory(s,{employeeId:'EMP-001'}).map(x=>x.date),['2027-01-06','2027-01-05','2027-01-04']);
  assert.throws(()=>M.recordAttendance(s,{employeeId:'nope',date:'2027-01-06',status:'Present'}));
  assert.throws(()=>M.recordAttendance(s,{employeeId:'EMP-001',date:'2027-02-30',status:'Present'}));
  assert.throws(()=>M.recordAttendance(s,{employeeId:'EMP-001',date:'2027-01-06',status:'Other'}));
});
test('renaming teams migrates current assignments without changing employee IDs or history',()=>{
  const s=M.seed(),history=JSON.stringify(s.history);
  M.renameDepartment(s,'Engineering','Platform');
  assert.equal(s.employees[0].department,'Platform');
  assert.equal(s.employees[0].id,'EMP-001');
  assert.equal(JSON.stringify(s.history),history);
  assert.throws(()=>M.renameDepartment(s,'Platform','Design'));
});
test('team capacity report derives calendar date counts and separate approved leave',()=>{
  const s=M.seed();
  const report=M.teamReport(s,'2027-01-04');
  assert.deepEqual(report.find(r=>r.team==='Engineering'),{team:'Engineering',headcount:2,present:1,remote:1,absent:0,notRecorded:0,approvedLeave:0});
  assert.equal(report.find(r=>r.team==='Design').approvedLeave,1);
  assert.equal(report.find(r=>r.team==='People').notRecorded,1);
  assert.equal(M.teamReport(s,'2027-01-06').reduce((n,r)=>n+r.notRecorded,0),6);
  assert.throws(()=>M.teamReport(s,'2027-02-30'));
});
test('CSV export escapes quotes, commas and neutralizes spreadsheet formulas',()=>{
  assert.equal(M.toCsv(['A','B'],[['a,b','say "yes"'],['=NOW()','  +x']]),'"A","B"\r\n"a,b","say ""yes"""\r\n"\'=NOW()","\'  +x"\r\n');
});
test('v1 storage is migrated additively and damaged history falls back safely',()=>{
  const old=M.seed();delete old.history;old.employees[0].name='Edited sample person';
  const loaded=M.load({getItem:()=>JSON.stringify(old)});
  assert.equal(loaded.employees[0].name,'Edited sample person');assert.deepEqual(loaded.history,[]);
  const malformed=M.seed();malformed.history.push({...malformed.history[0]});
  assert.deepEqual(M.load({getItem:()=>JSON.stringify(malformed)}),M.seed());
});

test('walkthrough routes and highlights a real control, progresses, skips and replays without auto-clicking actions',async()=>{
 const {readFileSync:read}=await import('node:fs'),{runInNewContext}=await import('node:vm');
 const module={exports:{}};runInNewContext(read('./tour.js','utf8'),{module});
 const {config,init}=module.exports,html=read('./index.html','utf8');
 assert.ok(config.steps.length>=10);assert.ok(html.includes('src="./tour.js?v=20261227-spotlight-reports"'));
 assert.ok(config.steps.every(step=>step[3]&&step[1].includes('Click')||step[3]&&step[1].includes('highlighted')));
 const store=new Map(),win={localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},location:{},requestAnimationFrame(fn){fn();return 1},cancelAnimationFrame(){},getComputedStyle(){return {visibility:'visible',display:'block'}},addEventListener(){},innerHeight:800,innerWidth:390};
 function build(){
  const map=new Map(),found=[];
  function node(id){if(!map.has(id)){const events={},classes=new Set(),attrs=new Map();
  map.set(id,{id,open:false,events,textContent:'',disabled:false,isConnected:true,style:{},classList:{add:v=>classes.add(v),remove:v=>classes.delete(v),contains:v=>classes.has(v),toggle:(v,b)=>b?classes.add(v):classes.delete(v)},getAttribute:k=>attrs.get(k),setAttribute(k,v){attrs.set(k,v)},removeAttribute:k=>attrs.delete(k),closest(){return null},getClientRects(){return [1]},getBoundingClientRect(){return {left:30,right:250,top:300,bottom:350,width:220,height:220}},focus(){this.focused=true},scrollIntoView(){this.scrolled=true},addEventListener(type,fn){events[type]=fn},append(){},click(){this.clicked=true;events.click?.()},show(){this.open=true},close(){this.open=false;events.close?.()}})}
  return map.get(id)}
  const body=node('body');const doc={body,activeElement:body,getElementById:node,createElement:()=>node('pointer'),addEventListener(){},querySelector(sel){return node(sel)},querySelectorAll(sel){found.push(sel);return [node(sel)]}};
  return {doc,node,found};
 }
 let {doc,node,found}=build();const tour=init(doc,win),dialog=node('tour-dialog');
 assert.equal(dialog.open,true);assert.equal(node('tour-back').disabled,true);assert.equal(node('tour-heading').textContent,config.steps[0][0]);
 const initial=node(config.steps[0][3]);assert.equal(initial.classList.contains('guided-spotlight'),true);assert.equal(initial.scrolled,true);assert.equal(initial.clicked,undefined);
 node('tour-next').click();assert.equal(tour.current(),1);assert.equal(initial.classList.contains('guided-spotlight'),false);
 const target=node(config.steps[1][3]);assert.equal(target.classList.contains('guided-spotlight'),true);node('tour-explore').click();assert.equal(target.focused,true);assert.equal(target.clicked,undefined);assert.equal(dialog.open,true);
 node('tour-back').click();assert.equal(tour.current(),0);node('tour-skip').click();assert.equal(dialog.open,false);assert.equal(initial.classList.contains('guided-spotlight'),false);assert.equal(store.get(config.key),'seen');
 ({doc,node,found}=build());init(doc,win);assert.equal(node('tour-dialog').open,false);node('tour-open').click();assert.equal(node('tour-dialog').open,true);
 for(let i=0;i<config.steps.length;i++)node('tour-next').click();assert.equal(node('tour-dialog').open,false);
 node('tour-open').click();let prevented=false;node('tour-dialog').events.cancel({preventDefault(){prevented=true}});assert.ok(prevented);assert.equal(node('tour-dialog').open,false);
});

test('PeopleDesk entrypoint renders actual attendance, team and leave insight bars',async()=>{
 const {readFileSync}=await import('node:fs'),{runInNewContext}=await import('node:vm'),nodes=new Map();
 const make=tag=>({tag,style:{},children:[],value:'',textContent:'',append(...xs){this.children.push(...xs)},replaceChildren(...xs){this.children=xs},setAttribute(){},addEventListener(){},focus(){},querySelector(){return null}});
 const get=id=>{if(!nodes.has(id))nodes.set(id,make(id));return nodes.get(id)};
 get('report-date').value='2027-01-04';
 const doc={getElementById:get,createElement:make,querySelectorAll:()=>[]};
 runInNewContext(readFileSync('./app.js','utf8'),{window:{PeopleDesk:M},document:doc,localStorage:{getItem:()=>null,setItem(){}},setTimeout,clearTimeout,confirm:()=>false});
 assert.equal(get('attendance-bars').children.length,4);assert.equal(get('team-distribution').children.length,M.seed().departments.length);assert.equal(get('leave-distribution').children.length,3);
 const teams=get('team-distribution').children.map(row=>Number(row.children[2].textContent));assert.equal(teams.reduce((a,b)=>a+b,0),M.seed().employees.length);
 assert.ok(readFileSync('./index.html','utf8').includes('employee-management-system/discussions'));
});

const reportApi=require('./report-kit.js');

test('filtered reports preserve inclusive ranges, status and undated records',()=>{
 const {filterRows}=reportApi;
 const rows=[{start:'2027-01-01',end:'2027-01-02',status:'Open',cells:[1]},{start:'2027-01-03',end:'2027-01-03',status:'Closed',cells:[2]}];
 assert.equal(filterRows(rows,'2027-01-02','2027-01-02').length,1);
 assert.equal(filterRows(rows,'2027-01-03','2027-01-03','Closed').length,1);
 assert.equal(filterRows(rows,'2027-01-04','2027-01-05').length,0);
 assert.throws(()=>filterRows(rows,'2027-02-30',''));
 assert.throws(()=>filterRows(rows,'2027-01-03','2027-01-02'));
 assert.equal(filterRows([{status:'Open',cells:[3]}],'2027-01-01','2027-01-01','Open',false).length,1);
 assert.equal(rows.length,2);
});
test('filtered CSV escapes formula strings, quotes, and integer INR paise',()=>{
 const {toCSV,cash,inr,sum}=reportApi;
 const rows=[{cells:['=cmd()','a,"b"',cash(12500,100)]},{cells:[' \t@formula','sample',cash(2500,100)]}];
 const csv=toCSV(['label','detail','net_inr_paise'],rows);
 assert.ok(csv.includes("\"'=cmd()\""));
 assert.ok(csv.includes('"a,""b"""'));
 assert.ok(csv.includes('"12500"'));
 assert.ok(csv.includes("\"' \t@formula\""));
 assert.equal(sum(rows,2),15000);
 assert.equal(inr(15000,100),'₹150.00');
});
