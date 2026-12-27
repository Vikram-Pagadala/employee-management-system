/* Accessible, browser-local first-visit product tour. No external dependencies. */
(function(){
  'use strict';
  const config={"key": "peopledesk-tour.v1", "mode": "anchor", "steps": [["Welcome to PeopleDesk", "Explore employee administration using sample records. Changes stay in this browser. Never enter real HR or personal information; Public access does not protect private data; no server or payroll processing is included.", "overview"], ["Read your workforce overview", "See employee, team, attendance and pending-leave totals. Ten core workflow shortcuts lead to working tools.", "overview"], ["Manage employees and teams", "Add an employee sample, search the directory, edit role or team, and set manual attendance. Create, rename or remove empty teams; linked records are protected.", "directory"], ["Record dated attendance", "Record one entry per employee and date. A repeat updates that date; the manual snapshot stays independent. Filter and export attendance history as CSV.", "attendance-history"], ["Review leave requests", "Submit a sample inclusive date-range request, then approve or decline it. These actions are stored locally.", "leave"], ["Report capacity and reset", "Pick a report date and export team headcount, attendance and approved-leave overlaps. Reset records restores the supplied dataset after confirmation.", "reports"]]};
  const init=(doc,win)=>{
    const $=id=>doc.getElementById(id),dialog=$('tour-dialog'),opener=$('tour-open');
    if(!dialog||!opener)return;
    let current=0,returnTo=null,leavingFor=null;
    const seen=()=>{try{return win.localStorage.getItem(config.key)==='seen'}catch{return false}};
    const remember=()=>{try{win.localStorage.setItem(config.key,'seen')}catch{/* storage disabled */}};
    function render(){
      const step=config.steps[current];
      $('tour-progress').textContent='Step '+(current+1)+' of '+config.steps.length;
      $('tour-heading').textContent=step[0];$('tour-description').textContent=step[1];
      $('tour-back').disabled=current===0;
      $('tour-next').textContent=current===config.steps.length-1?'Finish walkthrough':'Next →';
      $('tour-heading').focus();
    }
    function open(){
      if(dialog.open)return;
      current=0;returnTo=doc.activeElement;leavingFor=null;
      dialog.showModal();render();
    }
    function finish(){remember();if(dialog.open)dialog.close()}
    opener.addEventListener('click',open);
    $('tour-back').addEventListener('click',()=>{if(current>0){current--;render()}});
    $('tour-next').addEventListener('click',()=>{if(current===config.steps.length-1)finish();else{current++;render()}});
    $('tour-skip').addEventListener('click',finish);$('tour-close').addEventListener('click',finish);
    $('tour-explore').addEventListener('click',()=>{leavingFor=config.steps[current][2];finish()});
    dialog.addEventListener('cancel',event=>{event.preventDefault();finish()});
    dialog.addEventListener('close',()=>{
      remember();
      if(leavingFor){
        const key=leavingFor;leavingFor=null;
        const target=config.mode==='button'?doc.querySelector('[data-view="'+key+'"]'):doc.querySelector('a[href="#'+key+'"]');
        if(target){target.click();target.focus()}else if(config.mode==='anchor')win.location.hash=key;
      }else if(returnTo&&typeof returnTo.focus==='function'&&returnTo!==doc.body){returnTo.focus()}
      else opener.focus();
    });
    if(!seen()&&!doc.body?.classList?.contains('workspace-locked'))open();
    doc.addEventListener?.('workspace:opened',()=>{if(!seen())open();});
    return {open,finish,current:()=>current};
  };
  if(typeof module!=='undefined'&&module.exports)module.exports={config,init};
  else if(typeof document!=='undefined'){
    if(document.readyState==='complete')init(document,window);
    else document.addEventListener('DOMContentLoaded',()=>init(document,window),{once:true});
  }
})();
