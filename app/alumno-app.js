// App del alumno: inicio del día, porciones cumplidas, peso y sensaciones, fotos y ciclo con consentimiento, y marca del profesional.
// alumno.js pone la vista y las piezas comunes; aquí solo está lo de esta parte.
import {cumplimiento,anillosSemana,racha,resumenCiclo,sensacionesDia,ACENTOS,POSES,CUMPLE} from './progreso-alumno.js';

export function crearAppAlumno({h,ico,num,estado,pintar,irA,avisar,hecha,hoy,mover,lunes,fecha,fechaLarga,diaSemana}){
 const E=()=>estado(),app=()=>E().datos?.app||{},pros=()=>{const l=(E().datos?.profesionales||[]).map(p=>p.nombre).filter(Boolean);return (l.length?l:E().datos?.entrenadores||[]).join(' y ')||'tu profesional';};
 const local={porciones:null,guardado:'',dia:null,consintiendo:'',retirando:'',borrando:'',fotos:new Map(),fecha:'',pose:'frente',subiendo:false};
 async function api(ruta,method='GET',body){const r=await fetch('/api/alumno/'+ruta,{method,...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})}),d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'No se pudo guardar. Intenta de nuevo.');return d;}
 const intentar=async(boton,fn)=>{if(boton)boton.disabled=true;try{await fn();}catch(e){if(boton)boton.disabled=false;avisar(e instanceof TypeError?'No hay conexión. Intenta de nuevo.':e.message);}};
 const corta=f=>fecha(f).toLocaleDateString('es-CL',{day:'numeric',month:'short'}).replace('.','');
 const kg=v=>num(v,1)+' kg';

 /* ---------- Porciones del día ---------- */
 const registro=()=>local.porciones?.fecha===hoy()?local.porciones:(app().porciones||[]).find(p=>p.fecha===hoy());
 const objetivoDe=p=>Object.fromEntries(p.grupos.filter(g=>!g.libre&&g.porciones>0).map(g=>[g.id,g.porciones]));
 const textoTotal=(hecho,obj)=>{const pct=cumplimiento(hecho,obj)||0;return {pct,texto:pct+' % de tu pauta'};};
 let reloj=0,enviando=null,pendiente=false;
 async function guardarPorciones(){
  if(enviando){pendiente=true;return;}
  const b=local.porciones;if(!b)return;const foto=JSON.stringify(b);
  enviando=(async()=>{try{const d=await api('pauta-dia','PUT',b);
    const a=E().datos.app;a.porciones=[...a.porciones.filter(p=>p.fecha!==d.dia.fecha),d.dia];if(JSON.stringify(local.porciones)===foto)local.porciones=null;estadoGuardado('Guardado');
   }catch(e){estadoGuardado('Sin guardar');avisar(e instanceof TypeError?'No hay conexión. Tus porciones se guardarán con el próximo cambio.':e.message);}})();
  await enviando;enviando=null;if(pendiente){pendiente=false;guardarPorciones();}
 }
 const estadoGuardado=t=>{local.guardado=t;const s=document.getElementById('al-porc-estado');if(s)s.textContent=t;};
 // Si cierra la app justo después de mover un control, se envía igual.
 addEventListener('pagehide',()=>{if(local.porciones)fetch('/api/alumno/pauta-dia',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(local.porciones),keepalive:true}).catch(()=>{});});
 function porcionesDia(p,molde){
  const objetivo=objetivoDe(p),grupos=p.grupos.filter(g=>objetivo[g.id]);if(!grupos.length)return null;
  const hecho={...(registro()?.hecho||{})},t=textoTotal(hecho,objetivo);
  const total=h('strong',{},t.texto),barra=h('span',{style:'width:'+t.pct+'%'}),riel=h('span',{class:'al-progreso',role:'progressbar','aria-label':'Pauta cumplida hoy','aria-valuemin':'0','aria-valuemax':'100','aria-valuenow':String(t.pct)},barra);
  const cambiar=(id,v)=>{if(v>0)hecho[id]=v;else delete hecho[id];local.porciones={fecha:hoy(),hecho:{...hecho},objetivo,molde:molde?.nombre||''};
   const n=textoTotal(hecho,objetivo);total.textContent=n.texto;barra.style.width=n.pct+'%';riel.setAttribute('aria-valuenow',String(n.pct));estadoGuardado('Guardando…');clearTimeout(reloj);reloj=setTimeout(guardarPorciones,700);};
  return h('div',{class:'al-llevas'},
   h('div',{class:'al-porc-total'},total,h('small',{id:'al-porc-estado',role:'status'},local.guardado),riel),
   h('ul',{},grupos.map(g=>{const meta=g.porciones,val=hecho[g.id]||0,id='al-porc-'+g.id,sal=h('output',{for:id},num(val,2)+' de '+num(meta,2));
    const texto=v=>num(v,2)+' de '+num(meta,2)+' porciones';
    const ctl=h('input',{id,type:'range',min:'0',max:String(Math.max(Math.ceil(meta)+2,val)),step:'0.5',class:'al-rpe al-porc-ctl','aria-valuetext':texto(val),oninput:e=>{const v=Number(e.target.value);sal.textContent=num(v,2)+' de '+num(meta,2);e.target.setAttribute('aria-valuetext',texto(v));fila.classList.toggle('es-lista',v>=meta);cambiar(g.id,v);}});ctl.value=String(val);
    const fila=h('li',{class:val>=meta?'es-lista':''},h('label',{for:id},g.nombre),sal,ctl);return fila;})));
 }

 /* ---------- Inicio ---------- */
 const R=34,LARGO=2*Math.PI*R;
 function anillo({pct,hecho,total},nombre,detalle,clase){
  const t=document.createElement('template');t.innerHTML=`<svg viewBox="0 0 80 80" aria-hidden="true" focusable="false"><circle cx="40" cy="40" r="${R}"/><circle class="al-anillo-hecho" cx="40" cy="40" r="${R}" stroke-dasharray="${(Math.min(100,pct||0)/100*LARGO).toFixed(1)} ${LARGO.toFixed(1)}"${pct?'':' hidden'}/></svg>`;
  return h('li',{class:'al-anillo '+clase},h('span',{class:'al-anillo-dibujo'},t.content.firstChild,h('strong',{},total?hecho+' de '+total:'—')),h('span',{},h('b',{},nombre),h('small',{},detalle)));
 }
 function moldeDeHoy(){const ms=E().datos?.nutricion?.pauta?.moldes||[];return ms.find(m=>m.dias.includes((fecha(hoy()).getDay()+6)%7))||null;}
 function avisos(){const l=app().avisos||[];return l.length?h('section',{class:'al-fijados','aria-label':'Avisos de tu profesional'},l.map(a=>h('article',{},ico('pin',18),h('div',{},h('h2',{},a.titulo),a.texto?h('p',{},a.texto):null)))):null;}
 function inicio(bienestar){
  const d=E().datos,t=hoy(),a=app(),dias=Array.from({length:7},(_,i)=>mover(lunes(t),i)),deHoy=d.sesiones.filter(s=>s.date===t),semana=d.sesiones.filter(s=>dias.includes(s.date)).map(s=>({hecha:hecha(s.id)}));
  const prox=d.sesiones.find(s=>s.date>t),pauta=d.nutricion?.pauta,molde=moldeDeHoy(),reg=registro(),porciones=[...(a.porciones||[]).filter(p=>p.fecha!==reg?.fecha),...(reg?[reg]:[])];
  const an=anillosSemana({dias,hoy:t,sesiones:semana,porciones}),n=racha([...porciones.filter(p=>Object.keys(p.hecho).length).map(p=>p.fecha),...(a.dias||[]).map(x=>x.fecha),...(d.bienestar||[]).map(x=>x.fecha),...d.sesiones.filter(s=>s.date<=t&&hecha(s.id)).map(s=>s.date)],t);
  const cita=d.nutricion?.proximoControl||'',objetivo=reg?.objetivo,pct=reg?cumplimiento(reg.hecho,objetivo):0,partes=[];let i=0;const paso=()=>({style:'--i:'+(i++)});
  partes.push(avisos());
  partes.push(h('section',{class:'al-hoy-tarjetas al-entra',...paso(),'aria-label':'Lo de hoy'},
   h('button',{type:'button',class:'al-hoy-tarjeta es-entreno',onclick:()=>{E().dia=t;E().semana=lunes(t);irA('entreno');}},ico('dumbbell',20),
    h('span',{},h('small',{},deHoy.length>1?'Tus '+deHoy.length+' sesiones de hoy':'Tu sesión de hoy'),h('strong',{},deHoy.length?deHoy.map(s=>s.title||'Sesión').join(' y '):'Descanso'),
     h('small',{},deHoy.length?(deHoy.every(s=>hecha(s.id))?'Hecha':deHoy.map(s=>[s.time,s.duration?s.duration+' min':''].filter(Boolean).join(' · ')).filter(Boolean).join(' y ')||'Toca para verla'):prox?'Siguiente: '+(prox.title||'Sesión')+', '+diaSemana(prox.date).toLowerCase()+' '+corta(prox.date):'Sin sesiones publicadas')),ico('chevron-right',20)),
   pauta?h('button',{type:'button',class:'al-hoy-tarjeta es-pauta',onclick:()=>irA('nutricion')},ico('utensils',20),
    h('span',{},h('small',{},'Tu pauta de hoy'),h('strong',{},molde?molde.nombre:pauta.titulo||'Tu plan diario'),h('small',{},num(molde?molde.energia:pauta.energia,0)+' kcal · '+(reg?pct+' % cumplida':'marca tus porciones'))),ico('chevron-right',20)):null,
   (app().citas||[]).length?(x=>h('button',{type:'button',class:'al-hoy-tarjeta',onclick:()=>irA('controles')},ico('calendar-days',20),h('span',{},h('small',{},'Tu próxima cita'),h('strong',{},diaSemana(x.fecha)+' '+corta(x.fecha)+', '+x.hora),h('small',{},x.servicio+(x.modalidad==='online'?' · en línea':' · presencial'))),ico('chevron-right',20)))(app().citas[0]):cita&&cita>=t?h('button',{type:'button',class:'al-hoy-tarjeta',onclick:()=>irA('controles')},ico('calendar-days',20),h('span',{},h('small',{},'Tu próximo control'),h('strong',{},diaSemana(cita)+' '+corta(cita)),h('small',{},cita===t?'Es hoy':(x=>x===1?'Mañana':'En '+x+' días')(Math.round((fecha(cita)-fecha(t))/864e5)))),ico('chevron-right',20)):null));
  partes.push(h('div',{class:'al-entra',...paso()},bienestar));
  partes.push(h('section',{class:'al-ctl-parte al-entra',...paso()},h('div',{class:'al-ctl-cab'},h('h2',{},'Tu semana'),n?h('span',{},n===1?'1 día con registros':n+' días seguidos con registros'):null),
   h('ul',{class:'al-anillos'},anillo(an.entreno,'Entrenamiento',an.entreno.total?'sesiones hechas':'sin sesiones esta semana','es-entreno'),pauta?anillo(an.pauta,'Pauta','días con '+CUMPLE+' % o más','es-pauta'):null)));
  if(a.recursos?.length)partes.push(h('section',{class:'al-ctl-parte al-entra',...paso()},h('h2',{},'Recursos de tu profesional'),h('ul',{class:'al-recursos'},a.recursos.map(r=>h('li',{},h('a',{href:r.url,target:'_blank',rel:'noopener noreferrer'},h('span',{},h('strong',{},r.titulo),r.nota?h('small',{},r.nota):null),ico('external-link',18)))))));
  return h('div',{class:'al-inicio'},partes);
 }

 /* ---------- Peso y sensaciones ---------- */
 function miDia(){
  const t=hoy(),g=(app().dias||[]).find(x=>x.fecha===t),b=local.dia?.fecha===t?local.dia:{fecha:t,peso:g?.peso!=null?String(g.peso).replace('.',','):'',sensaciones:[...(g?.sensaciones||[])],nota:g?.nota||''},poner=()=>{local.dia=b;};
  const previos=(app().dias||[]).filter(x=>x.peso!==null).slice().sort((x,y)=>y.fecha.localeCompare(x.fecha)).slice(0,5);
  return h('section',{class:'al-ctl-parte'},h('div',{class:'al-ctl-cab'},h('h2',{},'Cómo estás hoy'),g?h('span',{},'Registrado'):null),
   h('form',{class:'al-midia',onsubmit:e=>{e.preventDefault();intentar(e.submitter,async()=>{const n=b.peso.trim().replace(',','.');const d=await api('dia','PUT',{fecha:t,peso:n===''?null:Number.isFinite(Number(n))?Number(n):0,sensaciones:b.sensaciones,nota:b.nota});app().dias=[...app().dias.filter(x=>x.fecha!==t),d.dia];local.dia=null;pintar();avisar('Guardado. Tu profesional ya lo puede ver.');});}},
    h('label',{class:'al-reg-campo'},h('span',{},'Peso (opcional)'),h('span',{class:'al-con-unidad'},h('input',{id:'al-dia-peso',type:'text',inputmode:'decimal',maxlength:'6',autocomplete:'off',value:b.peso,oninput:e=>{b.peso=e.target.value;poner();}}),h('small',{},'kg'))),
    h('fieldset',{},h('legend',{},'Hoy me siento'),h('div',{class:'al-sensaciones'},sensacionesDia.map(([k,n])=>h('button',{type:'button',class:'al-chip-sens','aria-pressed':String(b.sensaciones.includes(k)),onclick:e=>{const on=!b.sensaciones.includes(k);b.sensaciones=on?[...b.sensaciones,k]:b.sensaciones.filter(x=>x!==k);e.currentTarget.setAttribute('aria-pressed',String(on));poner();}},n)))),
    h('label',{class:'al-reg-campo'},h('span',{},'Algo que contar (opcional)'),(()=>{const a=h('textarea',{id:'al-dia-nota',class:'al-msj',rows:'2',maxlength:'500',oninput:e=>{b.nota=e.target.value;poner();}});a.value=b.nota;return a;})()),
    h('button',{type:'submit',class:'al-boton'},ico('check',16),g?'Guardar cambios':'Guardar')),
   previos.length?h('ul',{class:'al-pesos','aria-label':'Tus últimos pesos'},previos.map((x,i)=>{const antes=previos[i+1],c=antes?Math.round((x.peso-antes.peso)*10)/10:null;return h('li',{},h('span',{},corta(x.fecha)),h('strong',{},kg(x.peso)),h('small',{},c===null?'':c===0?'igual':(c>0?'+':'−')+num(Math.abs(c),1)));})):null,
   previos.length>1?h('p',{class:'al-ctl-texto'},'El peso cambia de un día a otro por agua y comida. Mira la tendencia, no un solo día.'):null);
 }

 /* ---------- Consentimiento: se da y se retira en la misma sección ---------- */
 const TEXTOS={
  fotos:{titulo:'Fotos de progreso',icono:'camera',invita:'Guarda fotos para comparar tus cambios con el tiempo.',puntos:()=>['Las ven solo tú y '+pros()+'.','No se publican ni se usan para otra cosa.','Puedes borrar una foto cuando quieras. Si retiras el permiso, se borran todas.'],acepta:()=>'Acepto guardar mis fotos y compartirlas con '+pros()+'.',boton:'Activar fotos',retira:'Se borrarán todas tus fotos y no se podrán recuperar.'},
  ciclo:{titulo:'Ciclo menstrual',icono:'droplet',invita:'Registra tus períodos para que tu plan los tome en cuenta.',puntos:()=>['Lo ven solo tú y '+pros()+'.','Sirve para ajustar tu entrenamiento y tu alimentación. No predice fertilidad ni reemplaza una consulta médica.','Si retiras el permiso, se borran todos tus registros.'],acepta:()=>'Acepto registrar mi ciclo y compartirlo con '+pros()+'.',boton:'Activar registro',retira:'Se borrarán todos tus registros del ciclo y no se podrán recuperar.'}};
 const consentir=(tipo,acepta,boton)=>intentar(boton,async()=>{await api('consentimiento','PUT',{tipo,acepta});const a=app();if(tipo==='fotos')a.fotos=acepta?{...a.fotos,activo:true}:{activo:false,lista:[]};else a.ciclo={...a.ciclo,activo:acepta,periodos:acepta?a.ciclo.periodos:[]};if(!acepta&&tipo==='fotos')local.fotos.clear();local.consintiendo=local.retirando='';pintar();avisar(acepta?'Listo. Ya puedes registrar.':'Permiso retirado. Tus registros se borraron.');});
 function pedirPermiso(tipo){
  const x=TEXTOS[tipo];if(local.consintiendo!==tipo)return h('section',{class:'al-ctl-parte'},h('h2',{},x.titulo),h('p',{class:'al-ctl-texto'},x.invita),h('button',{type:'button',class:'al-boton al-boton-suave',onclick:()=>{local.consintiendo=tipo;pintar();document.getElementById('al-acepto-'+tipo)?.focus();}},ico(x.icono,18),x.boton));
  const ok=h('button',{type:'button',class:'al-boton',disabled:true,onclick:e=>consentir(tipo,true,e.currentTarget)},x.boton);
  return h('section',{class:'al-ctl-parte'},h('h2',{},x.titulo),h('div',{class:'al-permiso'},h('ul',{},x.puntos().map(p=>h('li',{},p))),h('label',{},h('input',{type:'checkbox',id:'al-acepto-'+tipo,onchange:e=>{ok.disabled=!e.target.checked;}}),h('span',{},x.acepta())),h('div',{class:'al-parte-acc'},h('button',{type:'button',class:'al-boton al-boton-suave',onclick:()=>{local.consintiendo='';pintar();}},'Ahora no'),ok)));
 }
 function retirar(tipo){
  if(local.retirando!==tipo)return h('button',{type:'button',class:'al-ctl-escribir al-retirar',onclick:()=>{local.retirando=tipo;pintar();}},'Retirar mi permiso');
  return h('div',{class:'al-permiso',role:'alertdialog','aria-label':'Retirar permiso'},h('p',{},TEXTOS[tipo].retira),h('div',{class:'al-parte-acc'},h('button',{type:'button',class:'al-boton al-boton-suave',onclick:()=>{local.retirando='';pintar();}},'Cancelar'),h('button',{type:'button',class:'al-boton',onclick:e=>consentir(tipo,false,e.currentTarget)},'Retirar y borrar')));
 }

 /* ---------- Fotos ---------- */
 async function preparar(archivo){
  if(!/^image\//.test(archivo.type))throw new Error('Elige una imagen.');
  let img;try{img=await createImageBitmap(archivo,{imageOrientation:'from-image'});}catch{throw new Error('No se pudo leer la foto. Prueba con otra.');}
  // Al volver a dibujarla se pierden los datos del archivo original, como la ubicación.
  for(const [lado,q] of [[1280,.82],[1100,.75],[900,.7]]){const k=Math.min(1,lado/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);const u=c.toDataURL('image/jpeg',q);if(u.length<690000)return u;}
  throw new Error('La foto es muy grande. Prueba con otra.');
 }
 function imagen(f,alt){const el=h('img',{alt,loading:'lazy',decoding:'async'}),lista=local.fotos.get(f.id);if(typeof lista==='string')el.src=lista;else{const p=lista||api('fotos/'+f.id).then(d=>{local.fotos.set(f.id,d.imagen);return d.imagen;});if(!lista)local.fotos.set(f.id,p);p.then(u=>{el.src=u;}).catch(()=>{local.fotos.delete(f.id);el.alt='No se pudo cargar la foto';});}return el;}
 const nombrePose=k=>POSES.find(p=>p[0]===k)?.[1]||'';
 function fotos(){
  const a=app().fotos||{};if(!a.activo)return pedirPermiso('fotos');
  const porFecha=new Map();for(const f of a.lista)porFecha.set(f.fecha,[...(porFecha.get(f.fecha)||[]),f]);
  const archivo=h('input',{type:'file',accept:'image/*',class:'al-oculto',id:'al-foto-archivo',disabled:local.subiendo,onchange:async e=>{const x=e.target.files[0];if(!x)return;let dice='Foto guardada.';local.subiendo=true;pintar();try{const im=await preparar(x),d=await api('fotos','POST',{fecha:local.fecha||hoy(),pose:local.pose,imagen:im});local.fotos.set(d.foto.id,im);app().fotos.lista=[d.foto,...app().fotos.lista].sort((p,q)=>q.fecha.localeCompare(p.fecha));}catch(err){dice=err instanceof TypeError?'No hay conexión. Intenta de nuevo.':err.message;}local.subiendo=false;pintar();avisar(dice);}});
  return h('section',{class:'al-ctl-parte'},h('div',{class:'al-ctl-cab'},h('h2',{},'Fotos de progreso'),a.lista.length?h('span',{},a.lista.length===1?'1 foto':a.lista.length+' fotos'):null),
   h('p',{class:'al-ctl-texto'},'Usa la misma luz, distancia y ropa para que se puedan comparar. Las ven solo tú y '+pros()+'.'),
   h('div',{class:'al-foto-nueva'},h('div',{class:'al-filtro',role:'group','aria-label':'Posición'},POSES.map(([k,n])=>h('button',{type:'button','aria-pressed':String(local.pose===k),onclick:()=>{local.pose=k;pintar();}},n))),
    h('label',{class:'al-reg-campo'},h('span',{},'Fecha'),h('input',{type:'date',id:'al-foto-fecha',max:hoy(),value:local.fecha||hoy(),onchange:e=>{local.fecha=e.target.value;}})),
    archivo,h('label',{for:'al-foto-archivo',class:'al-boton al-subir'},ico('camera',18),local.subiendo?'Subiendo…':'Agregar foto')),
   [...porFecha].map(([f,l])=>h('div',{class:'al-foto-dia'},h('h3',{},fechaLarga(f)),h('ul',{},l.map(x=>h('li',{},imagen(x,nombrePose(x.pose)+', '+fechaLarga(f)),h('div',{},h('span',{},nombrePose(x.pose)),
     local.borrando===x.id?h('span',{class:'al-foto-confirma'},h('button',{type:'button',onclick:()=>{local.borrando='';pintar();}},'Cancelar'),h('button',{type:'button',class:'es-peligro',onclick:e=>intentar(e.currentTarget,async()=>{await api('fotos/'+x.id,'DELETE');app().fotos.lista=app().fotos.lista.filter(y=>y.id!==x.id);local.fotos.delete(x.id);local.borrando='';pintar();avisar('Foto borrada.');})},'Borrar'))
     :h('button',{type:'button',class:'al-icono','aria-label':'Borrar foto '+nombrePose(x.pose).toLowerCase()+' del '+fechaLarga(f),onclick:()=>{local.borrando=x.id;pintar();}},ico('trash-2',16)))))))),
   retirar('fotos'));
 }

 /* ---------- Ciclo ---------- */
 function ciclo(){
  const a=app().ciclo||{};if(!a.aplica)return null;if(!a.activo)return pedirPermiso('ciclo');
  const r=resumenCiclo(a.periodos,hoy()),campo=(etq,attrs)=>h('label',{class:'al-reg-campo'},h('span',{},etq),h('input',attrs));
  return h('section',{class:'al-ctl-parte'},h('div',{class:'al-ctl-cab'},h('h2',{},'Ciclo menstrual'),r?.promedio?h('span',{},'promedio de '+r.promedio+' días'):null),
   r?h('p',{class:'al-ciclo-dia'},h('strong',{},'Día '+r.dia),h('span',{},'desde el inicio de tu último período, el '+corta(r.ultimo))):h('p',{class:'al-ctl-texto'},'Anota el primer día de tu último período.'),
   r?.ausente?h('p',{class:'al-ctl-texto'},'Han pasado más de 90 días. Si no usas un anticonceptivo que lo explique ni estás embarazada, coméntalo con '+pros()+' o con tu médico.'):null,
   h('form',{class:'al-ciclo-form',onsubmit:e=>{e.preventDefault();const f=e.currentTarget;intentar(e.submitter,async()=>{const d=await api('ciclo','POST',{inicio:f.inicio.value,dias:f.dias.value});app().ciclo.periodos=[d.periodo,...app().ciclo.periodos.filter(p=>p.inicio!==d.periodo.inicio)].sort((p,q)=>q.inicio.localeCompare(p.inicio));pintar();avisar('Período guardado.');});}},campo('Primer día',{type:'date',name:'inicio',id:'al-ciclo-inicio',max:hoy(),value:hoy(),required:true}),campo('Duración en días (opcional)',{type:'number',name:'dias',id:'al-ciclo-dias',min:'1',max:'15',inputmode:'numeric'}),h('button',{type:'submit',class:'al-boton'},'Guardar período')),
   a.periodos.length?h('ul',{class:'al-pesos es-ciclo','aria-label':'Períodos registrados'},a.periodos.slice(0,6).map(p=>h('li',{},h('span',{},fechaLarga(p.inicio)),h('strong',{},p.dias?p.dias+(p.dias===1?' día':' días'):''),h('button',{type:'button',class:'al-icono','aria-label':'Borrar el período del '+fechaLarga(p.inicio),onclick:e=>intentar(e.currentTarget,async()=>{await api('ciclo/'+p.inicio,'DELETE');app().ciclo.periodos=app().ciclo.periodos.filter(x=>x!==p);pintar();avisar('Registro borrado.');})},ico('trash-2',16))))):null,
   retirar('ciclo'));
 }
 function informesYCitas(cita){return [h('section',{class:'al-ctl-parte'},h('h2',{},'Mis citas'),(app().citas||[]).length?h('ul',{class:'al-citas'},app().citas.map(c=>h('li',{},h('div',{},h('strong',{},fechaLarga(c.fecha)+', '+c.hora),h('small',{},c.servicio+(c.modalidad==='online'?' · en línea':c.direccion?' · '+c.direccion:' · presencial'))),h('div',{class:'al-citas-acc'},c.enlace?h('a',{class:'al-boton',href:c.enlace,target:'_blank',rel:'noopener noreferrer'},'Entrar a la videollamada'):null,h('a',{class:'al-boton al-boton-suave',href:c.ver,target:'_blank',rel:'noopener'},'Ver o cancelar'))))):cita&&cita>=hoy()?h('p',{class:'al-ctl-texto'},'Control el '+fechaLarga(cita)+'.'):h('p',{class:'al-ctl-texto'},'No tienes citas agendadas.')),h('section',{class:'al-ctl-parte'},h('h2',{},'Mis informes'),(app().informes||[]).length?h('ul',{class:'al-informes'},app().informes.map(i=>h('li',{},h('button',{type:'button',onclick:e=>intentar(e.currentTarget,async()=>{const b=e.currentTarget||e.target.closest('button');await verInforme(i);if(b)b.disabled=false;})},ico('file-text',20),h('span',{},h('strong',{},i.titulo),h('small',{},fechaLarga(i.fecha))),ico('chevron-right',18))))):h('p',{class:'al-ctl-texto'},'Los informes que te envíe tu profesional quedarán aquí.'))];}
 async function verInforme(i){const d=await api('informes/'+i.id),{verPdf}=await import('./informes-ui.js');verPdf(d.pdf,d.titulo);}

 // Comparación que su profesional decidió mostrarle.
 function comparacion(){
  const c=app().comparacion;if(!c?.filas?.length)return null;
  return h('section',{class:'al-ctl-parte'},h('div',{class:'al-ctl-cab'},h('h2',{},'Tu comparación'),h('span',{},corta(c.desde)+' a '+corta(c.hasta))),
   h('ul',{class:'al-compara'},c.filas.map(f=>{const s=f.signo*f.favor;return h('li',{},h('span',{},f.nombre),h('span',{class:'al-compara-de'},num(f.antes,1)+' → '+num(f.ahora,1)+(f.unidad?' '+f.unidad:'')),h('strong',{class:s>0?'es-favor':s<0?'es-contra':''},f.signo?ico(f.signo>0?'trending-up':'trending-down',16):null,f.signo?num(Math.abs(f.dif),1)+(f.unidad==='%'?' pts':f.unidad?' '+f.unidad:''):'igual'));})));
 }

 /* ---------- Marca del profesional ---------- */
 function marca(raiz){
  const m=app().marca||{},c=ACENTOS.find(a=>a.id===m.color),oscuro=document.documentElement.dataset.theme==='dark';
  for(const [k,v] of [['--al-boton',c?.[oscuro?'oscuro':'claro']],['--al-boton-tinta',oscuro?'#202321':'#f3efe6'],['--al-sello',c?.[oscuro?'oscuro':'claro']]])if(c)raiz.style.setProperty(k,v);else raiz.style.removeProperty(k);
  return m.logo?h('img',{class:'al-logo',src:m.logo,alt:E().datos.entrenadores?.[0]||'Tu profesional'}):null;
 }
 // Lo que el profesional dejó en Configuración: meta de agua, alimentos SOS y preguntas frecuentes.
 function guia(attrs){
  const g=app().guia||{},litros=ml=>num(ml/1000,1)+' litros',lista=l=>h('div',{class:'al-guia'},l.map(x=>h('details',{},h('summary',{},h('span',{},x.titulo),h('span',{class:'al-flecha'},ico('chevron-down'))),h('p',{},x.texto))));
  if(!g.agua&&!g.sos?.length&&!g.preguntas?.length)return null;
  return h('div',{class:'al-guia-grupo al-entra',...attrs},
   g.agua?h('section',{class:'al-nut-bloque'},h('h2',{},'Agua'),h('p',{class:'al-agua'},h('strong',{},litros(g.agua.ml)),' al día',g.agua.mlHora?h('small',{},'Suma '+num(g.agua.mlHora,0)+' ml por cada hora de entrenamiento.'):null)):null,
   g.sos?.length?h('section',{class:'al-nut-bloque'},h('h2',{},'Alimentos SOS'),h('p',{class:'al-nota'},'Para cuando aparece el hambre o un antojo fuera de tus comidas.'),lista(g.sos)):null,
   g.preguntas?.length?h('section',{class:'al-nut-bloque'},h('h2',{},'Preguntas frecuentes'),lista(g.preguntas)):null);
 }
 return {guia,inicio,porcionesDia,miDia,fotos,ciclo,informesYCitas,comparacion,marca};
}
