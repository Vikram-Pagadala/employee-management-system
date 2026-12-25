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
