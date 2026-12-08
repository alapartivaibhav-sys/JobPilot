'use strict';

const el = id => document.getElementById(id);
const icons = {
  plane:'<path d="m22 2-7 20-4-9-9-4L22 2Z"/><path d="m22 2-11 11"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
  bookmark:'<path d="M6 5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16l-6-4-6 4V5Z"/>',
  briefcase:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13a20 20 0 0 0 18 0M12 13v2"/>',
  user:'<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2"/>',
  refresh:'<path d="M20 11a8 8 0 0 0-14-4L3 10m0-5v5h5m-4 3a8 8 0 0 0 14 4l3-3m0 5v-5h-5"/>',
  spark:'<path d="M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10Z"/>',
  chevron:'<path d="m9 18 6-6-6-6"/>', pin:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4m8-4v4"/>',
  sliders:'<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.5" fill="white"/><circle cx="15" cy="17" r="2.5" fill="white"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', x:'<path d="m6 6 12 12M18 6 6 18"/>'
};
const icon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[name] || '')+'</svg>';
const escape = value => String(value ?? '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem('jobpilot.'+key)) ?? fallback; }
  catch { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem('jobpilot.'+key, JSON.stringify(value)); return true; }
  catch { toast('Browser storage is unavailable or full. Changes will last for this session.'); return false; }
}
const defaultFilters = {location:'Seattle area', focus:'Any technical role', term:'Any term', minimum:0, education:'Undergraduate fit'};
const state = {
  view:'discover', scope:'all', sort:'match', filters:{...defaultFilters,...read('filters',{})},
  profile:{...STARTER_PROFILE,...read('profile',{})}, custom:read('custom',[]), saved:read('saved',{}),
  tracking:read('tracking',{}), cache:read('feeds',{}), discoveries:read('discoveries',{boards:{},seen:{}}),
  answers:read('answers',initialAnswers()), answerQuestions:read('answer-questions',''), results:[], refreshing:false, refreshRequested:false, feedback:read('refresh-outcome',null), active:null
};
const nav = [['discover','compass','Discover'],['saved','bookmark','Saved'],['tracker','briefcase','Applications'],['profile','user','Profile']];
const aliases = {
 'HTML/CSS':['html/css','html','css'], 'REST APIs':['rest api','rest apis','restful api','restful apis'],
 'Testing':['testing','tests','pytest','hypothesis','test automation'], 'Backend':['backend','back-end','server-side','server development'],
 'Frontend':['frontend','front-end','client-side'], 'AI agents':['ai agents','ai agent','agentic ai'],
 'Data analysis':['data analysis','data analytics'], 'Data visualization':['data visualization','matplotlib','plotly'],
 'Cloud infrastructure':['cloud infrastructure','aws','azure','gcp'], 'Full stack':['full stack','full-stack','fullstack'],
 'Accessibility':['accessibility','accessible','screen reader','screen-reader'], 'React':['react','react.js','reactjs'],
 'Go':['golang','Go'], 'C':['C'], 'R':['R'], 'Linux':['linux','unix']
};
const profileFields = [['name','Full name'],['email','Email'],['phone','Phone'],['location','City and state'],['linkedin','LinkedIn']];
let toastTimer;
function toast(message) {
  const node = el('toast');
  (el('sheet').open ? el('sheet') : document.body).append(node);
  node.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { node.textContent = ''; }, 2500);
}
function skillPattern(term, sensitive=false) {
  const quoted = [...term].map(char => '+*?.[\\^$(){}|]'.includes(char) ? '\\'+char : char).join('');
  return new RegExp('(^|[^a-zA-Z0-9+#])'+quoted+'(?=$|[^a-zA-Z0-9+#])',sensitive?'':'i');
}
function hasSkill(skill, content) {
  return (aliases[skill] || [skill]).some(term => skillPattern(term,['Go','C','R'].includes(term)).test(content));
}
function resumeEvidence(skill) {
  if (state.profile.resume === STARTER_PROFILE.resume) return EVIDENCE.find(([term])=>term===skill)?.[1] || '';
  const sentence = state.profile.resume.split(/\n+|(?<=\.)\s+/).find(line=>hasSkill(skill,line));
  return sentence?.trim().slice(0,200) || '';
}
function getMatch(job) {
  const matches = job.skills.filter(skill => hasSkill(skill,state.profile.resume));
  return {matches,gaps:job.skills.filter(skill=>!matches.includes(skill)),score:job.skills.length ? Math.round(100*matches.length/job.skills.length) : null};
}
function rank(job) { return getMatch(job).score ?? -1; }
function scoreMarkup(score) {
  return score === null ? '<span class="score low">Unscored</span>' : '<span class="score '+(score>=75?'':score>=45?'medium':'low')+'">'+score+'% match</span>';
}
function rebuild() {
  const successful = new Set(Object.keys(state.cache));
  const jobs = new Map(SEED_JOBS.filter(job=>!successful.has(job.board)).map(job=>[job.id,job]));
  for(const result of Object.values(state.cache)) for(const job of result.jobs) jobs.set(job.id,job);
  for(const job of state.custom) jobs.set(job.id,job);
  state.results = [...jobs.values()];
}
function findJob(id) { return state.results.find(job=>job.id===id) || state.saved[id] || state.tracking[id]?.job; }
function isSeattle(job) { return /seattle|bellevue|redmond|issaquah|kirkland|bothell|everett|renton|tacoma/i.test(job.location); }
function getVisible(source) {
  let jobs = source.slice();
  if(state.view==='discover') jobs = jobs.filter(job=>{
    if (state.scope==='remote' && job.mode!=='Remote') return false;
    if (state.scope!=='remote' && state.filters.location==='Seattle area' && !isSeattle(job) && job.mode!=='Remote' && !job.custom) return false;
    if (state.scope==='summer' && job.term!=='Summer 2027') return false;
    if (state.scope==='strong' && rank(job)<75) return false;
    if (state.scope==='fresh' && !isFresh(job)) return false;
    if(state.filters.education==='Undergraduate fit'&&listedEducation(job)) return false;
    return (state.filters.focus==='Any technical role'||state.filters.focus===job.kind)
      && (state.filters.term==='Any term'||state.filters.term===job.term)
      && (!state.filters.minimum||rank(job)>=state.filters.minimum);
  });
  return jobs.sort((a,b)=>state.sort==='recent' ? (b.date||'').localeCompare(a.date||'')||rank(b)-rank(a) : rank(b)-rank(a));
}
function action(name, label, cls='secondary', id='', glyph='') {
  return '<button type="button" class="'+cls+'" data-action="'+name+'"'+(id?' data-id="'+escape(id)+'"':'')+'>'+(glyph?icon(glyph):'')+escape(label)+'</button>';
}
function tag(value, neutral=false) { return '<span class="skill'+(neutral?' neutral':'')+'">'+escape(value)+'</span>'; }
function logo(job) { return '<span class="logo '+escape(job.color)+'" aria-hidden="true">'+escape(job.mark || job.company[0])+'</span>'; }
function safeUrl(value) {
  try { const url = new URL(value); return url.protocol==='https:' && !url.username && !url.password ? url.href : ''; }
  catch { return ''; }
}
function renderNav() {
  const markup = nav.map(([id,glyph,label])=>{
    const count = id==='saved'?Object.keys(state.saved).length:id==='tracker'?Object.keys(state.tracking).length:0;
    return '<button class="nav-item'+(state.view===id?' current':'')+'" data-view="'+id+'"'+(state.view===id?' aria-current="page"':'')+'>'+icon(glyph)+'<span>'+label+'</span>'+(count?'<span class="nav-count">'+count+'</span>':'')+'</button>';
  }).join('');
  el('desktop-nav').innerHTML=markup;
  el('mobile-nav').innerHTML=markup;
  el('top-title').textContent=nav.find(([id])=>id===state.view)[2];
  const initials=state.profile.name.trim().split(/\s+/).map(part=>part[0]).filter(Boolean).slice(0,2).join('').toUpperCase() || 'JP';
  el('side-name').textContent=state.profile.name || 'Your profile';
  el('initials').textContent=initials;
  el('top-avatar').textContent=initials;
}
function cardLocation(job) {
  const locations=job.location.split(/;| · /).map(value=>value.trim());
  const local=locations.find(location=>isSeattle({location}));
  return locations.length>1 && local ? local+' + '+(locations.length-1)+' '+(locations.length===2?'location':'locations') : job.location;
}
function card(job) {
  const match=getMatch(job);
  const isSaved=!!state.saved[job.id];
  const id=escape(job.id);
  const chips=match.matches.length?match.matches.slice(0,3).map(k=>tag(k)).join(''):job.skills.slice(0,3).map(k=>tag(k,true)).join('');
  return `<article class="card"><div class="card-top">${logo(job)}<span class="company">${escape(job.company)}</span>${scoreMarkup(match.score)}</div>
    <h3><button class="title-button" data-action="details" data-id="${id}">${escape(job.title)}</button></h3>
    <div class="meta"><span>${icon('pin')}${escape(cardLocation(job))}</span><span>${icon('calendar')}${escape(job.term)}</span>${job.pay?'<span>'+escape(job.pay)+'</span>':''}${isFresh(job)?'<span class="fresh-label">Newly found</span>':''}</div>
    <div class="skills">${chips || tag(job.kind,true)}</div>
    <div class="card-bottom">
      <button class="icon-button ${isSaved?'saved':''}" data-action="save" data-id="${id}" aria-pressed="${isSaved}" aria-label="${isSaved?'Remove saved job':'Save for later'}" title="${isSaved?'Remove saved job':'Save for later'}">${icon('bookmark')}</button>
      ${action('details','Match details','quiet',job.id)}
      ${action('apply',state.tracking[job.id]?'Application':'Apply','primary',job.id)}
    </div></article>`;
}
function empty(title, message, button='') {
  return '<div class="empty">'+icon('compass')+'<h3>'+escape(title)+'</h3><p>'+escape(message)+'</p>'+button+'</div>';
}
function heading(title,description) { return '<section class="page-heading"><h1>'+escape(title)+'</h1><p>'+escape(description)+'</p></section>'; }
function list(jobs) { return '<div class="cards">'+jobs.map(card).join('')+'</div>'; }
function discover() {
  const jobs=getVisible(state.results);
  const strong=jobs.filter(job=>rank(job)>=75).length;
  const name=state.profile.name.trim().split(/\s+/)[0];
  const scopes=[['all','All roles'],['summer','Summer 2027'],['strong','Strong matches'],['remote','Remote']];
  if(state.scope==='fresh'||state.results.some(job=>isFresh(job))) scopes.push(['fresh','Newly found']);
  const isFiltered=Object.keys(defaultFilters).some(key=>state.filters[key]!==defaultFilters[key]);
  const filters=action('filters',isFiltered?'Filters on':'Filters','pill'+(isFiltered?' active':''),'','sliders');
  const top=jobs.slice().sort((a,b)=>rank(b)-rank(a))[0];
  const heroTitle=strong?strong+' strong '+(strong===1?'match':'matches'):jobs.length?'Explore your matches':'Find your next role';
  return `<section class="welcome"><div><h1>${name?'Hi, '+escape(name)+'.':'Welcome to JobPilot.'}</h1><p>Turn the right internships into applications.</p></div></section>
  <section class="hero"><div class="hero-copy"><div class="hero-label">${icon('spark')} RÉSUMÉ MATCHING</div><h2>${heroTitle}</h2><p>See where your experience fits the role.</p>
  <button class="hero-button" data-action="${top?'details':'add'}" ${top?'data-id="'+escape(top.id)+'"':''}>${top?'See top match':'Add a posting'}</button></div>
  <div class="hero-art" aria-hidden="true"><div class="orbit"></div><div class="hero-plane">${icon('plane')}</div></div></section>
  <section class="memory-strip"><span class="memory-icon">${icon('spark')}</span><div><strong>Answer once</strong><small>Reuse answers from one application to the next.</small></div>${action('answers','Find answers','secondary')}</section>
  ${primaryQueue(jobs)}
  <div class="toolbar" aria-label="Job filters">${scopes.map(([id,label])=>'<button class="pill'+(state.scope===id?' active':'')+'" aria-pressed="'+(state.scope===id)+'" data-action="scope" data-id="'+id+'">'+label+'</button>').join('')}
  ${filters}${action('add','Add posting','pill add-job','','plus')}</div>
  <section class="feed-refresh" aria-label="Employer feed status"><span id="feed-status" role="status">${escape(refreshStatus())}</span>${action('refresh','Refresh jobs','secondary','','refresh')}</section>
  <section aria-label="Recommended jobs"><div class="section-head"><div><h2>Recommended</h2><p>${jobs.length} ${jobs.length===1?'role':'roles'} · ${state.scope==='remote'?'Remote':escape(state.filters.location)}</p></div>
  <select id="sort" class="sort-box" aria-label="Sort recommendations"><option value="match" ${state.sort==='match'?'selected':''}>Best match</option><option value="recent" ${state.sort==='recent'?'selected':''}>Newest first</option></select></div>
  ${jobs.length?list(jobs):empty('No roles match these filters','Try another filter or add a posting.',action('reset-filters','Clear filters'))}</section>
  <p class="source-state">JobPilot checks employer boards every five minutes while open.</p>`;
}
function savedPage() {
  const jobs=getVisible(Object.values(state.saved).map(job=>findJob(job.id)));
  return heading('Saved','Keep a shortlist of roles you want to revisit.') + (jobs.length?list(jobs):empty('Your shortlist is empty','Save any recommendation to come back to it later.','<button class="primary" data-view="discover">Discover roles</button>'));
}
const statusLabels = {draft:'Draft ready',opened:'Employer form opened',submitted:'Submitted',interview:'Interview',closed:'Closed'};
function trackerPage() {
  const entries=Object.values(state.tracking).sort((a,b)=>b.updated.localeCompare(a.updated));
  return heading('Applications','Pick up where you left off and track your progress.') + (entries.length?entries.map(item=>`
  <article class="panel tracker-item">${logo(item.job)}<div><h2>${escape(item.job.title)}</h2><p>${escape(item.job.company)} · ${escape(item.job.location)}</p><span class="state-badge">${statusLabels[item.status]}</span>${plannedFollowUp(item)?'<span class="state-badge follow-badge">Follow up '+escape(dateLabel(plannedFollowUp(item)))+'</span>':''}</div>
  <div class="actions"><label><span class="help">Update status</span><br><select class="sort-box" data-status="${escape(item.job.id)}">${Object.entries(statusLabels).map(([key,label])=>'<option value="'+key+'" '+(key===item.status?'selected':'')+'>'+label+'</option>').join('')}</select></label>
  ${item.status==='submitted'?action('follow-up','Follow up','secondary',item.job.id):''}${action('apply','Open kit','secondary',item.job.id)}</div></article>`).join(''):empty('No applications yet','Choose Apply on a role to create a draft.','<button class="primary" data-view="discover">Discover roles</button>'));
}
function profilePage() {
  const skills=EVIDENCE.map(([skill])=>skill).filter(skill=>hasSkill(skill,state.profile.resume));
  return heading('Profile','Manage the résumé and details JobPilot uses for matching and applications.')+`
  <form id="profile-form">
  <section class="panel"><h2>Résumé</h2><p>Import a PDF or text file, or edit the résumé text directly. Imports stay in this browser.</p>
  <label class="form-label">Import a résumé<input type="file" id="resume-file" accept=".pdf,.txt,application/pdf,text/plain"></label>
  <label class="form-label">Résumé text<textarea class="resume-text" name="resume" required maxlength="70000">${escape(state.profile.resume)}</textarea></label>
  <div class="skills">${skills.slice(0,17).map(skill=>tag(skill)).join('')}</div>
  <div class="profile-status" id="profile-status" aria-live="polite"></div>
  </section><section class="panel"><h2>Application details</h2><p>Review what JobPilot will use in application drafts and autofill.</p>
  <div class="profile-grid">${profileFields.map(([key,label])=>'<label class="form-label">'+label+'<input name="'+key+'" '+(key==='email'?'type="email" ':key==='phone'?'type="tel" ':'')+'maxlength="250" value="'+escape(state.profile[key])+'"></label>').join('')}</div>
  <div class="actions"><button class="primary" type="submit">Save profile</button></div></section></form>
  <section class="panel"><h2>Autofill preview</h2><p>Try the application helper with a sample form.</p>${action('demo','Try autofill')}</section>
  <section class="panel"><h2>Use JobPilot on your phone</h2><p>On iPhone, open JobPilot in Safari, tap Share, then Add to Home Screen. On Android, open the browser menu and choose Install or Add to Home screen.</p></section>`;
}
function render() {
  renderNav();
  el('main').innerHTML=({discover,saved:savedPage,tracker:trackerPage,profile:profilePage})[state.view]();
  showRefreshStatus();
}
function navigate(view) {
  if(!nav.some(([id])=>id===view)) return;
  if(el('sheet').open) el('sheet').close();
  if(state.view===view) return;
  state.view=view;
  render();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) el('main').animate([{opacity:.45,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:230,easing:'cubic-bezier(.22,.72,.22,1)'});
  window.scrollTo(0,0);
  el('main').focus({preventScroll:true});
}
function openSheet(label,title,body) {
  el('sheet-body').innerHTML=`<div class="sheet"><div class="sheet-head"><div><small>${escape(label)}</small><h2 id="sheet-title">${escape(title)}</h2></div>
  <button class="icon-button" data-action="close" aria-label="Close">${icon('x')}</button></div>${body}</div>`;
  const dialog=el('sheet');
  if(!dialog.open) dialog.showModal();
  dialog.scrollTop=0;
}
function details(job) {
  state.active={type:'details',id:job.id};
  const match=getMatch(job);
  const requirements=job.requirements?.length?'<h3>From the posting</h3><ul>'+job.requirements.map(line=>'<li>'+escape(line)+'</li>').join('')+'</ul>':'';
  openSheet(job.company,job.title,`<div class="meta"><span>${icon('pin')}${escape(job.location)}</span><span>${escape(job.mode)}</span><span>${escape(job.term)}</span></div>
    <p>${escape(job.desc)}</p>${requirements}<h3>Résumé match ${scoreMarkup(match.score)}</h3>
    <p>${match.score===null?'This posting has no recognized skill terms to score.':match.matches.length+' of '+job.skills.length+' tracked posting keywords appear in your résumé.'}</p>
    ${match.matches.length?'<ul class="evidence">'+match.matches.map(skill=>'<li><strong>'+escape(skill)+'</strong><small>'+escape(resumeEvidence(skill))+'</small></li>').join('')+'</ul>':''}
    ${match.gaps.length?'<h3>Keywords missing from your résumé</h3><div class="skills">'+match.gaps.map(skill=>tag(skill,true)).join('')+'</div>':''}
    ${listedEducation(job)?'<div class="status-notice">'+escape(listedEducation(job))+' program indicated in the posting.</div>':''}
    ${job.check?'<div class="status-notice">'+escape(job.check)+'</div>':''}
    <div class="actions">${action('save',state.saved[job.id]?'Remove from saved':'Save for later','secondary',job.id)}
    ${action('apply',state.tracking[job.id]?'Open application':'Apply','primary',job.id)}
    ${job.url?'<a class="quiet" href="'+escape(job.url)+'" target="_blank" rel="noopener noreferrer">Original posting</a>':''}</div>`);
}
function toggleSaved(job) {
  const wasSaved=Object.hasOwn(state.saved,job.id);
  if(wasSaved) delete state.saved[job.id]; else state.saved[job.id]=job;
  write('saved',state.saved);
  render();
  if(state.active?.type==='details') details(job);
  toast(wasSaved?'Removed from Saved.':'Saved for later.');
}

function startApplication(job) {
  const existing=state.tracking[job.id];
  if(!existing) updateApplication(job,{status:'draft',draft:evidenceKit(job).draft});
  application(job);
}
function updateApplication(job,changes,draw=true) {
  state.tracking[job.id]={...state.tracking[job.id],...changes,job,updated:new Date().toISOString()};
  write('tracking',state.tracking);
  if(draw) render();
}
const formHosts = ['job-boards.greenhouse.io','boards.greenhouse.io','job-boards.eu.greenhouse.io','jobs.ashbyhq.com','jobs.lever.co','jobs.eu.lever.co'];
function allowedForm(url) { return !!url && formHosts.includes(new URL(url).hostname); }
function employerUrl(job) {
  const url=safeUrl(job.applyUrl || job.url);
  if(!url) return '';
  const target=new URL(url);
  if(target.hostname==='jobs.ashbyhq.com'&&!/\/application\/?$/.test(target.pathname)) target.pathname=target.pathname.replace(/\/$/,'')+'/application';
  if(target.hostname.endsWith('greenhouse.io')&&!target.hash) target.hash='app';
  return target.href;
}
function application(job) {
  state.active={type:'apply',id:job.id};
  const entry=state.tracking[job.id];
  const target=employerUrl(job);
  const copyRows=profileFields.filter(([key])=>state.profile[key]).map(([key,label])=>`
    <div class="copy-row"><span><strong>${label}</strong><small>${escape(state.profile[key])}</small></span>${action('copy-field','Copy','secondary',key)}</div>`).join('');
  openSheet(job.company,'Application kit',`<p>${escape(job.title)} · <strong>${statusLabels[entry.status]}</strong></p>
    ${job.check?'<div class="status-notice">'+escape(job.check)+'</div>':''}
    <div class="actions kit-answer-link">${action('answers','Find saved screening answers','secondary',job.id,'spark')}</div>
    ${kitMarkup(job)}
    <label class="form-label">Why are you a fit? <textarea id="draft-text" maxlength="10000" placeholder="Write a short introduction for this application.">${escape(entry.draft)}</textarea></label>
    <div class="actions">${action('copy-draft','Copy draft')}${target?'<a class="primary" href="'+escape(target)+'" target="_blank" rel="noopener noreferrer" data-action="open-employer" data-id="'+escape(job.id)+'">Open employer form</a>':''}</div>
    ${target?'':'<p>Add a posting with an employer URL to open its form here.</p>'}
    ${entry.status==='submitted'?'<div class="actions">'+action('follow-up','Manage follow-up','secondary',job.id)+'</div>':''}
    <h3>Application details</h3>${copyRows}
    ${!state.profile.email||!state.profile.phone?'<p>Add your email and phone in <button class="quiet" data-view="profile">Profile</button> to use them in forms.</p>':''}
    ${state.profile.hasPdf?'<div class="actions">'+action('resume-download','Download résumé PDF')+'</div>':''}
    ${allowedForm(target)?`<details><summary>Set up browser autofill</summary>
      <p>On Greenhouse, Ashby, and Lever, the helper can fill recognized contact fields on the employer page.</p>
      <ol><li>Make a bookmark named JobPilot Fill in your browser.</li><li>Copy the helper and paste it into that bookmark’s address. Update the bookmark after changing your profile.</li><li>Open the employer form in the browser, then tap JobPilot Fill in your bookmarks. Attach your résumé, complete any verification and screening questions, and review before submitting.</li></ol>
      <p>The bookmark contains your contact details. Keep it in your own browser profile.</p>
      ${action('copy-helper','Copy autofill helper','secondary',job.id)} ${action('demo','Try autofill','quiet')}
    </details>`:'<p>Use the copy buttons to transfer your details to this employer’s form.</p>'}
    <div class="actions">${entry.status!=='submitted'&&entry.status!=='interview'&&entry.status!=='closed'?action('mark-submitted','Mark as submitted','quiet',job.id):''}</div>`);
}

function fillEmployerForm(profile,hosts) {
  if(!hosts.includes(location.hostname) || location.pathname.split('/').filter(Boolean).length<2) {
    alert('Open a Greenhouse, Ashby, or Lever application form first.');
    return;
  }
  const result = fillContactFields(document,profile);
  alert(result.message);
}
function fillContactFields(root,profile) {
  const visible = node => node.getClientRects().length>0 && getComputedStyle(node).visibility!=='hidden';
  if([...root.querySelectorAll('iframe[title*="challenge" i], iframe[src*="/captcha"], iframe[src*="/bframe"], input[autocomplete="one-time-code"]')].some(visible)) {
    return {message:'Complete the employer’s verification, then run JobPilot Fill again.'};
  }
  const name=profile.name.trim().split(/\s+/);
  const rules = [
    ['given-name',/^(first name|firstname|given name|first_name)$/,name[0]],
    ['family-name',/^(last name|lastname|surname|family name|last_name)$/,name.slice(1).join(' ')],
    ['name',/^(full name|fullname|name|_systemfield_name)$/,profile.name],
    ['email',/^(email|e-mail|email address|_systemfield_email)$/,profile.email],
    ['tel',/^(phone|phone number|mobile phone|_systemfield_phone)$/,profile.phone],
    ['',/^(linkedin|linkedin profile|linkedin url|linkedin profile url|linkedin_profile)$/,profile.linkedin],
    ['',/^(current location|city and state|location)$/,profile.location]
  ];
  let filled=0;
  for(const input of root.querySelectorAll('input')) {
    if(!visible(input)||input.disabled||input.readOnly||input.value||!['text','email','tel','url'].includes(input.type)) continue;
    const labels=[input.name,input.id,input.getAttribute('aria-label'),...Array.from(input.labels||[],label=>label.textContent)]
      .filter(Boolean).map(label=>label.trim().replace(/[\s*：:]+$/,'').toLowerCase());
    const rule=rules.find(([autocomplete,pattern])=>(autocomplete&&input.autocomplete===autocomplete)||labels.some(label=>pattern.test(label)));
    if(!rule?.[2]) continue;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,rule[2]);
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.dispatchEvent(new Event('change',{bubbles:true}));
    filled++;
  }
  return {message:filled ? 'JobPilot filled '+filled+' field'+(filled===1?'':'s')+'. Review the form and complete the remaining items.' : 'No blank contact fields were found. Open the application form first or use JobPilot’s copy buttons.'};
}
function helper() {
  const profile=Object.fromEntries(profileFields.map(([key])=>[key,state.profile[key]]));
  const script='(()=>{'+fillContactFields.toString()+';('+fillEmployerForm.toString()+')('+JSON.stringify(profile)+','+JSON.stringify(formHosts)+');})()';
  return 'javascript:'+encodeURIComponent(script);
}
function demo() {
  state.active={type:'demo'};
  openSheet('Application workspace','Try form autofill',`<p>Try the same contact autofill logic JobPilot uses on supported employer forms. This sample stays inside JobPilot.</p>
    <div id="sample-form" class="profile-grid">
      <label class="form-label">First name<input name="first_name"></label>
      <label class="form-label">Last name<input name="last_name"></label>
      <label class="form-label">Email<input type="email" name="email"></label>
      <label class="form-label">Phone<input type="tel" name="phone"></label>
      <label class="form-label">Verification code<input name="code" inputmode="numeric"></label>
    </div><div class="actions">${action('demo-fill','Autofill sample','primary')}</div><p aria-live="polite" id="demo-status"></p>`);
}
async function copy(value) {
  if(!value?.trim()) return toast('There is nothing to copy yet.');
  try { await navigator.clipboard.writeText(value); toast('Copied.'); }
  catch {
    const container=el('sheet').open ? el('sheet-body') : el('main');
    container.querySelector('.manual-copy')?.remove();
    const fallback=document.createElement('textarea');
    fallback.className='manual-copy';
    fallback.setAttribute('aria-label','Copy this text manually');
    fallback.value=value;
    container.append(fallback);
    fallback.focus(); fallback.select();
    toast('Clipboard unavailable. Use your browser’s Copy command.');
  }
}
function resumeDb(writeMode, value) {
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('jobpilot-files',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('files');
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result;
      const transaction=db.transaction('files',writeMode?'readwrite':'readonly');
      const store=transaction.objectStore('files');
      const request=writeMode?store.put(value,'resume'):store.get('resume');
      transaction.oncomplete=()=>{ db.close(); resolve(request.result); };
      transaction.onerror=()=>{ db.close(); reject(transaction.error); };
      transaction.onabort=()=>{ db.close(); reject(transaction.error); };
    };
  });
}
async function importResume(input) {
  const file=input.files[0];
  const form=input.form;
  if(!file) return;
  const status=el('profile-status');
  if(file.size>12*1024*1024) { status.textContent='Choose a résumé smaller than 12 MB.'; input.value=''; return; }
  status.textContent='Reading '+file.name+'…';
  let text='';
  const isPdf=/\.pdf$/i.test(file.name);
  try {
    if(isPdf) {
      const pdfjs=await import('./vendor/pdf.mjs');
      pdfjs.GlobalWorkerOptions.workerSrc='./vendor/pdf.worker.mjs';
      const task=pdfjs.getDocument({data:await file.arrayBuffer(),isEvalSupported:false});
      try {
        const pdf=await task.promise;
        const pages=[];
        for(let number=1;number<=Math.min(pdf.numPages,20);number++) {
          const page=await pdf.getPage(number);
          const content=await page.getTextContent();
          pages.push(content.items.map(item=>(item.str||'')+(item.hasEOL?'\n':' ')).join(''));
        }
        text=pages.join('\n\n');
      } finally { await task.destroy(); }
    } else text=await file.text();
    if(!text.trim()) throw new Error('No selectable text');
    if(!form.isConnected||input.files[0]!==file) return;
    form.elements.resume.value=text.trim().slice(0,70000);
    const firstLine=text.trim().split(/\n/)[0]?.trim();
    if(firstLine && firstLine.length<65 && /^[\p{L} .'-]+$/u.test(firstLine) && firstLine.includes(' ')){
      form.elements.name.value=firstLine===firstLine.toUpperCase()?firstLine.toLowerCase().replace(/\b\p{L}/gu,letter=>letter.toUpperCase()):firstLine;
    }
    for(const [key,pattern] of [
      ['email',/[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}/i],
      ['phone',/(?:\+1[ .-]?)?(?:\(\d{3}\)|\d{3})[ .-]?\d{3}[ .-]?\d{4}/],
      ['linkedin',/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-z0-9_-]+/i]
    ]) {
      const value=text.match(pattern)?.[0];
      if(value) form.elements[key].value=key==='linkedin'&&!value.startsWith('http')?'https://'+value:value;
    }
    form.pendingResume={file,isPdf};
    status.textContent='Résumé extracted. Review the text and contact details, then save your profile.';
  } catch {
    if(!form.isConnected||input.files[0]!==file) return;
    status.textContent='Could not extract résumé text. Try a PDF with selectable text or paste the text below.';
    input.value='';
  }
}
async function saveProfile(form) {
  const data=Object.fromEntries(new FormData(form));
  const profile={...state.profile,...Object.fromEntries(['resume',...profileFields.map(([key])=>key)].map(key=>[key,String(data[key]||'').trim()]))};
  if(!profile.resume) { el('profile-status').textContent='Enter résumé text to save.'; return; }
  const pending=form.pendingResume;
  let attachmentFailed=false;
  if(pending) {
    profile.fileName=pending.file.name;
    profile.hasPdf=pending.isPdf;
    if(pending.isPdf) try { await resumeDb(true,pending.file); } catch { profile.hasPdf=false; attachmentFailed=true; }
  }
  state.profile=profile;
  const stored=write('profile',profile);
  render();
  if(stored) toast(attachmentFailed?'Profile saved. Could not retain the PDF attachment.':'Profile saved. Match scores updated.');
}
async function downloadResume() {
  try {
    const file=await resumeDb(false);
    if(!file) return toast('Import your résumé PDF in Profile.');
    const url=URL.createObjectURL(file);
    const link=document.createElement('a'); link.href=url; link.download=file.name; link.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  } catch { toast('The PDF couldn’t be opened from browser storage.'); }
}
function options(values,selected) {
  return values.map(value=>'<option '+(value===selected?'selected':'')+'>'+escape(value)+'</option>').join('');
}
function filterSheet() {
  state.active={type:'filters'};
  openSheet('Discover','Recommendation filters',`<form id="filter-form">
    <label class="form-label">Location<select name="location">${options(['Seattle area','All locations'],state.filters.location)}</select></label>
    <label class="form-label">Education level<select name="education">${options(['Undergraduate fit','All levels'],state.filters.education)}</select></label>
    <label class="form-label">Role focus<select name="focus">${options(['Any technical role','Software engineering','AI / ML','Data','Developer tools'],state.filters.focus)}</select></label>
    <label class="form-label">Internship term<select name="term">${options(['Any term','Summer 2027','Winter / Spring 2027','See posting'],state.filters.term)}</select></label>
    <label class="form-label">Minimum keyword match<select name="minimum"><option value="0">Any score</option>
    ${[50,75,90].map(value=>'<option value="'+value+'" '+(value===state.filters.minimum?'selected':'')+'>'+value+'% or higher</option>').join('')}</select></label>
    <div class="actions"><button class="primary">Apply filters</button>${action('reset-filters','Reset','quiet')}</div></form>`);
}
function addSheet() {
  state.active={type:'add'};
  openSheet('Discover','Add a job posting',`<form id="add-form">
    <label class="form-label">Job title<input name="title" required maxlength="120"></label>
    <div class="profile-grid"><label class="form-label">Company<input name="company" required maxlength="75"></label>
    <label class="form-label">Location<input name="location" placeholder="Seattle, WA" required maxlength="100"></label></div>
    <div class="profile-grid"><label class="form-label">Workplace<select name="mode">${options(['See posting','Remote','Hybrid','On-site'],'See posting')}</select></label>
    <label class="form-label">Term<select name="term">${options(['See posting','Summer 2027','Winter / Spring 2027'],'Summer 2027')}</select></label></div>
    <label class="form-label">Employer posting URL<input name="url" type="url" placeholder="https://" maxlength="800"></label>
    <label class="form-label">Job description<textarea name="description" required maxlength="25000"></textarea></label>
    <div class="help" id="add-error" aria-live="polite"></div>
    <div class="actions"><button class="primary">Score posting</button></div></form>`);
}
function roleKind(title) {
  if(/developer tools|devops|developer infrastructure|site reliability/i.test(title)) return 'Developer tools';
  if(/machine learning|\bai\b|applied scien|research scien/i.test(title)) return 'AI / ML';
  if(/\bdata\b|analytics/i.test(title)) return 'Data';
  return 'Software engineering';
}
function keywords(text) { return EVIDENCE.map(([skill])=>skill).filter(skill=>hasSkill(skill,text)); }
function addPosting(form) {
  const data=Object.fromEntries([...new FormData(form)].map(([key,value])=>[key,value.trim()]));
  const url=data.url?safeUrl(data.url):'';
  if(!data.title||!data.company||!data.location||!data.description||(data.url&&!url)) {
    el('add-error').textContent='Enter the title, company, location, description and a valid HTTPS URL if available.';
    return;
  }
  const job={id:'custom:'+crypto.randomUUID(),company:data.company,title:data.title,location:data.location,
    mode:data.mode,term:data.term,kind:roleKind(data.title),url,desc:data.description,
    skills:keywords(data.description),custom:true,date:new Date().toISOString()};
  state.custom.push(job);write('custom',state.custom);rebuild();
  state.scope='all';state.view='discover';render();details(job);
}

function normalizeDescription(value) {
  const decoded=new DOMParser().parseFromString(value || '', 'text/html').body.textContent;
  if(!/<[a-z/]/i.test(decoded)) return decoded.replace(/\n{3,}/g,'\n\n').trim();
  const documentText=new DOMParser().parseFromString(decoded.replace(/<\/(?:p|li|div|h[1-6])>|<br\s*\/?\s*>/gi,'$&\n'),'text/html');
  return documentText.body.textContent.replace(/\n{3,}/g,'\n\n').trim();
}
function simplifyHtml(value) {
  return new DOMParser().parseFromString((value||'').replace(/<\/(?:p|li|div|h[1-6])>|<br\s*\/?\s*>/gi,'$&\n'),'text/html').body.textContent;
}
function postingTerm(title,body) {
  const term=title+' '+body.slice(0,12000);
  if(/summer[\s\S]{0,22}2027|2027[\s\S]{0,22}summer/i.test(term)) return 'Summer 2027';
  if(/(?:winter|spring)[\s\S]{0,22}2027|2027[\s\S]{0,22}(?:winter|spring)/i.test(term)) return 'Winter / Spring 2027';
  return 'See posting';
}
function normalizeLive(item,provider,board,company) {
  const url=safeUrl(provider==='ashby'?item.jobUrl:item.absolute_url);
  if(!url||typeof item.title!=='string'||item.isListed===false) return null;
  const idPart=provider==='ashby'?new URL(url).pathname.split('/').filter(Boolean).at(-1):item.id;
  const id=board+':'+idPart;
  const seed=SEED_JOBS.find(job=>job.id===id);
  const location=provider==='ashby'?[item.location,...(item.secondaryLocations||[]).map(place=>place.location)].filter(Boolean).join(' · '):item.location?.name;
  const title=item.title;
  const presentAsIntern=/\bintern(?:ship)?s?\b|\bco[- ]?op\b/i.test(title+' '+(item.employmentType||''));
  const technical=/engineer|developer|\bdata\b|software|machine learning|\bai\b|analytics|applied science|research|security|systems/i.test(title);
  if(!seed&&(!presentAsIntern||!technical)) return null;
  const rawDescription=item.descriptionPlain || simplifyHtml(item.content);
  const description=normalizeDescription(rawDescription).slice(0,28000);
  const candidates=description.split(/\n+|(?<=\.)\s+/).map(line=>line.trim()).filter(line=>line.length>35 && line.length<330);
  const found=keywords(description);
  const requirements=candidates.filter(line=>keywords(line).length).slice(0,5);
  const term=seed?.term||postingTerm(title,description);
  return {...seed,id,board,company,title:seed?.title||title,location:location||seed?.location||'See posting',
    kind:roleKind(title),url,applyUrl:safeUrl(item.applyUrl),term,date:item.publishedAt||item.updated_at||'',
    mode:item.isRemote||/\bremote\b/i.test(location||'')?'Remote':seed?.mode||item.workplaceType||'See posting',
    desc:seed?.desc||candidates[0]||'See the original employer posting for the complete description.',
    requirements:seed?.requirements?.length?seed.requirements:requirements,
    skills:found.length?found:seed?.skills||[],check:seed?.check||(/\bITAR\b|work authori[sz]ation|export control/i.test(description)?'Review the employer’s eligibility and work authorization requirements.':'')};
}
function refreshStatus() {
  if(state.refreshing) return 'Checking '+BOARDS.length+' employer boards…';
  const result=state.feedback;
  if(!result) return 'Checks for new roles every five minutes while open.';
  const time=new Date(result.time).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'});
  if(!result.checked) return 'Couldn’t reach employer boards at '+time+'. Showing earlier listings. Tap Refresh jobs to retry.';
  const change=result.added
    ? result.added+' '+(result.added===1?'new listing':'new listings')+(result.added!==result.visible?' ('+result.visible+' under your current filters)':'')
    : 'No new listings';
  return 'Checked '+result.checked+' of '+BOARDS.length+' boards at '+time+' · '+change+'.';
}
function showRefreshStatus() {
  const status=el('feed-status');
  if(status) status.textContent=refreshStatus();
  for(const button of document.querySelectorAll('[data-action="refresh"]')) {
    button.classList.toggle('spin',state.refreshing);
    button.setAttribute('aria-busy',String(state.refreshing));
    if(button.closest('.feed-refresh')) button.lastChild.textContent=state.refreshing?'Checking…':'Refresh jobs';
  }
}
async function loadBoard([provider,board,company]) {
  const url=provider==='ashby'
    ? 'https://api.ashbyhq.com/posting-api/job-board/'+encodeURIComponent(board)
    : 'https://boards-api.greenhouse.io/v1/boards/'+encodeURIComponent(board)+'/jobs?content=true';
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),9000);
  try {
    const response=await fetch(url,{signal:controller.signal,cache:'no-store',credentials:'omit'});
    if(!response.ok) throw Error(company+' board returned HTTP '+response.status);
    const body=await response.json();
    if(!Array.isArray(body.jobs)) throw Error(company+' board returned an invalid feed');
    return [board,{jobs:body.jobs.map(item=>normalizeLive(item,provider,board,company)).filter(Boolean).slice(0,45),at:Date.now()}];
  } finally {
    clearTimeout(timeout);
  }
}
async function refresh(interactive) {
  if(interactive) {
    state.refreshRequested=true;
    toast(state.refreshing?'Employer boards are already being checked.':'Checking employer boards…');
  }
  if(state.refreshing) return;
  state.refreshing=true;
  lastAttempt=Date.now();
  showRefreshStatus();
  const previous=new Set(state.results.map(job=>job.id));
  let checked=0;
  let added=0;
  let visible=0;
  try {
    const results=await Promise.allSettled(BOARDS.map(loadBoard));
    const successes=results.filter(row=>row.status==='fulfilled').map(row=>row.value);
    if(successes.length) {
      noteFeedDiscoveries(successes);
      for(const [board,value] of successes) state.cache[board]=value;
      write('feeds',state.cache);
      rebuild();
      checked=successes.length;
      added=state.results.filter(job=>!previous.has(job.id)).length;
      visible=getVisible(state.results).filter(job=>!previous.has(job.id)).length;
    }
  } finally {
    state.feedback={checked,added,visible,time:Date.now()};
    write('refresh-outcome',state.feedback);
    state.refreshing=false;
    if(state.view==='discover') render(); else showRefreshStatus();
    if(state.refreshRequested) {
      state.refreshRequested=false;
      toast(checked?refreshStatus():'Couldn’t refresh. Earlier listings are still available.');
    }
  }
}
function clearFilters() {
  state.scope='all';state.filters={...defaultFilters};
  write('filters',state.filters);el('sheet').close();render();
}

document.querySelectorAll('[data-icon]').forEach(node=>{node.innerHTML=icon(node.dataset.icon);});
el('sheet').addEventListener('close',()=>{ if(!el('sheet').open) state.active=null; });
el('sheet').addEventListener('click',event=>{if(event.target===el('sheet')) el('sheet').close();});
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-action],[data-view]');
  if(!button) return;
  if(button.dataset.view) { navigate(button.dataset.view); return; }
  const {action:task,id}=button.dataset;
  const job=findJob(id);
  switch(task) {
    case 'scope':state.scope=id;render();break;
    case 'filters':filterSheet();break;
    case 'reset-filters':clearFilters();break;
    case 'add':addSheet();break;
    case 'details':if(job) details(job);break;
    case 'apply':if(job) startApplication(job);break;
    case 'batch-kit':buildBatch();break;
    case 'answers':answerMemory(job);break;
    case 'answer-edit':answerEditor('',id);break;
    case 'answer-add':answerEditor();break;
    case 'answer-new':{
      const questions=el('answer-questions').elements.questions.value;
      const current=findJob(state.active?.id);
      rememberQuestion(current,questions);
      const row=state.active.rows[Number(id)];
      if(row) answerEditor(row.question);
      break;
    }
    case 'copy-collector':copy(collectorBookmark());break;
    case 'answer-copy':if(Object.hasOwn(state.answers,id)) copy(state.answers[id].answer);break;
    case 'answer-remove':{
      const current=findJob(state.active?.id);
      const removed=state.answers[id];
      delete state.answers[id];
      write('answers',state.answers);
      answerMemory(current);
      toast(removed?'Answer removed.':'Answer already removed.');
      break;
    }
    case 'save':if(job) toggleSaved(job);break;
    case 'close':el('sheet').close();break;
    case 'refresh':refresh(true);break;
    case 'copy-field':copy(state.profile[id]);break;
    case 'copy-draft':copy(el('draft-text').value);break;
    case 'copy-evidence':{
      const separator=id.lastIndexOf('|');
      const target=findJob(id.slice(0,separator));
      if(target) copy(evidenceKit(target).evidence[Number(id.slice(separator+1))]?.text);
      break;
    }
    case 'follow-up':if(job) followUpSheet(job);break;
    case 'copy-follow-up':copy(el('follow-up-draft').value);break;
    case 'calendar':if(job) calendarFile(job,el('follow-up-form').elements.date.value);break;
    case 'follow-up-sent':if(job){updateApplication(job,{followedUpAt:new Date().toISOString()});followUpSheet(job);toast('Follow-up marked sent.');}break;
    case 'copy-helper':if(job) copy(helper());break;
    case 'demo':demo();break;
    case 'demo-fill':{
      const result=fillContactFields(el('sample-form'),{name:'Alex Doe',email:'alex@example.com',phone:'206-555-0100',location:'',linkedin:''});
      el('demo-status').textContent=result.message+' Verification stays with you.';
      break;
    }
    case 'resume-download':downloadResume();break;
    case 'open-employer':
      if(job&&state.tracking[id]?.status==='draft') {
        updateApplication(job,{status:'opened'});
        setTimeout(()=>{if(el('sheet').open&&state.active?.id===job.id) application(job);},150);
      }
      break;
    case 'mark-submitted':if(job){updateApplication(job,applicationStatusPatch(state.tracking[id],'submitted'));followUpSheet(job);toast('Submission logged. Follow-up planned for one week after applying.');}break;
  }
});
document.addEventListener('input',event=>{
  const field=event.target;
  const key=field.id==='draft-text'&&state.active?.type==='apply'?'draft':field.id==='follow-up-draft'&&state.active?.type==='follow-up'?'followUpDraft':'';
  if(key) {
    const job=findJob(state.active.id);
    if(job) updateApplication(job,{[key]:field.value},false);
  }
});
document.addEventListener('change',event=>{
  const control=event.target;
  if(control.id==='sort') {state.sort=control.value;render();}
  if(control.id==='resume-file') importResume(control);
  if(control.dataset.status&&Object.hasOwn(statusLabels,control.value)) {
    const job=findJob(control.dataset.status);
    if(job) updateApplication(job,applicationStatusPatch(state.tracking[job.id],control.value));
  }
});
document.addEventListener('submit',event=>{
  if(!['profile-form','filter-form','add-form','follow-up-form','answer-questions','answer-editor'].includes(event.target.id)) return;
  event.preventDefault();
  if(event.target.id==='profile-form') saveProfile(event.target);
  if(event.target.id==='add-form') addPosting(event.target);
  if(event.target.id==='answer-editor') storeAnswer(event.target);
  if(event.target.id==='answer-questions') {
    const job=findJob(event.target.dataset.id);
    const questions=event.target.elements.questions.value;
    rememberQuestion(job,questions);
    drawAnswers(questions);
  }
  if(event.target.id==='follow-up-form') {
    const job=findJob(event.target.dataset.id);
    const day=event.target.elements.date.value;
    if(job && day) {
      updateApplication(job,{followUpOn:day});
      followUpSheet(job);
      toast('Follow-up date saved.');
    }
  }
  if(event.target.id==='filter-form') {
    const data=Object.fromEntries(new FormData(event.target));
    state.scope='all';state.filters={...data,minimum:Number(data.minimum)};
    write('filters',state.filters);el('sheet').close();render();
  }
});
rebuild();render();
if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{});
const refreshInterval=5*60*1000;
let lastAttempt=Math.max(0,...Object.values(state.cache).map(value=>value.at));
function refreshWhenDue() {
  if(document.visibilityState==='visible' && Date.now()-lastAttempt>=refreshInterval) refresh(false);
}
setInterval(refreshWhenDue,15000);
document.addEventListener('visibilitychange',refreshWhenDue);
window.addEventListener('online',()=>{if(document.visibilityState==='visible') refresh(false);});
refreshWhenDue();
