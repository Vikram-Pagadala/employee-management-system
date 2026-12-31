(function () {
  'use strict';
  const M = window.PeopleDesk;
  let state = M.load(localStorage);
  const $ = id => document.getElementById(id);
  const el = (tag, text, cls) => { const node = document.createElement(tag); if(text !== undefined) node.textContent=text; if(cls) node.className=cls; return node; };
  function button(text, fn, cls='btn secondary small') { const node=el('button',text,cls); node.type='button'; node.addEventListener('click',fn); return node; }
  let timer;
  function notify(message) { $('toast').textContent=message; clearTimeout(timer); timer=setTimeout(()=>$('toast').textContent='',4500); }
  function change(fn, success) { try { fn(); const saved=M.save(localStorage,state); render(); notify(saved ? success : success+' (storage unavailable; session only)'); globalThis.PortfolioMotion?.feedback($('toast'),saved?'success':'info'); return true; } catch(e) { notify(e.message); globalThis.PortfolioMotion?.feedback($('toast'),'error'); return false; } }
  function option(value, text=value) { const o=el('option',text); o.value=value; return o; }
  function select(values, selected) { const node=el('select'); values.forEach(v=>node.append(option(v))); if(values.includes(selected)) node.value=selected; return node; }
  function cell(row,text) { const td=el('td',text); row.append(td); return td; }
  function emptyRow(parent,count,message) { const row=el('tr'); const td=el('td',message,'empty'); td.colSpan=count; row.append(td); parent.append(row); }
  function renderMetrics() {
    const m=M.metrics(state); $('metrics').replaceChildren();
    for (const [name,value] of [['Employees',m.employees],['Teams',m.teams],['Present or remote',m.present+m.remote],['Pending leave',m.pending]]) {
      const card=el('div',undefined,'metric'); card.append(el('div',undefined,'color'),el('div',name,'key'),el('div',String(value),'number')); $('metrics').append(card);
    }
    $('attendance-bars').replaceChildren();
    for (const [name,count] of [['Present',m.present],['Remote',m.remote],['Absent',m.absent],['Not recorded',m.unknown]]) {
      const line=el('div',undefined,'bar-line'),bar=el('div',undefined,'bar'),fill=el('span');
      bar.setAttribute('aria-hidden','true'); fill.style.width=(m.employees?count/m.employees*100:0)+'%'; bar.append(fill); line.append(el('span',name),bar,el('strong',String(count))); $('attendance-bars').append(line);
    }
  }
  function renderInsight(id, pairs) {
    const target=$(id);target.replaceChildren();const max=Math.max(1,...pairs.map(p=>p[1]));
    for(const [name,count] of pairs){const line=el('div',undefined,'live-chart-row'),track=el('div',undefined,'live-chart-track'),fill=el('span');track.setAttribute('aria-hidden','true');fill.style.width=Math.round(count/max*100)+'%';track.append(fill);line.append(el('span',name),track,el('strong',String(count)));target.append(line);}
  }
  function renderInsights(){
    renderInsight('team-distribution',state.departments.map(name=>[name,state.employees.filter(e=>e.department===name).length]));
    renderInsight('leave-distribution',['Pending','Approved','Declined'].map(status=>[status,state.requests.filter(r=>r.status===status).length]));
  }
  function renderDirectory() {
    const filter=$('team-filter'), selected=filter.value; filter.replaceChildren(option('','All teams'),...state.departments.map(x=>option(x))); if(state.departments.includes(selected)) filter.value=selected;
    const query=$('search').value.toLowerCase().trim();
    const rows=state.employees.filter(e=>(!filter.value||e.department===filter.value)&&[e.id,e.name,e.role].some(v=>v.toLowerCase().includes(query)));
    const body=$('employees'); body.replaceChildren();
    for (const person of rows) {
      const row=el('tr'),wrap=el('div',undefined,'employee'),details=el('div'),initials=person.name.split(/\s+/).slice(0,2).map(p=>p[0].toUpperCase()).join('');
      details.append(el('div',person.name,'name'),el('div',person.id,'id'));wrap.append(el('span',initials,'avatar'),details);cell(row).append(wrap);cell(row,person.department);cell(row,person.role);
      const status=select(M.ATTENDANCE,person.attendance);status.setAttribute('aria-label','Attendance for '+person.name);status.addEventListener('change',()=>change(()=>M.setAttendance(state,person.id,status.value),'Attendance updated'));cell(row).append(status);
      const edit=button('Edit',()=>employeeDialog(person));edit.setAttribute('aria-label','Edit '+person.name);cell(row).append(edit);body.append(row);
    }
    if(!rows.length) emptyRow(body,5,'No employees match this view.');
    $('employee-count').textContent='Showing '+rows.length+' of '+state.employees.length+' employees';
  }
  function renderTeams() {
    const cards=$('team-cards');cards.replaceChildren();
    for(const name of state.departments){const count=state.employees.filter(e=>e.department===name).length,card=el('article',undefined,'teamcard');card.append(el('h3',name),el('div',String(count),'count'),el('p','Employees','caption'));
      const rename=button('Rename',()=>openDialog('Rename team',()=>field('name','Team name','text',[],name),data=>M.renameDepartment(state,name,data.name)));card.append(rename);const remove=button('Remove empty team',()=>{if(confirm('Remove team '+name+'?'))change(()=>M.removeDepartment(state,name),'Team removed');});remove.disabled=count>0||state.departments.length===1;card.append(remove);cards.append(card);}
  }
  function renderLeave(){
    const body=$('requests');body.replaceChildren();
    const filtered=state.requests.filter(r=>!$('leave-filter').value||r.status===$('leave-filter').value);
    for(const request of filtered.slice().reverse()){
      const row=el('tr');const who=state.employees.find(e=>e.id===request.employeeId);cell(row,request.id+' · '+request.type);cell(row,who.name);cell(row,request.start+' to '+request.end);cell(row).append(el('span',request.status,'pill '+request.status));
      const actions=cell(row);if(request.status==='Pending'){for(const [text,status] of [['Approve','Approved'],['Decline','Declined']]){const b=button(text,()=>change(()=>M.decideLeave(state,request.id,status),'Request '+status.toLowerCase()));b.setAttribute('aria-label',text+' '+request.id);actions.append(b);}}else actions.textContent='Decision recorded';body.append(row);
    }if(!filtered.length)emptyRow(body,5,'No leave requests match this view.');
  }
  function currentHistory(){return M.filterHistory(state,{employeeId:$('history-employee').value,date:$('history-date').value});}
  function renderHistory(){
    const filter=$('history-employee'),selected=filter.value;
    filter.replaceChildren(option('','All employees'),...state.employees.map(e=>option(e.id,e.name+' ('+e.id+')')));
    if(state.employees.some(e=>e.id===selected))filter.value=selected;
    const body=$('history-rows');body.replaceChildren();const rows=currentHistory();
    for(const r of rows){const row=el('tr');cell(row,r.date);cell(row,state.employees.find(e=>e.id===r.employeeId).name+' ('+r.employeeId+')');cell(row,r.status);body.append(row);}
    if(!rows.length)emptyRow(body,3,'No records match this view.');
  }
  function reportRows(){return M.teamReport(state,$('report-date').value);}
  function renderReport(){const body=$('report-rows');body.replaceChildren();try{for(const item of reportRows()){const row=el('tr');Object.values(item).forEach(v=>cell(row,String(v)));body.append(row);}}catch(e){emptyRow(body,7,e.message);}}
  function downloadCsv(filename,csv){const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const link=el('a');link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function render(){renderMetrics();renderInsights();renderDirectory();renderTeams();renderHistory();renderLeave();renderReport();globalThis.PortfolioReports?.refresh();}
  const dialog=$('editor'),form=$('editor-form'),fields=$('fields');let submitForm;
  function field(name,label,type,values,current='') {
    const wrapper=el('label',label); let node;
    if(type==='select'){node=el('select');for(const v of values){node.append(Array.isArray(v)?option(v[0],v[1]):option(v));} if(current)node.value=current;}
    else{node=el('input');node.type=type;node.value=current;if(type==='text')node.maxLength=70;}
    node.name=name;node.required=true; wrapper.append(node);fields.append(wrapper);return node;
  }
  function openDialog(title,builder,handler){$('editor-title').textContent=title;$('form-error').textContent='';fields.replaceChildren();builder();submitForm=handler;dialog.showModal();fields.querySelector('input,select')?.focus();}
  function employeeDialog(person){openDialog(person?'Edit employee':'Add sample employee',()=>{field('name','Sample name','text',[],person?.name);field('role','Role','text',[],person?.role);field('department','Team','select',state.departments,person?.department);},data=>person?M.editEmployee(state,person.id,data):M.addEmployee(state,data));}
  $('add-employee').addEventListener('click',()=>employeeDialog());
  $('add-team').addEventListener('click',()=>openDialog('Create team',()=>field('name','Team name','text'),data=>M.addDepartment(state,data.name)));
  $('add-leave').addEventListener('click',()=>{if(!state.employees.length){notify('Add an employee first.');return;}openDialog('New leave request',()=>{field('employeeId','Employee','select',state.employees.map(e=>[e.id,e.name+' ('+e.id+')']));field('type','Leave type','select',M.TYPES);field('start','Start date','date');field('end','End date (inclusive)','date');},data=>M.addLeave(state,data));});
  $('add-attendance').addEventListener('click',()=>{if(!state.employees.length){notify('Add an employee first.');return;}openDialog('Record dated attendance',()=>{field('employeeId','Employee','select',state.employees.map(e=>[e.id,e.name+' ('+e.id+')']));field('date','Date','date',[],$('history-date').value||$('report-date').value);field('status','Status','select',M.ATTENDANCE);},data=>M.recordAttendance(state,data));});
  for(const id of ['history-employee','history-date']) $(id).addEventListener('change',renderHistory);
  $('clear-history').addEventListener('click',()=>{$('history-employee').value='';$('history-date').value='';renderHistory();});
  $('leave-filter').addEventListener('change',renderLeave);$('report-date').addEventListener('change',renderReport);
  $('export-history').addEventListener('click',()=>{const rows=currentHistory();downloadCsv('peopledesk-attendance.csv',M.toCsv(['Date','Employee ID','Sample employee','Status'],rows.map(r=>[r.date,r.employeeId,state.employees.find(e=>e.id===r.employeeId).name,r.status])));notify('Attendance CSV exported');});
  $('export-report').addEventListener('click',()=>{try{const rows=reportRows();downloadCsv('peopledesk-capacity-'+$('report-date').value+'.csv',M.toCsv(['Date','Team','Headcount','Present','Remote','Absent','Unrecorded','Approved leave'],rows.map(r=>[$('report-date').value,...Object.values(r)])));notify('Capacity CSV exported');}catch(e){notify(e.message);}});
  document.querySelectorAll('[data-trigger]').forEach(control=>control.addEventListener('click',()=>$(control.dataset.trigger).click()));
  form.addEventListener('submit',event=>{event.preventDefault();try{submitForm(Object.fromEntries(new FormData(form))); const saved=M.save(localStorage,state);dialog.close();render();notify(saved?'Changes saved':'Changes saved in this session only');}catch(e){$('form-error').textContent=e.message;}});
  for(const id of ['cancel','close-editor']) $(id).addEventListener('click',()=>dialog.close());
  $('search').addEventListener('input',renderDirectory);$('team-filter').addEventListener('change',renderDirectory);
  $('reset').addEventListener('click',()=>{if(confirm('Restore the original sample records and discard local changes?')){state=M.seed();M.save(localStorage,state);$('search').value='';$('team-filter').value='';$('history-employee').value='';$('history-date').value='';$('leave-filter').value='';$('report-date').value='2027-01-04';render();notify('Records reset');}});
  function buildPortfolioReports(){
   return [
    {id:'attendance',title:'Attendance history',dated:true,note:'Filters the recorded attendance date, inclusive; individual current team names and employee names are omitted.',headers:['Date','Employee ID','Status'],rows:state.history.map(r=>({start:r.date,end:r.date,status:r.status,cells:[r.date,r.employeeId,r.status]}))},
    {id:'leave',title:'Leave requests',dated:true,note:'Includes requests whose recorded leave range overlaps the date filter (inclusive). No real salary, contact or personal data is exported.',headers:['From','To','Request ID','Employee ID','Leave type','Status'],rows:state.requests.map(r=>({start:r.start,end:r.end,status:r.status,cells:[r.start,r.end,r.id,r.employeeId,r.type,r.status]}))},
    {id:'directory',title:'Current directory',dated:false,note:'Current employee records have no joining date. Date filtering is unavailable. Only sample employee IDs and attendance status are included.',headers:['Employee ID','Current attendance'],rows:state.employees.map(e=>({status:e.attendance,cells:[e.id,e.attendance]}))}
   ];
  }
  window.addEventListener?.('load',()=>globalThis.PortfolioReports?.mount(document.getElementById('reports'),'PeopleDesk',buildPortfolioReports),{once:true});

  render();
})();
