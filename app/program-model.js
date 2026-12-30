// Shared, deterministic model. No network AI, clinical inference or invented records.
export const uid=()=>crypto.randomUUID();
export {today} from './dates.js';
import {today} from './dates.js';
import {idsDominio} from './metricas-deportivas.js';
export const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const shift=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return iso(d);};
export const monday=s=>shift(s,-(new Date(s+'T12:00:00').getDay()+6)%7);
export const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function youtube(value){try{const u=new URL(value);if(u.protocol!=='https:')return '';let id='';if(['youtu.be','www.youtu.be'].includes(u.hostname))id=u.pathname.split('/')[1];else if(['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com'].includes(u.hostname))id=u.pathname==='/watch'?u.searchParams.get('v'):['shorts','embed','live'].includes(u.pathname.split('/')[1])?u.pathname.split('/')[2]:'';return /^[a-zA-Z0-9_-]{11}$/.test(id||'')?'https://www.youtube.com/watch?v='+id:'';}catch{return '';}}
export const kinds=['profiles','programs','sessions','exercises','requirements','logs','templates','deliveries','pautas','recetas'];
// Tiempos de comida para filtrar el recetario.
export const tiemposReceta=[['desayuno','Desayuno y once'],['colacion','Colación'],['almuerzo','Almuerzo'],['cena','Cena']];
export const emptyData=()=>Object.fromEntries(kinds.map(k=>[k,[]]));
export const stateNames={draft:'Borrador',approved:'Aprobada',published:'Publicada',completed:'Completada',cancelled:'Cancelada'};
export const phases=['Calentamiento general','Calentamiento específico','Aproximación','Trabajo principal','Acondicionamiento','Vuelta a la calma'];
export function exerciseLibrary(base,overrides){const m=new Map(base.map(e=>[e.id,e]));overrides.forEach(e=>m.set(e.id,e));return [...m.values()];}
// Búsqueda de ejercicios en español o inglés, tolerante a errores de tipeo.
// Cada palabra buscada vale si aparece tal cual, como comienzo de palabra, con un error de tipeo o por un sinónimo.
const sinonimos={lagartija:['flexion','push up'],flexion:['push up'],zancada:['estocada','lunge'],estocada:['lunge'],dominada:['pull up','chin up'],sentadilla:['squat'],remo:['row'],mancuerna:['dumbbell'],pesa:['kettlebell','dumbbell'],plancha:['plank'],polea:['cable'],biceps:['curl'],gluteo:['glute','hip thrust'],isquio:['femoral','hamstring'],isquiotibial:['femoral','hamstring'],pantorrilla:['talones','calf'],gemelo:['talones','calf'],abdominal:['crunch','sit up','core'],abdomen:['abdominal','core'],hombro:['shoulder','press de hombros'],pecho:['chest','press de banca'],cadera:['hip'],bulgara:['rear foot elevated'],jalon:['pulldown'],arranque:['snatch'],cargada:['clean'],envion:['jerk'],banca:['bench'],movilidad:['mobility'],trotar:['carrera','running'],bici:['bicicleta','bike'],salto:['jump'],cuerda:['rope'],kettlebell:['pesa rusa'],barra:['barbell']};
const vacias=new Set(['con','de','del','la','el','los','las','a','al','en','y','un','una','the','with','and','of','to']);
const singular=w=>w.length>4&&w.endsWith('s')&&!w.endsWith('ss')?(/[lrnd]es$/.test(w)?w.slice(0,-2):w.slice(0,-1)):w;
function distancia(a,b,tope){if(Math.abs(a.length-b.length)>tope)return tope+1;let prev2=null,prev=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const cur=[i];let min=i;for(let j=1;j<=b.length;j++){let v=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));if(prev2&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])v=Math.min(v,prev2[j-2]+1);cur[j]=v;if(v<min)min=v;}if(min>tope)return tope+1;prev2=prev;prev=cur;}return prev[b.length];}
const indice=new WeakMap();
const nucleoDe=t=>t.split(' ').filter(w=>w&&!vacias.has(w)).map(singular).join(' ');
function palabrasDe(e){let x=indice.get(e);if(!x){const es=nucleoDe(norm(e.es||e.name)),en=nucleoDe(norm(e.nameEn||e.name));x={es,en,palabras:[...new Set(norm([e.name,e.es,e.nameEn,e.aliases,e.category,e.workType,e.equipment].filter(Boolean).join(' ')).split(' ').filter(Boolean).map(singular))]};indice.set(e,x);}return x;}
function parecido(w,palabras){let mejor=0;for(const t of palabras){if(t===w)return 3;if(t.startsWith(w))mejor=Math.max(mejor,w.length>1?2.5:1);else if(w.length>=4){const tope=w.length>=7?2:1;if(distancia(w,t,tope)<=tope||t.length>w.length&&distancia(w,t.slice(0,w.length),tope)<=tope)mejor=Math.max(mejor,1.4);else if(t.includes(w))mejor=Math.max(mejor,1.2);}}return mejor;}
function frase(f,palabras){let t=0;const ws=f.split(' ');for(const w of ws){const x=parecido(w,palabras);if(!x)return 0;t+=x;}return t/ws.length;}
export function searchLibrary(library,q,limit=40){
 const base=nucleoDe(norm(q));const activos=library.filter(e=>e.active!==false);
 if(!base)return activos.slice().sort((a,b)=>(a.es||a.name).localeCompare(b.es||b.name)).slice(0,limit);
 const grupos=base.split(' ').filter(w=>!vacias.has(w)).map(singular).map(w=>{const syn=Object.entries(sinonimos).filter(([k])=>k===w||w.length>=4&&distancia(w,k,w.length>=7?2:1)<=(w.length>=7?2:1)).flatMap(([,v])=>v);return [w,...syn];});
 if(!grupos.length)return [];
 return activos.map(e=>{const ix=palabrasDe(e);let score=0;for(const g of grupos){let v=0;for(const [k,f] of g.entries())v=Math.max(v,frase(f,ix.palabras)*(k?0.9:1));if(!v)return {e,score:0};score+=v;}
  if(ix.es===base||ix.en===base)score+=40;else if(ix.es.startsWith(base)||ix.en.startsWith(base))score+=12;else if(ix.es.includes(base)||ix.en.includes(base))score+=5;
  score-=Math.min(6,ix.es.split(' ').length*.4);return {e,score};})
  .filter(x=>x.score>0).sort((a,b)=>b.score-a.score||(a.e.es||a.e.name).localeCompare(b.e.es||b.e.name)).slice(0,limit).map(x=>x.e);
}
export function mentionAt(text,cursor=text.length){const before=text.slice(0,cursor),start=before.lastIndexOf('@');if(start<0||start>0&&!/[\s(]/.test(before[start-1]))return null;const query=before.slice(start+1);return /[\n\r@]/.test(query)||query.length>100?null:{start,end:cursor,query};}
export function block(kind='exercise'){return {id:uid(),kind,phase:'Trabajo principal',title:'',body:'',exerciseId:'',videoUrl:'',mentions:[],sets:'',reps:'',load:'',rest:kind==='exercise'?'descansar lo necesario entre set':'',tempo:'',rpe:'',format:'Libre',interval:'',work:'',rounds:'',scaling:''};}
export function newSession(program,date=today()){return {id:uid(),programId:program.id,patientId:program.patientId,date,title:'',goal:'',duration:60,type:'Fuerza',status:'draft',blocks:[],revision:0,history:[],notes:''};}
export function sessionProblems(s){const errors=[];if(!s.title.trim())errors.push('Falta el título');if(!s.blocks.length)errors.push('Añade al menos un bloque');for(const [i,b] of s.blocks.entries()){const p=`Bloque ${i+1}: `;if(!b.title.trim())errors.push(p+'falta el nombre');if(b.kind==='circuit'&&!b.body.trim())errors.push(p+'escribe los ejercicios');if((b.body+' '+b.title).includes('@'))errors.push(p+'hay una mención @ pendiente de seleccionar');}return errors;}
export const sessionSnapshot=s=>{const {history,revision,updated,...body}=s;return body;};
export const sessionContent=s=>{const {status,...body}=sessionSnapshot(s);return JSON.stringify(body);};
// Ajuste de carga al copiar: escala los kilos o libras escritos en la carga y suma o resta series.
export function ajustarCarga(s,{pct=0,series=0}={}){if(!pct&&!series)return s;const x=structuredClone(s);
 for(const b of x.blocks){if(b.kind!=='exercise')continue;
  if(pct&&b.load)b.load=String(b.load).replace(/(\d+(?:[.,]\d+)?)(\s*(?:kg|kgs|lb|lbs|libras|kilos?)\b)/gi,(_,n,u)=>{const v=parseFloat(n.replace(',','.'))*(1+pct/100),r=Math.round(v*2)/2;return String(r).replace('.',',')+u;});
  if(series&&/^\d+$/.test(String(b.sets||'')))b.sets=String(Math.max(1,Math.min(20,+b.sets+series)));}
 return x;}
export function copySession(s,program,date){return {...structuredClone(s),id:uid(),patientId:program.patientId,programId:program.id,date,status:'draft',revision:0,history:[],blocks:s.blocks.map(b=>({...structuredClone(b),id:uid()}))};}
export function trainingStats(sessions,logs){const scheduled=sessions.filter(s=>s.status!=='cancelled'),completed=scheduled.filter(s=>s.status==='completed');return {scheduled:scheduled.length,completed:completed.length,adherence:scheduled.length?Math.round(completed.length/scheduled.length*100):0,minutes:scheduled.reduce((a,s)=>a+Number(s.duration),0),pain:logs.filter(l=>Number(l.pain)>0).length};}
export function comparable(a,b){return ['exerciseId','metric','unit','load','standard','conditions'].every(k=>norm(a[k])===norm(b[k]))&&!!a.exerciseId;}
export function mergeExercises(library,rows){const added=[],duplicates=[],pending=[];for(const [i,r] of rows.entries()){const name=String(r.name||r.Name||r.Nombre||r.Ejercicio||'').trim();if(!name)continue;const raw=String(r.videoUrl||r.Video||r.URL||r.Link||r.YouTube||r.video||r.url||'').trim(),video=youtube(raw);const e={id:uid(),name,aliases:String(r.aliases||r.Alias||''),category:String(r.category||r.Categoría||''),equipment:String(r.equipment||r.Equipamiento||''),notes:String(r.notes||r.Descripción||''),variants:String(r.variants||''),source:String(r.source||'Importación'),videoUrl:video,active:true};if([...library,...added].some(x=>norm(x.name)===norm(name)||video&&youtube(x.videoUrl)===video)){duplicates.push({name,row:i+1});continue;}if(!video)pending.push({name,reason:raw?'El enlace no es un video directo de YouTube':'Sin video'});added.push(e);}return {added,duplicates,pending};}
export function parseCSV(text){const rows=[];let row=[],cell='',quote=false;const first=text.split('\n')[0],sep=(first.match(/;/g)||[]).length>(first.match(/,/g)||[]).length?';':',';for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quote&&text[i+1]==='"'){cell+='"';i++;}else quote=!quote;}else if(c===sep&&!quote){row.push(cell);cell='';}else if((c==='\n'||c==='\r')&&!quote){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(Boolean))rows.push(row);row=[];cell='';}else cell+=c;}row.push(cell);if(row.some(Boolean))rows.push(row);const headers=(rows.shift()||[]).map(x=>x.replace(/^\uFEFF/,'').trim());return rows.map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]||''])));}

// Schema validation is shared by the web API, local SQLite and imports.
export function validateTraining(raw,patientIds,{history=false}={}){
 const fail=m=>{throw new Error(m||'Revisa los datos de entrenamiento.');};
 const str=(x,max=2000)=>{if(typeof x!=='string'||x.length>max)fail('Texto demasiado largo o inválido.');return x;};
 const id=x=>{if(typeof x!=='string'||!/^[a-zA-Z0-9-]{1,100}$/.test(x))fail('Identificador inválido.');return x;};
 const date=x=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(x)||iso(new Date(x+'T12:00:00'))!==x)fail('Fecha inválida.');return x;};
 const num=(x,min,max)=>{if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max)fail('Número fuera de rango.');return x;};
 const choice=(x,values)=>{if(!values.includes(x))fail('Opción no válida.');return x;};
 const patient=x=>{id(x);if(!patientIds.has(x))fail('El cliente no pertenece a esta cuenta.');return x;};
 const arr=(x,max,fn)=>{if(!Array.isArray(x)||x.length>max)fail('Demasiados registros.');const y=x.map(fn);if(y.some(e=>e?.id)&&new Set(y.map(e=>e.id)).size!==y.length)fail('Hay identificadores duplicados.');return y;};
 const texts=(x,keys,max=2000)=>Object.fromEntries(keys.map(k=>[k,str(x[k]??'',max)]));
 const video=x=>{str(x||'',600);if(x&&!youtube(x))fail('Usa el enlace directo del video de YouTube.');return x?youtube(x):'';};
 const hora=x=>{if(x!==''&&!/^\d{2}:\d{2}$/.test(String(x)))fail('Hora inválida.');return String(x);};
 const checkBlock=b=>({id:id(b.id),kind:choice(b.kind,['exercise','circuit','text','list','table']),...texts(b,['title','phase'],180),...texts(b,['body'],8000),...texts(b,['sets','reps','load','rest','tempo','rpe','interval','work','rounds'],200),...texts(b,['scaling']),format:choice(b.format||'Libre',['Libre','AMRAP','EMOM','For time','Intervalos']),...(b.ownTitle?{ownTitle:true}:{}),...(b.domain?{domain:choice(b.domain,idsDominio)}:{}),...(b.minutes?{minutes:num(b.minutes,1,300)}:{}),exerciseId:b.exerciseId?id(b.exerciseId):'',videoUrl:video(b.videoUrl),mentions:arr(b.mentions||[],100,e=>({id:id(e.id),name:str(e.name,180),videoUrl:video(e.videoUrl)}))});
 const checkSession=s=>({id:id(s.id),programId:id(s.programId),patientId:patient(s.patientId),date:date(s.date),title:str(s.title,180),goal:str(s.goal,2000),duration:num(s.duration,5,600),type:str(s.type,100),status:choice(s.status,Object.keys(stateNames)),notes:str(s.notes||'',4000),...(s.time?{time:hora(s.time)}:{}),...(s.domain?{domain:choice(s.domain,idsDominio)}:{}),blocks:arr(s.blocks,100,checkBlock)});
 const d=emptyData();
 d.profiles=arr(raw.profiles,10000,p=>({id:patient(p.id),service:choice(p.service,['nutrition','training','both']),...texts(p,['email','phone','sport','level','targetCategory','experience','competitionExperience','goal','availability','equipment','extraTraining','injuries','restrictions','sleep','recovery','fatigue','strengths','priorities','capacity','conditioning','competition','competitionDate','competitionMode','qualifiers','phase','age']),minutes:num(p.minutes??60,5,600),days:arr(p.days||[],7,x=>num(x,0,6)),competes:!!p.competes}));
 d.programs=arr(raw.programs,10000,p=>({id:id(p.id),patientId:patient(p.patientId),name:str(p.name,180),goal:str(p.goal,2000),start:date(p.start),category:str(p.category||'',100),archived:!!p.archived}));
 const pm=new Map(d.programs.map(p=>[p.id,p]));
 d.sessions=arr(raw.sessions,30000,s=>{const x=checkSession(s);if(pm.get(x.programId)?.patientId!==x.patientId)fail('La sesión y el programa deben corresponder al mismo cliente.');if(['approved','published','completed'].includes(x.status)&&sessionProblems(x).length)fail(sessionProblems(x).join('. '));return {...x,revision:Number.isInteger(s.revision)?s.revision:0,history:history?arr(s.history||[],20,h=>({at:str(h.at,50),revision:num(h.revision,0,1000000),snapshot:checkSession(h.snapshot)})):[]};});
 d.exercises=arr(raw.exercises,10000,e=>({id:id(e.id),...texts(e,['name','category'],180),...texts(e,['aliases','equipment','notes','variants','source']),videoUrl:video(e.videoUrl),active:e.active!==false}));
 d.requirements=arr(raw.requirements,10000,r=>({id:id(r.id),patientId:patient(r.patientId),...texts(r,['category','movement','capacity','target','standard','reps','wod','technique','pain','next','source','date']),referenceType:choice(r.referenceType,['personal','orientative','official']),verified:!!r.verified}));
 d.logs=arr(raw.logs,30000,l=>{if(!d.sessions.some(s=>s.id===l.sessionId&&s.patientId===l.patientId))fail('Registro sin sesión válida.');return {id:id(l.id),sessionId:id(l.sessionId),patientId:patient(l.patientId),date:date(l.date),rpe:num(l.rpe,0,10),pain:num(l.pain,0,10),recovery:choice(l.recovery,['Buena','Regular','Baja','No evaluada']),comment:str(l.comment,4000),videoUrl:video(l.videoUrl),entries:arr(l.entries||[],100,e=>({...texts(e,['exerciseId','blockId','metric','unit','load','standard','conditions','sets','reps'],200),value:num(e.value,0,1000000)}))};});
 d.templates=arr(raw.templates,2000,t=>({id:id(t.id),name:str(t.name,180),sessions:arr(t.sessions,100,s=>({...checkSession(s),history:[],revision:0}))}));
 d.deliveries=arr(raw.deliveries,30000,e=>({id:id(e.id),patientId:patient(e.patientId),week:date(e.week),filename:str(e.filename,300),created:str(e.created,50),status:choice(e.status,['downloaded']),sessions:arr(e.sessions,100,s=>({id:id(s.id),revision:num(s.revision,1,1000000)}))}));
 // Plantillas de pauta de nutrición: comidas con sus horarios y porciones por grupo de intercambio.
 const porciones=x=>Object.fromEntries(Object.entries(x&&typeof x==='object'&&!Array.isArray(x)?x:{}).slice(0,20).map(([k,v])=>{if(!/^[a-z]{1,20}$/.test(k))fail('Grupo inválido.');return [k,num(v,0,100)];}));
 d.pautas=arr(raw.pautas||[],500,t=>({id:id(t.id),name:str(t.name,120),created:str(t.created||'',50),kcal:num(t.kcal||0,0,20000),counts:porciones(t.counts),meals:arr(t.meals,12,x=>({name:str(x.name,80),time:hora(x.time||''),end:hora(x.end||''),example:str(x.example||'',600),portions:porciones(x.portions)}))}));
 // Recetario de la consulta: porciones de intercambio que aporta una porción de cada receta.
 d.recetas=arr(raw.recetas||[],500,t=>({id:id(t.id),name:str(t.name,120),created:str(t.created||'',50),minutes:num(t.minutes||0,0,600),meals:[...new Set(arr(t.meals||[],4,x=>choice(x,tiemposReceta.map(m=>m[0]))))],portions:porciones(t.portions),ingredients:str(t.ingredients||'',3000),steps:str(t.steps||'',4000),visible:t.visible!==false}));
 return d;
}

export function proposeWeek({profile,program,start,library,logs=[],weeks=1}){
 if(!profile?.days?.length)throw new Error('Completa los días disponibles en la anamnesis.');
 if(!String(profile.equipment||'').trim())throw new Error('Registra el equipamiento disponible; no se asumirá el del box.');
 const painful=[profile.injuries,profile.restrictions].some(x=>x&& !/^(sin molestias|sin lesiones|sin restricciones|ninguna|ninguno|no)$/i.test(x.trim()))||logs.slice(-5).some(l=>l.pain>0);
 const low=norm(profile.recovery+' '+profile.fatigue).match(/baj|alta|mala/)||logs.slice(-3).some(l=>l.recovery==='Baja'||l.rpe>=9);
 const notes=['Borrador basado en reglas locales y tu biblioteca. Revisa técnica, selección y carga antes de aprobar.','No se calcularon RM ni cargas oficiales. La carga se valida con ejecución y esfuerzo en la sesión.'];
 if(painful)notes.push('Hay molestias o restricciones: se proponen espacios de revisión, sin asignar automáticamente ejercicios.');
 if(low)notes.push('Recuperación baja o esfuerzo alto registrado: volumen reducido y sin aumento automático de carga.');
 if(String(profile.extraTraining||'').trim())notes.push('Hay clases o entrenamiento adicional: coordina la distribución para evitar duplicar cargas.');
 if(profile.level)notes.push('Nivel declarado: '+profile.level+'. Confirmar capacidad y técnica; no se infiere por RM.');
 if(profile.phase)notes.push('Etapa indicada: '+profile.phase+'. Ajustar el contenido a esta fase antes de aprobar.');
 if(profile.priorities)notes.push('Prioridades del entrenador: '+profile.priorities);
 if(profile.capacity)notes.push('Capacidades registradas: '+profile.capacity);
 if(profile.competes)notes.push('Competencia: '+profile.competition+' · '+(profile.competitionDate||'fecha pendiente')+'. Revisa los requisitos oficiales antes de prescribir cargas.');
 const eq=norm(profile.equipment),has=s=>eq.includes(s),select=names=>names.map(n=>library.find(e=>e.active!==false&&norm(e.name)===norm(n))).find(Boolean);
 const choices=[has('mancuerna')||has('kettlebell')?select(['Goblet Squat']):select(['Air Squat']),has('mancuerna')?select(['Dumbbell Romanian Deadlift']):select(['Single Leg Romanian Deadlift']),has('anilla')?select(['Ring Row']):select(['Knee Push Up','Push Up'])];
 const sessions=[];for(let w=0;w<Math.min(4,Math.max(1,weeks));w++)for(const [i,day] of [...profile.days].sort((a,b)=>a-b).entries()){
 const s=newSession(program,shift(monday(start),w*7+day));s.title=['Base y control','Fuerza y consistencia','Técnica y capacidad'][i%3];s.goal=profile.goal||program.goal||'Consolidar una ejecución consistente y registrar el punto de partida';s.duration=profile.minutes;s.type='Mixta';s.notes=notes.join('\n');
 const text=(phase,title,body)=>({...block('text'),phase,title,body});
 s.blocks.push(text(phases[0],'Preparación general','5–8 min de movimiento suave y movilidad cómoda. Revisa cómo llega hoy el cliente.'),text(phases[1],'Preparación específica','Ensaya los patrones de la sesión sin fatiga. Confirma rango cómodo y técnica.'),text(phases[2],'Series de aproximación','1–3 aproximaciones progresivas, separadas de las series efectivas. Sin prueba máxima. Descansar lo necesario entre set.'));
 if(painful)s.blocks.push(text(phases[3],'Selección pendiente de revisión','Revisar molestias y restricciones con el profesional antes de elegir ejercicios, carga y volumen.'));
 else for(const e of [choices[i%choices.length],choices[(i+1)%choices.length]].filter(Boolean)){const b=block();Object.assign(b,{title:e.name,exerciseId:e.id,videoUrl:youtube(e.videoUrl),sets:low||profile.minutes<45?'2':'3',reps:'6–8',load:'Carga por validar en sesión; técnica estable',rpe:low?'5–6':'6–7',scaling:'Ajustar rango y variante según evaluación del entrenador.'});s.blocks.push(b);}
 s.blocks.push(text(phases[4],'Acondicionamiento a definir','Selecciona modalidad y duración según evaluación, equipo y clases adicionales. Prioriza un ritmo sostenible; registra el resultado.'),text(phases[5],'Cierre y registro','3–5 min suaves. Registrar esfuerzo, molestias, recuperación y ejecución.'));
 if(profile.minutes<45)s.notes+='\nSesión corta: validar tiempos y recortar accesorios antes de aprobar.';sessions.push(s);}
 return {sessions,notes};
}
export function adjustDraft(session,instruction,library){
 const s=structuredClone(session),q=norm(instruction),changes=[];s.status='draft';
 const minutes=q.match(/(\d{2,3}) min/);if(minutes){const target=Math.min(240,Math.max(15,+minutes[1]));s.duration=target;changes.push('Duración prevista: '+target+' min. Valida que los bloques quepan en ese tiempo.');}
 if(/volumen|reduce|reducir/.test(q)){for(const b of s.blocks)if(b.kind==='exercise'&&/^\d+$/.test(b.sets)){const before=b.sets;b.sets=String(Math.max(1,+b.sets-1));if(before!==b.sets)changes.push(b.title+': de '+before+' a '+b.sets+' series.');}}
 if(/hombro/.test(q)){for(const b of s.blocks){const e=library.find(e=>e.id===b.exerciseId);if(e&&/push|shoulder|overhead|press|handstand/.test(norm(e.name+' '+e.category))){b.scaling=(b.scaling+' Revisar carga de hombros; sustituir o retirar si no es tolerada.').trim();changes.push(b.title+': señalada para revisar el trabajo de hombros.');}}}
 if(/remo/.test(q)){s.goal='Priorizar técnica de remo. '+s.goal;s.blocks.unshift({...block('text'),phase:phases[1],title:'Técnica de remo · revisión',body:'Definir con el entrenador si se trata de ergómetro o tracción. Elegir variante de la biblioteca, mantener ritmo cómodo y registrar la ejecución.'});changes.push('Añadido bloque técnico de remo pendiente de concretar modalidad y dosis.');}
 if(!changes.length)throw new Error('Puedo reducir volumen, adaptar la duración o señalar una prioridad de remo/hombros. Para otros cambios, edita los bloques manualmente.');
 return {session:s,changes};
}
