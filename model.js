/* PeopleDesk synthetic workforce demo. No real employee data. */
(function (root) {
  'use strict';
  const DEPARTMENTS = ['Engineering', 'Operations', 'Design', 'People'];
  const ATTENDANCE = ['Present', 'Remote', 'Absent', 'Not recorded'];
  const LEAVE = ['Pending', 'Approved', 'Declined'];
  const TYPES = ['Annual', 'Sick', 'Personal'];
  const KEY = 'peopledesk-demo-v1';
  const trim = value => String(value ?? '').trim();
  function seed() {
    return {
      departments: DEPARTMENTS.slice(),
      employees: [
        { id: 'EMP-001', name: 'Avery Stone', department: 'Engineering', role: 'Backend Engineer', attendance: 'Present' },
        { id: 'EMP-002', name: 'Casey Brooks', department: 'Design', role: 'Product Designer', attendance: 'Remote' },
        { id: 'EMP-003', name: 'Jordan Lane', department: 'Operations', role: 'Operations Lead', attendance: 'Present' },
        { id: 'EMP-004', name: 'Morgan Reed', department: 'Engineering', role: 'Data Engineer', attendance: 'Remote' },
        { id: 'EMP-005', name: 'Riley Marsh', department: 'People', role: 'People Partner', attendance: 'Present' },
        { id: 'EMP-006', name: 'Taylor Wells', department: 'Operations', role: 'Analyst', attendance: 'Not recorded' }
      ],
      requests: [{ id: 'LV-001', employeeId: 'EMP-006', type: 'Annual', start: '2027-01-07', end: '2027-01-08', status: 'Pending' },
        { id: 'LV-002', employeeId: 'EMP-002', type: 'Personal', start: '2027-01-04', end: '2027-01-04', status: 'Approved' }],
      history: [
        {employeeId:'EMP-001', date:'2027-01-04', status:'Present'},
        {employeeId:'EMP-002', date:'2027-01-04', status:'Remote'},
        {employeeId:'EMP-003', date:'2027-01-04', status:'Present'},
        {employeeId:'EMP-004', date:'2027-01-04', status:'Remote'},
        {employeeId:'EMP-001', date:'2027-01-05', status:'Remote'},
        {employeeId:'EMP-002', date:'2027-01-05', status:'Present'}
      ],
      nextEmployee: 7, nextRequest: 3
    };
  }
  function asId(prefix, n) { return prefix + '-' + String(n).padStart(3, '0'); }
  function required(value, label, max = 70) {
    const text = trim(value);
    if (!text || text.length > max) throw Error(label + ' must contain 1–' + max + ' characters.');
    return text;
  }
  function addDepartment(state, value) {
    const department = required(value, 'Team name', 35);
    if (state.departments.some(d => d.toLowerCase() === department.toLowerCase())) throw Error('Team already exists.');
    state.departments.push(department);
  }
  function removeDepartment(state, name) {
    if (!state.departments.includes(name)) throw Error('Team not found.');
    if (state.employees.some(e => e.department === name)) throw Error('Move all employees out of this team first.');
    if (state.departments.length <= 1) throw Error('At least one team must remain.');
    state.departments = state.departments.filter(d => d !== name);
  }
  function renameDepartment(state, oldName, newName) {
    if (!state.departments.includes(oldName)) throw Error('Team not found.');
    const name = required(newName, 'Team name', 35);
    if (state.departments.some(d=>d!==oldName && d.toLowerCase()===name.toLowerCase())) throw Error('Team already exists.');
    state.departments=state.departments.map(d=>d===oldName?name:d);
    for(const row of state.employees) if(row.department===oldName) row.department=name;
  }
  function employeeFields(state, fields) {
    const name = required(fields.name, 'Name');
    const role = required(fields.role, 'Role');
    if (!state.departments.includes(fields.department)) throw Error('Choose an existing team.');
    return {name, role, department: fields.department};
  }
  function addEmployee(state, fields) {
    const validated = employeeFields(state, fields);
    const row = {id: asId('EMP', state.nextEmployee++), ...validated, attendance: 'Not recorded'};
    state.employees.push(row); return row;
  }
  function employee(state, id) {
    const row = state.employees.find(e => e.id === id);
    if (!row) throw Error('Employee not found.');
    return row;
  }
  function editEmployee(state, id, fields) {
    Object.assign(employee(state, id), employeeFields(state, fields));
  }
  function setAttendance(state, id, value) {
    if (!ATTENDANCE.includes(value)) throw Error('Invalid attendance state.');
    employee(state, id).attendance = value;
  }
  function validDate(d) {
    if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
    const iso = new Date(d + 'T00:00:00Z');
    return !Number.isNaN(iso.getTime()) && iso.toISOString().slice(0, 10) === d;
  }
  function recordAttendance(state, fields) {
    employee(state, fields.employeeId);
    if (!validDate(fields.date)) throw Error('Choose a valid date.');
    if (!ATTENDANCE.includes(fields.status)) throw Error('Invalid attendance state.');
    const existing=state.history.find(r=>r.employeeId===fields.employeeId && r.date===fields.date);
    if(existing) existing.status=fields.status;
    else state.history.push({employeeId:fields.employeeId,date:fields.date,status:fields.status});
  }
  function filterHistory(state, filters={}) {
    return state.history.filter(r=>(!filters.employeeId || r.employeeId===filters.employeeId) && (!filters.date || r.date===filters.date))
      .slice().sort((a,b)=>b.date.localeCompare(a.date)||a.employeeId.localeCompare(b.employeeId));
  }
  function teamReport(state,date) {
    if(!validDate(date)) throw Error('Choose a valid report date.');
    return state.departments.map(team=>{
      const members=state.employees.filter(e=>e.department===team);
      const rows=members.map(e=>state.history.find(r=>r.employeeId===e.id && r.date===date));
      const count=status=>rows.filter(r=>r?.status===status).length;
      const approved=members.filter(e=>state.requests.some(r=>r.employeeId===e.id && r.status==='Approved' && r.start<=date && date<=r.end)).length;
      const present=count('Present'),remote=count('Remote'),absent=count('Absent');
      return {team,headcount:members.length,present,remote,absent,notRecorded:members.length-present-remote-absent,approvedLeave:approved};
    });
  }
  function toCsv(headers, rows) {
    const escape=value=>{
      let text=String(value??'');
      // Spreadsheet programs may interpret user-entered strings as formulas.
      if (/^[\s]*[=+@-]/.test(text)||/^[\t\r\n]/.test(text)) text="'"+text;
      return '"'+text.replace(/"/g,'""')+'"';
    };
    return [headers,...rows].map(row=>row.map(escape).join(',')).join('\r\n')+'\r\n';
  }
  function addLeave(state, fields) {
    employee(state, fields.employeeId);
    if (!TYPES.includes(fields.type)) throw Error('Choose a leave type.');
    if (!validDate(fields.start) || !validDate(fields.end) || fields.start > fields.end) throw Error('Enter a valid start and end date.');
    const overlaps = state.requests.some(x => x.employeeId === fields.employeeId && x.status !== 'Declined' && x.start <= fields.end && fields.start <= x.end);
    if (overlaps) throw Error('An active request already overlaps these dates.');
    const row = {id: asId('LV', state.nextRequest++), employeeId: fields.employeeId, type: fields.type, start: fields.start, end: fields.end, status: 'Pending'};
    state.requests.push(row); return row;
  }
  function decideLeave(state, id, status) {
    const request = state.requests.find(r => r.id === id);
    if (!request) throw Error('Request not found.');
    if (request.status !== 'Pending' || !['Approved', 'Declined'].includes(status)) throw Error('Only pending requests can be decided.');
    request.status = status;
  }
  function metrics(state) {
    const count = value => state.employees.filter(e => e.attendance === value).length;
    return {employees: state.employees.length, teams: state.departments.length,
      present: count('Present'), remote: count('Remote'), absent: count('Absent'), unknown: count('Not recorded'),
      pending: state.requests.filter(r => r.status === 'Pending').length};
  }
  function validState(s) {
    return s && Array.isArray(s.departments) && s.departments.length &&
      s.departments.every(d => typeof d === 'string' && d.length > 0) &&
      Array.isArray(s.employees) && s.employees.every(e => e && typeof e.id === 'string' && typeof e.name === 'string' && typeof e.role === 'string' && s.departments.includes(e.department) && ATTENDANCE.includes(e.attendance)) &&
      Array.isArray(s.requests) && s.requests.every(r => r && typeof r.id==='string' && s.employees.some(e=>e.id===r.employeeId) && TYPES.includes(r.type) && LEAVE.includes(r.status) && validDate(r.start) && validDate(r.end) && r.start<=r.end) &&
      (s.history===undefined || (Array.isArray(s.history) && s.history.every(r=>r && s.employees.some(e=>e.id===r.employeeId) && validDate(r.date) && ATTENDANCE.includes(r.status)) && new Set(s.history.map(r=>r.employeeId+'|'+r.date)).size===s.history.length)) &&
      Number.isSafeInteger(s.nextEmployee) && s.nextEmployee > 0 && Number.isSafeInteger(s.nextRequest) && s.nextRequest > 0;
  }
  function load(storage) {
    try { const parsed = JSON.parse(storage.getItem(KEY)); if(!validState(parsed)) return seed(); if(parsed.history===undefined) parsed.history=[]; return parsed; }
    catch (_) { return seed(); }
  }
  function save(storage, state) { try { storage.setItem(KEY, JSON.stringify(state)); return true; } catch (_) { return false; } }
  const api = {seed, addDepartment, removeDepartment, renameDepartment, addEmployee, editEmployee, setAttendance, recordAttendance, filterHistory, teamReport, toCsv, addLeave, decideLeave, metrics, load, save, validDate, ATTENDANCE, TYPES, LEAVE};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PeopleDesk = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
