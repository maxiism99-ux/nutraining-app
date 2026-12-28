// Anamnesis configurable: bloques y preguntas propias del profesional, y las respuestas de cada paciente.
// «campo» une una pregunta con la encuesta de la evaluación (de ahí leen los informes y la propuesta de pauta).
export const TIPOS=[['texto','Texto'],['sino','Sí o no'],['opcion','Elegir una opción'],['numero','Número'],['fecha','Fecha']];
export const CAMPOS={reason:'Motivo de consulta y objetivo',allergies:'Alergias e intolerancias',health:'Antecedentes, medicamentos y suplementos',preferences:'Preferencias y alimentos que evita'};
const p=(id,texto,tipo='texto',mas={})=>({id,texto,tipo,...mas});
export const ANAMNESIS_BASE={bloques:[
 {id:'personales',titulo:'Datos personales',preguntas:[p('nacimiento','Fecha de nacimiento','fecha'),p('telefono','Teléfono'),p('ocupacion','Ocupación y horario'),p('emergencia','Contacto de emergencia')]},
 {id:'objetivo',titulo:'Objetivo',preguntas:[p('objetivo','Objetivo principal','opcion',{opciones:['Rendir mejor','Bajar grasa','Ganar masa muscular','Mejorar hábitos','Preparar una competencia','Manejar una condición de salud']}),p('motivo','Motivo de consulta','texto',{campo:'reason'})]},
 {id:'clinica',titulo:'Historia clínica',preguntas:[p('enfermedades','Enfermedades diagnosticadas','texto',{campo:'health'}),p('cirugias','Cirugías u hospitalizaciones','texto',{campo:'health'}),p('lesiones','Lesiones actuales o pasadas'),p('digestivo','¿Tiene molestias digestivas frecuentes?','sino'),p('alergias','Alergias e intolerancias','texto',{campo:'allergies'})]},
 {id:'preferencias',titulo:'Preferencias',preguntas:[p('prefiere','Alimentos y preparaciones que prefiere','texto',{campo:'preferences'}),p('evita','Alimentos que no consume','texto',{campo:'preferences'}),p('patron','Forma de alimentación','opcion',{opciones:['Omnívora','Vegetariana','Vegana','Sin gluten','Otra']})]},
 {id:'medicamentos',titulo:'Medicamentos y suplementos',preguntas:[p('medicamentos','Medicamentos, dosis y horario','texto',{campo:'health'}),p('suplementos','Suplementos, marca y dosis','texto',{campo:'health'})]},
 {id:'sueno',titulo:'Sueño y descanso',preguntas:[p('horas','Horas de sueño por noche','numero',{unidad:'h'}),p('calidad','Calidad del sueño','opcion',{opciones:['Buena','Regular','Mala']}),p('turnos','¿Trabaja en turnos de noche?','sino')]},
 {id:'ciclo',titulo:'Ciclo menstrual',mujer:true,permiso:true,preguntas:[p('anticonceptivo','Anticonceptivo','opcion',{opciones:['Ninguno','Hormonal','DIU de cobre','Otro']}),p('ultima','Última menstruación','fecha'),p('duracion','Duración del ciclo','numero',{unidad:'días'})]},
 {id:'antecedentes',titulo:'Antecedentes familiares',preguntas:[p('familia','Enfermedades en la familia (diabetes, presión alta, tiroides u otras)')]},
]};
const ID=/^[a-z0-9-]{1,40}$/,obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v),txt=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=n?v.trim():null;
export const validaFecha=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;
// Devuelve la configuración limpia o lanza un error con el motivo.
export function validarAnamnesis(raw){
 const mal=t=>{throw new Error(t);};if(!obj(raw)||!Array.isArray(raw.bloques)||!raw.bloques.length||raw.bloques.length>20)mal('La anamnesis lleva entre 1 y 20 bloques.');
 const vb=new Set(),vp=new Set(),nuevo=(vistos,id)=>{if(!ID.test(id||'')||vistos.has(id))mal('Hay un bloque o pregunta repetido. Recarga la página.');vistos.add(id);return id;};
 return {bloques:raw.bloques.map(b=>{
  if(!obj(b)||!Array.isArray(b.preguntas)||b.preguntas.length>30)mal('Cada bloque lleva hasta 30 preguntas.');
  return {id:nuevo(vb,b.id),titulo:txt(b.titulo,80)||mal('Cada bloque necesita un título de hasta 80 caracteres.'),...(b.mujer===true?{mujer:true}:{}),...(b.permiso===true?{permiso:true}:{}),preguntas:b.preguntas.map(q=>{
   if(!obj(q)||!TIPOS.some(t=>t[0]===q.tipo))mal('Elige el tipo de cada pregunta.');const r={id:nuevo(vp,q.id),texto:txt(q.texto,160)||mal('Escribe todas las preguntas (hasta 160 caracteres).'),tipo:q.tipo};
   if(q.tipo==='opcion'){const o=[...new Set((Array.isArray(q.opciones)?q.opciones:[]).map(x=>txt(x,80)).filter(Boolean))];if(o.length<2||o.length>20)mal(`«${r.texto}» necesita entre 2 y 20 opciones.`);r.opciones=o;}
   if(q.tipo==='numero'&&txt(q.unidad,20))r.unidad=q.unidad.trim();if(q.tipo==='texto'&&CAMPOS[q.campo])r.campo=q.campo;return r;})};})};
}
export const anamnesisBase=()=>validarAnamnesis(ANAMNESIS_BASE);
const valor=(q,v)=>{if(v===''||v===null||v===undefined)return '';switch(q.tipo){case 'texto':return typeof v==='string'&&v.length<=2000?v:null;case 'sino':return v==='si'||v==='no'?v:null;case 'opcion':return typeof v==='string'&&v.length<=80?v:null;case 'numero':{const n=Number(v);return Number.isFinite(n)&&Math.abs(n)<=1e6?n:null;}case 'fecha':return validaFecha(v)?v:null;}return null;};
// Respuestas limpias. Lo que ya no se pregunta se conserva; lo sensible exige permiso y se borra al retirarlo.
export function validarRespuestas(conf,raw,permisos,antes={},ahora=''){
 if(!obj(raw)||!obj(permisos))throw new Error('Revisa las respuestas.');const r={...antes},p={};
 for(const b of conf.bloques){const da=!b.permiso||permisos[b.id];if(b.permiso&&da)p[b.id]=validaFecha(permisos[b.id])?permisos[b.id]:ahora;
  for(const q of b.preguntas){if(!da){delete r[q.id];continue;}if(!(q.id in raw))continue;const v=valor(q,raw[q.id]);if(v===null)throw new Error(`Revisa la respuesta de «${q.texto}».`);if(v==='')delete r[q.id];else r[q.id]=v;}}
 return {respuestas:r,permisos:p};
}
// Texto para cada campo de la encuesta. Si varias preguntas van al mismo campo, cada una lleva su nombre.
export function haciaEncuesta(conf,respuestas){
 const r={};for(const q of conf.bloques.flatMap(b=>b.preguntas).filter(q=>q.campo)){(r[q.campo]||=[]).push([q.texto,String(respuestas[q.id]||'').trim()]);}
 return Object.fromEntries(Object.entries(r).map(([k,l])=>[k,l.length===1?l[0][1]:l.filter(x=>x[1]).map(([t,v])=>`${t}: ${v}`).join('\n')]).map(([k,v])=>[k,v.slice(0,2000)]));
}
export const respondidas=(conf,respuestas,sexo)=>{const l=conf.bloques.filter(b=>!b.mujer||sexo==='female').flatMap(b=>b.preguntas);return {hechas:l.filter(q=>respuestas[q.id]!==undefined&&respuestas[q.id]!=='').length,total:l.length};};
