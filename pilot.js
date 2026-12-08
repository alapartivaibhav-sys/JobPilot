'use strict';

const DAY_MS=24*60*60*1000;
const FRESH_FOR=48*60*60*1000;
const TECHNICAL_EXAMPLES=[
  {
    label:'VersarAI · AI agent evaluation',
    skills:['AI agents','Python','Testing','HTML/CSS'],
    answer:'At VersarAI, I build Python tools to evaluate how AI agents handle user preferences and conflicting instructions. I added JSON validation, regression tests with pytest and Hypothesis, and deterministic HTML reporting to make results reproducible.'
  },
  {
    label:'AirMettle · Accessible analytics',
    skills:['Accessibility','REST APIs','AWS','Cloud infrastructure','Backend'],
    answer:'At AirMettle, I extended REST APIs with structured column metadata so screen readers could announce query results in context. I also debugged integrations between the backend services and AWS.'
  },
  {
    label:'FIRST Robotics · Scouting tools',
    skills:['Python','Flask','SQLAlchemy','Backend','REST APIs','Data analysis','Data visualization','Pandas','NumPy','SQL','Robotics'],
    answer:'For FIRST Robotics, I rebuilt our scouting backend with Python, Flask, and SQLAlchemy, built REST APIs, and optimized the SQL database. I used pandas and NumPy to analyze scouting data from more than 10 events.'
  },
  {
    label:'Rectavia Studio · React storefront',
    skills:['React','Frontend','Tailwind CSS','HTML/CSS'],
    answer:'At Rectavia Studio, I turned Figma prototypes into an in-app purchase storefront with React and Tailwind CSS. The UI presented tiered digital rewards.'
  }
];

function localDate(date=new Date()) {
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
function dateAfter(days, date=new Date()) {
  const future=new Date(date);
  future.setDate(future.getDate()+days);
  return localDate(future);
}
function dateLabel(date) {
  const time=new Date(date+'T12:00:00');
  return Number.isNaN(time.getTime())?'':time.toLocaleDateString(undefined,{month:'short',day:'numeric'});
}

function noteFeedDiscoveries(successes, time=Date.now()) {
  if(!successes.length) return;
  const discoveries=state.discoveries;
  for(const [board,result] of successes) {
    const initialized=discoveries.boards[board]===true;
    for(const job of result.jobs) {
      if(!Object.hasOwn(discoveries.seen,job.id)) discoveries.seen[job.id]=initialized?time:0;
    }
    discoveries.boards[board]=true;
  }
  write('discoveries',discoveries);
}
function isFresh(job,now=Date.now()) {
  const firstSeen=state.discoveries.seen[job.id];
  return firstSeen>0 && now-firstSeen<FRESH_FOR;
}

function plannedFollowUp(entry) {
  if(entry.status!=='submitted'||entry.followedUpAt) return '';
  if(entry.followUpOn) return entry.followUpOn;
  const submitted=new Date(entry.submittedAt || entry.updated);
  return Number.isNaN(submitted.getTime())?'':dateAfter(7,submitted);
}
function dueFollowUps(today=localDate()) {
  return Object.values(state.tracking)
    .filter(entry=>{const day=plannedFollowUp(entry);return day && day<=today;})
    .sort((a,b)=>plannedFollowUp(a).localeCompare(plannedFollowUp(b)));
}
function activeApplications() {
  return Object.values(state.tracking).filter(entry=>['draft','opened'].includes(entry.status))
    .sort((a,b)=>b.updated.localeCompare(a.updated));
}
function recommendedActions(jobs) {
  return jobs.filter(job=>!state.tracking[job.id] && getMatch(job).matches.length>=2)
    .sort((a,b)=>Number(Boolean(state.saved[b.id]))-Number(Boolean(state.saved[a.id]))||rank(b)-rank(a)||getMatch(b).matches.length-getMatch(a).matches.length);
}
function primaryQueue(jobs) {
  const pending=activeApplications();
  const due=dueFollowUps();
  const recommendations=recommendedActions(jobs);
  const batch=Math.min(3,recommendations.length);
  const rows=[
    ...due.map(entry=>({job:entry.job,kind:'follow-up',reason:'Follow-up due '+dateLabel(plannedFollowUp(entry))})),
    ...pending.map(entry=>({job:entry.job,kind:'resume',reason:entry.status==='opened'?'Employer form opened':'Draft ready to review'})),
    ...recommendations.slice(0,1).map(job=>({job,kind:'prepare',reason:getMatch(job).matches.slice(0,3).join(' · ')}))
  ];
  const fresh=jobs.filter(job=>isFresh(job)).length;
  const since=Date.now()-7*DAY_MS;
  const submitted=Object.values(state.tracking).filter(entry=>entry.submittedAt && Date.parse(entry.submittedAt)>=since).length;
  return `<section class="pilot-queue" aria-labelledby="queue-heading">
    <div class="queue-head"><div><h2 id="queue-heading">Up next</h2><p>Your next steps for roles worth pursuing.</p></div><span class="weekly-count"><strong>${submitted}</strong> submitted in 7 days</span></div>
    ${rows.length?'<div class="queue-rows">'+rows.slice(0,3).map(({job,kind,reason})=>`
      <div class="queue-row">${logo(job)}<div><strong>${escape(job.company)} <span class="queue-role">${escape(job.title)}</span></strong><small>${escape(reason)}</small></div>
      ${action(kind==='follow-up'?'follow-up':'apply',{'follow-up':'Follow up',resume:'Continue',prepare:'Build kit'}[kind],'secondary',job.id)}</div>`).join('')+'</div>':
      '<p class="queue-empty">Save a role or add a posting to start your queue.</p>'}
    <div class="actions queue-link">
      ${batch>=2?action('batch-kit','Prepare '+batch+' application kits','quiet'):''}
      ${rows.length>3?'<button class="quiet" data-view="tracker">See all applications</button>':''}
      ${fresh?action('scope','See '+fresh+' newly found '+(fresh===1?'role':'roles'),'quiet','fresh'):''}
    </div>
  </section>`;
}
function buildBatch() {
  const jobs=recommendedActions(getVisible(state.results)).slice(0,3);
  if(!jobs.length) return;
  const updated=new Date().toISOString();
  for(const job of jobs) state.tracking[job.id]={job,status:'draft',draft:evidenceKit(job).draft,updated};
  write('tracking',state.tracking);
  navigate('tracker');
  toast(jobs.length+' application '+(jobs.length===1?'kit':'kits')+' ready to review.');
}

function evidenceKit(job) {
  const {matches,gaps}=getMatch(job);
  const isOriginal=state.profile.resume===STARTER_PROFILE.resume;
  const examples=isOriginal?TECHNICAL_EXAMPLES.map(example=>({...example,overlap:example.skills.filter(skill=>matches.includes(skill))}))
    .filter(example=>example.overlap.length).sort((a,b)=>b.overlap.length-a.overlap.length).slice(0,2):[];
  const evidence=examples.map(example=>({label:example.label,text:example.answer,overlap:example.overlap}));
  if(!evidence.length) {
    for(const skill of matches) {
      const text=resumeEvidence(skill);
      if(!text || evidence.some(example=>example.text===text)) continue;
      evidence.push({label:isOriginal?'Résumé skill':'Résumé excerpt',text:isOriginal?skill+' — '+text:text,overlap:[skill]});
      if(evidence.length>=2) break;
    }
  }
  const draft=evidence.length
    ? 'I’m interested in the '+job.title+' role at '+job.company+'. My background includes '+matches.slice(0,4).join(', ')+'.\n\n'+evidence.map(example=>example.text).join('\n\n')
    : '';
  return {evidence, gaps, draft};
}
function kitMarkup(job) {
  const {evidence,gaps}=evidenceKit(job);
  return `<section class="kit-block" aria-label="Role-specific preparation">
    <h3>What to lead with</h3>
    ${evidence.length?evidence.map((example,index)=>`<div class="kit-example"><strong>${escape(example.label)}</strong><small>${escape(example.overlap.join(' · '))}</small>
       <p>${escape(example.text)}</p>${action('copy-evidence','Copy example','secondary',job.id+'|'+index)}</div>`).join(''):'<p>Add relevant experience to your profile to generate role-specific examples.</p>'}
    ${gaps.length?'<h3>Check before applying</h3><p>The posting mentions '+escape(gaps.slice(0,5).join(', '))+'. Review which skills are required and which are preferred.</p>':''}
  </section>`;
}

function applicationStatusPatch(entry,status,now=new Date()) {
  if(status==='submitted' && !entry.submittedAt) return {status,submittedAt:now.toISOString(),followUpOn:dateAfter(7,now)};
  return {status};
}
function followUpDraft(entry) {
  const {company,title}=entry.job;
  const submitted=new Date(entry.submittedAt||entry.updated);
  const date=Number.isNaN(submitted.getTime())?'recently':'on '+submitted.toLocaleDateString(undefined,{month:'long',day:'numeric'});
  const name=state.profile.name.trim();
  return 'Hi '+company+' recruiting team,\n\nI applied for the '+title+' position '+date+' and wanted to follow up. I’m still interested in the role and would appreciate any update you can share about the timeline. I’m happy to provide anything else that would help.\n\nThanks'+(name?',\n'+name:'.');
}
function followUpSheet(job) {
  const entry=state.tracking[job.id];
  if(!entry) return;
  state.active={type:'follow-up',id:job.id};
  const due=plannedFollowUp(entry);
  openSheet(job.company,'Follow up',`<p>${escape(job.title)}</p>
    ${entry.followedUpAt?'<div class="status-notice">Follow-up marked sent.</div>':''}
    <form id="follow-up-form" data-id="${escape(job.id)}">
    <label class="form-label">Follow-up date<input name="date" type="date" value="${escape(due||entry.followUpOn||localDate())}" required></label>
    <div class="actions"><button class="secondary" type="submit">Save date</button>${action('calendar','Add to calendar','secondary',job.id)}</div></form>
    <h3>Follow-up message</h3><label class="form-label">Editable draft<textarea id="follow-up-draft" maxlength="10000">${escape(entry.followUpDraft??followUpDraft(entry))}</textarea></label>
    <div class="actions">${action('copy-follow-up','Copy message','primary')}${!entry.followedUpAt?action('follow-up-sent','Mark as sent','quiet',job.id):''}</div>`);
}
function calendarFile(job,day) {
  const date=new Date(day+'T12:00:00');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||Number.isNaN(date.getTime())||localDate(date)!==day) return toast('Choose a valid follow-up date.');
  const encode=text=>String(text).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/[;,]/g,'\\$&');
  const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
  const uid='follow-up-'+encodeURIComponent(job.id)+'@jobpilot.local';
  const start=day.replace(/-/g,'')+'T090000';
  const end=day.replace(/-/g,'')+'T091500';
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//JobPilot//Application reminders//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+uid,
    'DTSTAMP:'+stamp,'DTSTART:'+start,'DTEND:'+end,'SUMMARY:'+encode('Follow up with '+job.company),
    'DESCRIPTION:'+encode(job.title+(job.url?'\n'+job.url:'')),'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:-PT15M','DESCRIPTION:Application follow-up','END:VALARM',
    'END:VEVENT','END:VCALENDAR'];
  const file=new Blob([lines.join('\r\n')+'\r\n'],{type:'text/calendar;charset=utf-8'});
  const url=URL.createObjectURL(file);
  const link=document.createElement('a');
  link.href=url;
  link.download='JobPilot-follow-up.ics';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
  toast('Open the calendar file to add your reminder.');
}

const ANSWER_GROUPS=[
  ['graduation','Expected graduation date',['when do you graduate','expected graduation date','expected graduation','what is your expected graduation date','when will you graduate','anticipated graduation date','anticipated graduation','what is your anticipated graduation date','expected graduation month and year','what is your expected graduation month and year','when is your expected graduation date']],
  ['school','University',['university','school name','current university','what school do you attend','what university do you attend','college or university','what is the name of your university','what is your current university']],
  ['major','Major or field of study',['major','field of study','major or field of study','what is your major','what is your field of study','what are you studying']],
  ['portfolio','Portfolio URL',['portfolio url','portfolio link','link to your portfolio','please provide a link to your portfolio']],
  ['github','GitHub URL',['github','github url','github profile','github link','please provide a link to your github','link to your github']]
];
function normalizedQuestion(question) {
  return question.toLocaleLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}+#]+/gu,' ').trim();
}
function answerKey(question) {
  const normalized=normalizedQuestion(question);
  const core=normalized.replace(/^(?:what is |please (?:enter|provide|list) |enter |provide |list )?(?:your |the )/,'');
  const group=ANSWER_GROUPS.find(([,label,variants])=>[normalized,core].some(value=>normalizedQuestion(label)===value||variants.includes(value)));
  return group?'common:'+group[0]:'question:'+normalized;
}
function initialAnswers() {
  return {
    'common:graduation':{question:'Expected graduation date',answer:'June 2029'},
    'common:school':{question:'University',answer:'University of Washington'},
    'common:major':{question:'Major or field of study',answer:'Informatics'}
  };
}
function answerRows(questions) {
  const seen=new Set();
  return questions.split(/\n/).map(line=>line.replace(/^\s*(?:\d+[.)]|[-•*])\s+/,'').trim().replace(/\s*\*+$/,''))
    .filter(Boolean).slice(0,15).flatMap(question=>{
      const key=answerKey(question);
      if(key==='question:'||seen.has(key)) return [];
      seen.add(key);
      const entry=Object.hasOwn(state.answers,key)?state.answers[key]:null;
      return [{question,key,entry}];
    });
}
function answerMemory(job) {
  state.active={type:'answers',id:job?.id||''};
  const context=job?state.tracking[job.id]||{}:{};
  const pending=job?(context.screeningQuestions||''):state.answerQuestions;
  openSheet(job?.company||'Application workspace','Answer once',`
    <p>Paste screening questions from an application. Review and copy your saved answers, or save a new answer for future forms.</p>
    <form id="answer-questions" data-id="${escape(job?.id||'')}">
      <label class="form-label">Employer questions <span class="help">One per line. For example, “When do you graduate?”</span>
        <textarea name="questions" maxlength="4500" placeholder="When do you graduate?&#10;What is your GitHub URL?">${escape(pending)}</textarea>
      </label>
      <div class="actions"><button class="primary" type="submit">Find my answers</button>${job?action('apply','Back to kit','quiet',job.id):''}</div>
    </form>
    <div id="answer-results"></div>
    <details><summary>Collect questions from an employer form</summary>
      <p>Save the collector as a browser bookmark. Run it on an open Greenhouse, Ashby, or Lever form, then paste the copied questions above. It reads field labels.</p>
      ${action('copy-collector','Copy bookmark code','secondary')}
    </details>
    <details><summary>Manage saved answers (${Object.keys(state.answers).length})</summary>
      ${Object.entries(state.answers).map(([key,row])=>`<div class="copy-row"><span><strong>${escape(row.question)}</strong><small>${escape(row.answer)}</small></span>${action('answer-edit','Edit','secondary',key)}</div>`).join('')||'<p>No saved answers yet.</p>'}
      <div class="actions">${action('answer-add','Add an answer','secondary')}</div>
    </details>`);
  drawAnswers(pending);
}
function drawAnswers(questions) {
  const rows=answerRows(questions);
  state.active.rows=rows;
  const matched=rows.filter(row=>row.entry).length;
  el('answer-results').innerHTML=rows.length?`<h3>${matched} of ${rows.length} answers ready</h3>${rows.map(({question,key,entry},index)=>`
    <div class="kit-example"><strong>${escape(question)}</strong>
     ${entry?`<p class="remembered-answer">${escape(entry.answer)}</p><div class="actions">${action('answer-copy','Copy answer','primary',key)}${action('answer-edit','Edit','quiet',key)}</div>`
      :`<p>No saved answer for this question.</p>${action('answer-new','Write and save','secondary',String(index))}`}
    </div>`).join('')}`:'';
}
function rememberQuestion(job,questions) {
  if(job) updateApplication(job,{screeningQuestions:questions},false);
  else {state.answerQuestions=questions;write('answer-questions',questions);}
}
function answerEditor(question='',key='') {
  const context=state.active?.id||'';
  const saved=key&&Object.hasOwn(state.answers,key)?state.answers[key]:null;
  state.active={type:'answer-editor',id:context};
  openSheet('Answer once',saved?'Edit saved answer':'Save an answer',`
    <form id="answer-editor" data-id="${escape(context)}" data-key="${escape(key)}">
      <label class="form-label">Reusable question<input name="question" required maxlength="220" value="${escape(saved?.question||question)}"></label>
      <label class="form-label">Your answer<textarea name="answer" required maxlength="4000">${escape(saved?.answer||'')}</textarea></label>
      <p>Save an answer you’d give to multiple employers. Keep company-specific responses in the application kit.</p>
      <div class="help" id="answer-error" aria-live="polite"></div>
      <div class="actions"><button class="primary" type="submit">Save answer</button>${action('answers','Back','quiet',context)}${saved?action('answer-remove','Remove answer','quiet danger',key):''}</div>
    </form>`);
}
function storeAnswer(form) {
  const question=form.elements.question.value.trim();
  const answer=form.elements.answer.value.trim();
  const key=answerKey(question);
  const previous=form.dataset.key;
  if(!answer||key==='question:') return;
  if(key!==previous&&Object.hasOwn(state.answers,key)) {
    el('answer-error').textContent='An answer already exists for this question. Edit the saved answer to update it.';
    return;
  }
  if(previous&&key!==previous) delete state.answers[previous];
  state.answers[key]={question,answer};
  write('answers',state.answers);
  answerMemory(findJob(form.dataset.id));
  toast('Answer saved for future forms.');
}

function listedEducation(job) {
  if(job.education) return job.education;
  if(/\b(?:ph\.?d\.?|doctoral|doctorate|master['’]?s|graduate student)\b/i.test(job.title)) return 'Graduate';
  if(/\bhigh school\b/i.test(job.title)) return 'High school';
  return '';
}

function collectEmployerQuestions(hosts) {
  if(!hosts.includes(location.hostname)) {
    alert('Open a supported employer application form before using the collector.');
    return;
  }
  const fields=[...document.querySelectorAll('form input,form textarea,form select')];
  const labels=new Set();
  for(const field of fields) {
    if(!field.getClientRects().length||['hidden','file','password','submit','button'].includes(field.type)) continue;
    const label=Array.from(field.labels||[],item=>item.textContent).join(' ')||field.getAttribute('aria-label');
    const question=label?.replace(/\s+/g,' ').replace(/\s*\*+\s*$/,'').trim();
    if(question&&question.length<=220) labels.add(question);
  }
  const text=[...labels].slice(0,15).join('\n');
  if(!text) {
    alert('Open the application form first, or copy its questions manually.');
    return;
  }
  const manual=()=>prompt('Copy these application questions, then paste them into JobPilot.',text);
  if(navigator.clipboard) navigator.clipboard.writeText(text).then(()=>alert('Questions copied. Paste them into Answer once in JobPilot.'),manual);
  else manual();
}
function collectorBookmark() {
  return 'javascript:'+encodeURIComponent('('+collectEmployerQuestions.toString()+')('+JSON.stringify(formHosts)+');void 0');
}
