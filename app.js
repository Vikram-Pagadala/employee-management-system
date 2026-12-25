(function () {
  'use strict';
  const M = window.PeopleDesk;
  let state = M.load(localStorage);
  const $ = id => document.getElementById(id);
  const el = (tag, text, cls) => { const node = document.createElement(tag); if(text !== undefined) node.textContent=text; if(cls) node.className=cls; return node; };
  function button(text, fn, cls='btn secondary small') { const node=el('button',text,cls); node.type='button'; node.addEventListener('click',fn); return node; }
  let timer;
  function notify(message) { $('toast').textContent=message; clearTimeout(timer); timer=setTimeout(()=>$('toast').textContent='',4500); }
  function change(fn, success) { try { fn(); const saved=M.save(localStorage,state); render(); notify(saved ? success : success+' (storage unavailable; session only)'); return true; } catch(e) { notify(e.message); return false; } }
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
      const remove=button('Remove empty team',()=>{if(confirm('Remove team '+name+'?'))change(()=>M.removeDepartment(state,name),'Team removed');});remove.disabled=count>0||state.departments.length===1;card.append(remove);cards.append(card);}
  }
  function renderLeave(){
    const body=$('requests');body.replaceChildren();
    for(const request of state.requests.slice().reverse()){
      const row=el('tr');const who=state.employees.find(e=>e.id===request.employeeId);cell(row,request.id+' · '+request.type);cell(row,who.name);cell(row,request.start+' to '+request.end);cell(row).append(el('span',request.status,'pill '+request.status));
      const actions=cell(row);if(request.status==='Pending'){for(const [text,status] of [['Approve','Approved'],['Decline','Declined']]){const b=button(text,()=>change(()=>M.decideLeave(state,request.id,status),'Request '+status.toLowerCase()));b.setAttribute('aria-label',text+' '+request.id);actions.append(b);}}else actions.textContent='Decision recorded';body.append(row);
    }if(!state.requests.length)emptyRow(body,5,'No leave requests.');
  }
  function render(){renderMetrics();renderDirectory();renderTeams();renderLeave();}
  const dialog=$('editor'),form=$('editor-form'),fields=$('fields');let submitForm;
  function field(name,label,type,values,current='') {
    const wrapper=el('label',label); let node;
    if(type==='select'){node=el('select');for(const v of values){node.append(Array.isArray(v)?option(v[0],v[1]):option(v));} if(current)node.value=current;}
    else{node=el('input');node.type=type;node.value=current;if(type==='text')node.maxLength=70;}
    node.name=name;node.required=true; wrapper.append(node);fields.append(wrapper);return node;
  }
  function openDialog(title,builder,handler){$('editor-title').textContent=title;$('form-error').textContent='';fields.replaceChildren();builder();submitForm=handler;dialog.showModal();fields.querySelector('input,select')?.focus();}
  function employeeDialog(person){openDialog(person?'Edit employee':'Add fictional employee',()=>{field('name','Fictional name','text',[],person?.name);field('role','Role','text',[],person?.role);field('department','Team','select',state.departments,person?.department);},data=>person?M.editEmployee(state,person.id,data):M.addEmployee(state,data));}
  $('add-employee').addEventListener('click',()=>employeeDialog());
  $('add-team').addEventListener('click',()=>openDialog('Create team',()=>field('name','Team name','text'),data=>M.addDepartment(state,data.name)));
  $('add-leave').addEventListener('click',()=>{if(!state.employees.length){notify('Add an employee first.');return;}openDialog('New leave request',()=>{field('employeeId','Employee','select',state.employees.map(e=>[e.id,e.name+' ('+e.id+')']));field('type','Leave type','select',M.TYPES);field('start','Start date','date');field('end','End date (inclusive)','date');},data=>M.addLeave(state,data));});
  form.addEventListener('submit',event=>{event.preventDefault();try{submitForm(Object.fromEntries(new FormData(form))); const saved=M.save(localStorage,state);dialog.close();render();notify(saved?'Changes saved':'Changes saved in this session only');}catch(e){$('form-error').textContent=e.message;}});
  for(const id of ['cancel','close-editor']) $(id).addEventListener('click',()=>dialog.close());
  $('search').addEventListener('input',renderDirectory);$('team-filter').addEventListener('change',renderDirectory);
  $('reset').addEventListener('click',()=>{if(confirm('Restore the original demo records and discard local changes?')){state=M.seed();M.save(localStorage,state);$('search').value='';$('team-filter').value='';render();notify('Demo reset');}});
  render();
})();
