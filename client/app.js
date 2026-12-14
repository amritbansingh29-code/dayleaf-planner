const $=id=>document.getElementById(id), iso=d=>new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10), today=()=>iso(new Date), date=s=>new Date(s+'T12:00'), fmt=(d,o)=>d.toLocaleDateString('en-IN',o), esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let data=JSON.parse(localStorage.dayleaf||'[]'), selected=today(),month=date(selected),view='Today',current=null,last=today()
const pages=['Today','All tasks','Calendar','Notes','Reminders','Personal','Business'],paths=['M3 5h18v16H3zM3 10h18M8 2v5M16 2v5M9 15l2 2 4-4','M3 6l2 2 4-5M12 6h9M3 16l2 2 4-5M12 16h9','M3 5h18v16H3zM3 10h18M8 2v5M16 2v5M8 15h2M14 15h2','M4 3h16v12l-6 6H4zM14 21v-6h6M8 8h8M8 12h4','M4 17h16l-2-4V9a6 6 0 00-12 0v4zM10 20q2 3 4 0','M8 7a4 4 0 108 0 4 4 0 10-8 0M4 21a8 7 0 0116 0','M2 7h20v14H2zM8 7V3h8v4M2 12q10 4 20 0M12 12v4']
const icon=i=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[i]+'"/></svg>'
function go(v,d=today()){view=v;selected=d;month=date(d);q.value='';render()}
function save(){cacheChanges();render();sync()}
function move(n){month=new Date(month.getFullYear(),month.getMonth()+n,1);calendar()}
function calendar(){
let y=month.getFullYear(),m=month.getMonth(),html='<div class="flex"><h3>'+fmt(month,{month:'long',year:'numeric'})+'</h3><div><button onclick="move(-1)">❮</button><button onclick="move(1)">❯</button></div></div><div class=grid>'+[...'SMTWTFS'].map(x=>'<small>'+x+'</small>').join('')+'<i></i>'.repeat(new Date(y,m,1).getDay())
for(let i=1;i<=new Date(y,m+1,0).getDate();i++){
let d=iso(new Date(y,m,i))
html+='<button class="'+(d===selected?'chosen ':'')+(d===today()?'today ':'')+(data.some(x=>x.day===d&&!x.done)?'dot':'')+'" onclick="go(\'Calendar\',\''+d+'\')">'+i+'</button>'}
let large=view==='Calendar'&&!q.value
$(large?'side':'big').innerHTML=''
$(large?'big':'side').innerHTML='<div id=cal class="card '+(large?'large':'')+'">'+html+'</div></div>'}
function row(x){return '<div class=row>'+(x.kind==='Note'?icon(3):'<input type=checkbox aria-label="Complete" '+(x.done?'checked':'')+' onchange="toggle('+x.id+')">')+'<button class=entry onclick="edit('+x.id+')">'+(x.done?'<s>':'')+esc(x.title)+(x.done?'</s>':'')+'<small>'+[x.area,x.kind,fmt(date(x.day),{day:'numeric',month:'short',year:'numeric'}),x.time].filter(Boolean).join(' · ')+'</small>'+(x.details?'<small>'+esc(x.details.slice(0,85))+'</small>':'')+'</button></div>'}
function toggle(id){let x=data.find(x=>x.id===id);x.done=!x.done;save()}
const due=x=>x.day+'T'+(x.time||'23:59'), timed=()=>data.filter(x=>x.time&&!x.done&&!x.dismissed).sort((a,b)=>due(a).localeCompare(due(b)))
function reminders(){let list=timed(),now=new Date;alerts.innerHTML=list.filter(x=>new Date(due(x))<=now).map(x=>'<div class=flex><button onclick="edit('+x.id+')">Reminder · '+esc(x.title)+' · '+x.time+'</button><button onclick="dismiss('+x.id+')">Dismiss</button></div>').join('');up.innerHTML=list.filter(x=>new Date(due(x))>now).slice(0,3).map(row).join('')||'<p class=muted>No upcoming reminders</p>'}
function dismiss(id){data.find(x=>x.id===id).dismissed=true;save()}
function defaultKind(){return ({Notes:'Note',Reminders:'Reminder',Business:'Plan'})[view]||'Task'}
function render(){
let term=q.value.trim().toLowerCase(),now=new Date
nav.innerHTML=pages.map((v,i)=>(i===5?'<small>AREAS</small>':'')+'<button class="'+(!term&&view===v?'active':'')+'" onclick="go(pages['+i+'])">'+icon(i)+v+'</button>').join('')
stamp.textContent=fmt(now,{weekday:'long',day:'numeric',month:'long'})
greet.textContent='Good '+(now.getHours()<12?'morning':now.getHours()<17?'afternoon':'evening')+', Amritban'
let tasks=data.filter(x=>x.day===today()&&x.kind!=='Note')
summary.textContent=tasks.length?tasks.filter(x=>x.done).length+' of '+tasks.length+' completed today':'Your day is open.'
let list=data.filter(x=>term?[x.title,x.details,x.area,x.kind,x.day,x.time].join(' ').toLowerCase().includes(term):view==='All tasks'?x.kind!=='Note':view==='Notes'?x.kind==='Note':view==='Reminders'?x.time:['Today','Calendar'].includes(view)?x.day===selected:x.area===view).sort((a,b)=>a.done-b.done||due(a).localeCompare(due(b)))
heading.textContent=term?'Search results':view==='Today'?'Today’s plan':view==='Calendar'?fmt(date(selected),{day:'numeric',month:'long',year:'numeric'}):view
count.textContent=list.length+' item'+(list.length===1?'':'s')
quick.style.display=term?'none':'flex';$('title').placeholder='Add a '+defaultKind().toLowerCase()+'…'
items.innerHTML=list.map(row).join('')||'<div class=empty>'+icon(term?1:pages.indexOf(view))+'<p>'+(term?'No matches found':view==='Today'?'Nothing planned for today':'No items yet')+'</p>'+(term?'':'<button onclick="edit()">＋ Add '+defaultKind().toLowerCase()+'</button>')+'</div>'
recent.innerHTML=data.filter(x=>x.kind==='Note').slice(0,3).map(row).join('')||'<p class=muted>Capture an idea with the + button.</p>'
calendar();reminders()}
function fields(){clock.required=kind.value==='Reminder';timeLabel.firstChild.textContent=clock.required?'Reminder time':'Reminder time (optional)'}
function edit(id=null,k=defaultKind(),t=''){current=data.find(x=>x.id===id);let x=current||{title:t,kind:k,area:view==='Business'?'Business':'Personal',day:selected}
caption.textContent=current?'Edit item':'New item';nameField.value=x.title;kind.value=x.kind;area.value=x.area;details.value=x.details||'';day.value=x.day;clock.value=x.time||'';del.hidden=!current;exporter.hidden=!current||!x.time;fields();dlg.showModal();nameField.focus()}
function removeItem(){if(confirm('Delete this item?')){data=data.filter(x=>x!==current);dlg.close();save()}}
editor.onsubmit=e=>{e.preventDefault();if(!nameField.value.trim())return;let x={id:current?.id||Date.now(),title:nameField.value.trim(),details:details.value,area:area.value,kind:kind.value,day:day.value,time:clock.value,done:kind.value!=='Note'&&!!current?.done};data=[x,...data.filter(a=>a!==current)];dlg.close();q.value='';save()}
quick.onsubmit=e=>{e.preventDefault();let t=$('title').value.trim();if(!t)return;quick.reset();edit(null,defaultKind(),t);if(!['Reminder','Note'].includes(kind.value))editor.requestSubmit()}
function downloadICS(){if(!clock.value||!day.value)return alert('Choose a date and time first.');let stamp=d=>d.toISOString().replace(/[-:]/g,'').split('.')[0]+'Z',start=new Date(day.value+'T'+clock.value),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Dayleaf//Planner//EN','BEGIN:VEVENT','UID:'+current.id+'@dayleaf','DTSTAMP:'+stamp(new Date),'DTSTART:'+stamp(start),'DTEND:'+stamp(new Date(+start+1800000)),'SUMMARY:'+nameField.value.replace(/[;,]/g,' '),'BEGIN:VALARM','TRIGGER:PT0S','ACTION:DISPLAY','DESCRIPTION:Reminder','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n')],{type:'text/calendar'}));a.download='Dayleaf.ics';a.click()}
q.oninput=render;setInterval(()=>{if(last!==today()){last=today();if(view==='Today')selected=last;render()}else reminders()},10000);render()
let records=JSON.parse(localStorage.leafRecords||'null')||data.map(x=>({id:x.id,rev:1,item:x})),busy=false,dirty=false
const localOnly=location.hostname.endsWith('.github.io')
function statusLabel(t){cloud.textContent=syncStatus.textContent=t}
function merge(a,b){
 let map=new Map()
 for(let x of [...a,...b]){
 let old=map.get(x.id)
 if(!old||x.rev>old.rev||(x.rev===old.rev&&JSON.stringify(x)>JSON.stringify(old)))map.set(x.id,x)
 }
 return [...map.values()].sort((a,b)=>b.rev-a.rev||b.id-a.id)
}
function persist(){
 try{localStorage.leafRecords=JSON.stringify(records);localStorage.dayleaf=JSON.stringify(data)}catch{statusLabel('Browser storage full')}
}
function cacheChanges(){
 let before=new Map(records.map(x=>[x.id,x])),after=new Map(data.map(x=>[x.id,x]))
 for(let id of new Set([...before.keys(),...after.keys()])){
 let old=before.get(id),item=after.get(id)||null
 if(JSON.stringify(old?.item)!==JSON.stringify(item))before.set(id,{id,rev:Math.max(Date.now(),(old?.rev||0)+1),item:item&&structuredClone(item)})
 }
 records=[...before.values()];dirty=true;persist()
}
async function sync(){
 if(localOnly){statusLabel('Saved in this browser');return}
 if(busy)return
 busy=true
 try{
 for(let i=0;i<5;i++){
 dirty=false
 let r=await fetch('/api/planner',{cache:'no-store'})
 if(!r.ok)throw Error()
 let {rows,tag}=await r.json()
 records=merge(records,rows)
 let next=structuredClone(records.map(x=>x.item).filter(Boolean))
 if(JSON.stringify(next)!==JSON.stringify(data)){data=next;render()}
 persist()
 if(JSON.stringify(records)!==JSON.stringify(rows)){
 statusLabel('Saving to cloud…')
 let out=await fetch('/api/planner',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({tag,rows:records})})
 if(out.status===409)continue
 if(!out.ok)throw Error()
 }
 if(!dirty){statusLabel('Cloud synced');return}
 }
 throw Error()
 }catch{statusLabel('Cloud sync pending · Retrying automatically')}finally{busy=false}
}
records=structuredClone(records)
if(localOnly){statusLabel('Saved in this browser');persist()}
else{
 addEventListener('storage',e=>{if(e.key==='leafRecords'&&e.newValue){records=merge(records,JSON.parse(e.newValue));sync()}})
 addEventListener('online',sync);addEventListener('focus',sync);setInterval(()=>{if(!document.hidden)sync()},30000);sync()
}
