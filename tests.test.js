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
  const old=M.seed();delete old.history;old.employees[0].name='Edited fictional person';
  const loaded=M.load({getItem:()=>JSON.stringify(old)});
  assert.equal(loaded.employees[0].name,'Edited fictional person');assert.deepEqual(loaded.history,[]);
  const malformed=M.seed();malformed.history.push({...malformed.history[0]});
  assert.deepEqual(M.load({getItem:()=>JSON.stringify(malformed)}),M.seed());
});
