// Métricas deportivas: gasto por tipo de día, carga de entrenamiento, energía disponible, hidratación y marcas.
// Todo es cálculo puro y orientativo; las pantallas dejan editar cada valor y muestran su fuente.
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9:]+/g,' ').trim();
const finito=v=>v!==''&&v!==null&&v!==undefined&&Number.isFinite(Number(v));
const r1=v=>Math.round(v*10)/10;
const sumar=xs=>xs.reduce((a,b)=>a+b,0);
const mediaDe=xs=>xs.length?sumar(xs)/xs.length:0;
const masDias=(fecha,n)=>{const d=new Date(fecha+'T12:00:00');d.setDate(d.getDate()+n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
const lunesDe=fecha=>masDias(fecha,-(new Date(fecha+'T12:00:00').getDay()+6)%7);
export const diasSemana=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];

// ---------- Fuentes que cita la interfaz ----------
export const fuentes={
 compendio:{texto:'2024 Adult Compendium of Physical Activities. El Compendio no tiene una entrada de CrossFit: se usa la actividad más parecida.',url:'https://pacompendium.com/'},
 rios:{texto:'Rios y colaboradores (2024), Sensors 24(2):513. En 14 atletas entrenados, «Isabel» duró 117 s y costó 245 kJ contando la recuperación: cerca de 30 kcal por minuto.',url:'https://doi.org/10.3390/s24020513'},
 rpe:{texto:'Factor propio de NuTraining, no publicado. Ajusta el MET según el esfuerzo percibido y se puede editar.',url:''},
 foster:{texto:'Carga de sesión de Foster (2001): esfuerzo percibido de 1 a 10 multiplicado por los minutos.',url:'https://pubmed.ncbi.nlm.nih.gov/11708692/'},
 aguda:{texto:'Carga de los últimos 7 días dividida por el promedio semanal de los últimos 28. Es una señal para conversar, no predice lesiones.',url:''},
 acsm:{texto:'Posición conjunta de la Academia de Nutrición y Dietética, Dietistas de Canadá y ACSM (2016) sobre nutrición y rendimiento.',url:'https://pubmed.ncbi.nlm.nih.gov/26920240/'},
 reds:{texto:'Energía disponible: ingesta menos gasto del ejercicio, por kilo de masa libre de grasa. Los cortes de 30 y 45 kcal/kg son orientativos y no diagnostican REDs (COI, 2023).',url:'https://bjsm.bmj.com/content/57/17/1073'},
 sudor:{texto:'Cambio de peso durante la sesión, más lo que se bebió y menos la orina, dividido por las horas (ACSM, 2007).',url:'https://pubmed.ncbi.nlm.nih.gov/17277604/'},
 crossfit:{texto:'Martinho y colaboradores (2025), revisión de nutrición en CrossFit: el consumo de carbohidratos fue menor al recomendado para deportistas, las dietas altas en carbohidratos favorecieron el rendimiento y la evidencia sobre dieta cetogénica es limitada.',url:'https://doi.org/10.1080/15502783.2025.2509674'},
 bienestar:{texto:'Cuestionario breve de cinco preguntas, basado en Hooper y Mackinnon (1995) y McLean y colaboradores (2010).',url:''},
};

// ---------- Gasto de la sesión ----------
// MET y código verificados en pacompendium.com (diciembre de 2026).
export const dominios=[
 {id:'fuerza',nombre:'Fuerza',met:5,codigo:'02052',equivalente:'Sentadillas y peso muerto'},
 {id:'halterofilia',nombre:'Halterofilia',met:6,codigo:'02050',equivalente:'Levantamiento de pesas vigoroso'},
 {id:'gimnasticos',nombre:'Gimnásticos y técnica',met:3.8,codigo:'02022',equivalente:'Calisténicos, esfuerzo moderado'},
 {id:'metcon-corto',nombre:'Metcon corto (menos de 10 min)',corto:'Metcon corto',met:11,codigo:'02214',equivalente:'Intervalos de alta intensidad con burpees',tipico:8},
 {id:'metcon-medio',nombre:'Metcon medio (10 a 20 min)',corto:'Metcon medio',met:11,codigo:'02214',equivalente:'Intervalos de alta intensidad con burpees',tipico:15},
 {id:'metcon-largo',nombre:'Metcon largo o Hero (más de 20 min)',corto:'Metcon largo',met:7.5,codigo:'02040',equivalente:'Circuito vigoroso con kettlebells',tipico:30},
 {id:'monoestructural',nombre:'Monoestructural',met:7.3,codigo:'02070',equivalente:'Remo en ergómetro vigoroso'},
 {id:'movilidad',nombre:'Movilidad',met:2.3,codigo:'02101',equivalente:'Elongación suave'},
];
export const idsDominio=dominios.map(d=>d.id);
export const dominio=id=>dominios.find(d=>d.id===id)||dominios[0];
export const nombreDominio=id=>{const d=dominio(id);return d.corto||d.nombre;};
const esMetcon=id=>String(id).startsWith('metcon');
const modalidades=[
 [/\b(double unders?|dobles? de cuerda|saltos? de cuerda|rope skipping|jump rope|single unders?)\b/,11,'02068','Saltar la cuerda'],
 [/\b(bike|bicicleta|bici|assault|echo)\b/,7,'01014','Bicicleta, general'],
 [/\b(ski|skierg)\b/,6.8,'02080','Máquina de esquí'],
 [/\b(run|running|correr|carrera|trote|trotar)\b/,7.5,'12020','Trote, ritmo propio'],
 [/\b(natacion|nadar|swim)\b/,5.8,'18240','Nado crol, suave'],
 [/\b(remo ergometro|rower|rowing|remoergometro|remo)\b/,7.3,'02070','Remo en ergómetro vigoroso'],
];
const reHalt=/\b(snatch|clean|jerk|arranque|cargada|envion|halterofilia)\b/;
const reGim=/\b(muscle ups?|handstand|hspu|toes to bar|t2b|kipping|butterfly|pistols?|rope climb|pino|parada de manos|gimnastic\w*|gymnastic\w*|tecnica|anillas|ring dips?|l sit|pull ups?|dominadas?)\b/;
const reMov=/\b(movilidad|mobility|elongacion|estiramientos?|stretching|recuperacion|yoga)\b/;
const reFue=/\b(squats?|sentadillas?|deadlift|peso muerto|press|bench|banca|row con barra|hip thrust|estocadas?|lunges?|zancadas?|fuerza|strength|curl)\b/;
const textoBloque=b=>norm([b.title,b.body,b.interval,b.work,b.reps,...(b.mentions||[]).map(m=>m.name)].filter(Boolean).join(' '));

// Minutos escritos en el bloque: «AMRAP 12», «EMOM 10 min», «time cap 15», «5 rondas de 3 min».
export function minutosBloque(b){
 if(finito(b.minutes)&&Number(b.minutes)>0)return Number(b.minutes);
 const t=textoBloque(b);let m;
 if(m=t.match(/(\d{1,2}) (?:rondas|rounds|rds|series|x) (?:de |of )?(\d{1,2}) ?(?:min|minutos|minutes)\b/))return Math.min(120,+m[1]*+m[2]);
 if(m=t.match(/(?:amrap|emom|e2mom|time cap|cap|tope|limite)(?: de| en| x)? ?(\d{1,3})\b(?! ?(?:rep|kg|lb|cal|m\b))/))return Math.min(120,+m[1]);
 if(m=t.match(/(\d{1,3}) ?(?:min|minutos|minutes) (?:amrap|emom|time cap|cap)/))return Math.min(120,+m[1]);
 if(['AMRAP','EMOM','For time','Intervalos'].includes(b.format)&&(m=t.match(/\b(\d{1,3}) ?(?:min|minutos|minutes)\b/)))return Math.min(120,+m[1]);
 return 0;
}
const metconPor=min=>min<10?'metcon-corto':min<=20?'metcon-medio':'metcon-largo';
// Dominio de un bloque según lo que está escrito. '' = no alcanza para decidir.
export function dominioBloque(b){
 if(idsDominio.includes(b.domain))return b.domain;
 const t=textoBloque(b),min=minutosBloque(b);
 const acond=['AMRAP','EMOM','For time','Intervalos'].includes(b.format)||/\b(amrap|for time|por tiempo|emom|metcon|wod|tabata)\b/.test(t)||b.kind==='circuit'&&b.phase==='Acondicionamiento'||b.phase==='Acondicionamiento'&&min>0;
 if(acond){
  if(/\b(hero|murph)\b/.test(t))return 'metcon-largo';
  const mono=modalidades.some(([re])=>re.test(t)),otro=reHalt.test(t)||reGim.test(t)||reFue.test(t)||/\b(burpees?|wall balls?|thrusters?|box jumps?|kettlebell|swings?|push ups?|sit ups?|flexiones|air squats?)\b/.test(t);
  if(mono&&!otro)return 'monoestructural';
  return min?metconPor(min):'metcon-medio';
 }
 if(/^Calentamiento|^Vuelta/.test(b.phase||''))return 'movilidad';
 if(reHalt.test(t))return 'halterofilia';
 if(reGim.test(t))return 'gimnasticos';
 if(reFue.test(t))return 'fuerza';
 if(modalidades.some(([re])=>re.test(t)))return 'monoestructural';
 if(reMov.test(t))return 'movilidad';
 return b.kind==='exercise'?'fuerza':'';
}
function metDe(id,textos){
 if(id==='monoestructural')for(const [re,met,codigo,equivalente] of modalidades)if(re.test(textos))return {met,codigo,equivalente};
 const d=dominio(id);return {met:d.met,codigo:d.codigo,equivalente:d.equivalente};
}
// Reparte los minutos de la sesión: cada metcon con su tiempo y el resto con el trabajo que predomina.
export function partesSesion(s){
 const total=Math.max(0,Number(s.duration)||0),blocks=s.blocks||[],texto=norm([s.title,s.type,s.goal].join(' '))+' '+blocks.map(textoBloque).join(' ');
 const manual=idsDominio.includes(s.domain)?s.domain:'',partes=[];let queda=total;
 const agregar=(id,min,t)=>{const m=Math.min(queda,Math.round(min));if(m<=0)return;queda-=m;partes.push({dominio:id,minutos:m,...metDe(id,t)});};
 if(manual&&!esMetcon(manual)){agregar(manual,total,texto);return partes;}
 for(const b of blocks){
  const id=dominioBloque(b),min=minutosBloque(b),marcado=finito(b.minutes)&&Number(b.minutes)>0;
  if(!id)continue;
  if(esMetcon(id)){if(!manual)agregar(id,min||dominio(id).tipico,textoBloque(b));}
  else if(marcado||id==='monoestructural'&&min)agregar(id,min,textoBloque(b));
 }
 if(manual){const escrito=sumar(blocks.filter(b=>esMetcon(dominioBloque(b))).map(minutosBloque));agregar(manual,escrito||dominio(manual).tipico,texto);}
 if(queda>0){
  const votos={};for(const b of blocks){const id=dominioBloque(b);if(!id||esMetcon(id)||id==='movilidad'||finito(b.minutes)&&Number(b.minutes)>0||id==='monoestructural'&&minutosBloque(b))continue;votos[id]=(votos[id]||0)+1;}
  const porTipo={Fuerza:'fuerza',Habilidad:'gimnasticos',Recuperación:'movilidad'}[s.type];
  const elegido=Object.entries(votos).sort((a,b)=>b[1]-a[1])[0]?.[0]||porTipo||(partes.length?'gimnasticos':'fuerza');
  agregar(elegido,queda,texto);
 }
 return partes;
}
// Dominio que resume la sesión: manda el que eligió el profesional; si no, el metcon o el trabajo con más minutos.
export function dominioSesion(s){
 if(idsDominio.includes(s.domain))return s.domain;
 const p=partesSesion(s),metcon=p.filter(x=>esMetcon(x.dominio)).sort((a,b)=>b.minutos-a.minutos)[0];
 return (metcon||p.slice().sort((a,b)=>b.minutos-a.minutos)[0])?.dominio||'fuerza';
}
export const factoresRpe=[.7,.75,.8,.85,.9,.95,1,1.1,1.15,1.2]; // RPE 1 a 10
export function factorRpe(rpe,factores=factoresRpe){if(!finito(rpe)||Number(rpe)<1)return 1;const v=Number(factores[Math.min(10,Math.round(Number(rpe)))-1]);return Number.isFinite(v)&&v>0?v:1;}
/* Gasto de una sesión. `total` es MET × kg × horas. `neto` descuenta 1 MET, porque el reposo de esos minutos
   ya está en el gasto base del día: es lo que se suma al día y lo que usa la energía disponible.
   Las kcal del reloj del cliente mandan; las corregidas por el profesional, aún más. */
export function gastoSesion(s,peso,{rpe='',minutos='',reloj='',corregido='',factores}={}){
 const kg=Number(peso)||0,partes=partesSesion(s),plan=sumar(partes.map(p=>p.minutos)),reales=finito(minutos)&&Number(minutos)>0?Number(minutos):plan,escala=plan?reales/plan:0,f=factorRpe(rpe,factores);
 const detalle=partes.map(p=>({...p,minutos:r1(p.minutos*escala),kcal:p.met*f*kg*p.minutos*escala/60}));
 const reposo=kg*reales/60;let total=sumar(detalle.map(p=>p.kcal)),origen='met';
 if(finito(corregido)&&Number(corregido)>=0&&corregido!==''){total=Number(corregido);origen='profesional';}
 else if(finito(reloj)&&Number(reloj)>0){total=Number(reloj);origen='reloj';}
 return {total:Math.round(total),neto:Math.max(0,Math.round(total-reposo)),minutos:reales,partes:detalle,factor:f,origen,dominio:dominioSesion(s)};
}

// ---------- Gasto por día (Fase 5) ----------
export const formulas=[
 {id:'mifflin',nombre:'Mifflin-St Jeor',nota:'Peso, estatura, edad y sexo. La más usada en adultos.'},
 {id:'harris',nombre:'Harris-Benedict (revisada 1984)',nota:'Peso, estatura, edad y sexo.'},
 {id:'cunningham',nombre:'Cunningham (1980)',nota:'Usa la masa libre de grasa. Pensada para deportistas.'},
 {id:'katch',nombre:'Katch-McArdle',nota:'Usa la masa libre de grasa.'},
 {id:'fao',nombre:'FAO/OMS/UNU (2001)',nota:'Peso, edad y sexo.'},
];
export const pesosCalculo=[['actual','Peso actual'],['ideal','Peso ideal (IMC 22,5)'],['ajustado','Peso ajustado']];
// Peso ajustado: ideal + 25 % de la diferencia; es el habitual cuando hay exceso de peso.
export function pesoCalculo(tipo,peso,talla){const kg=Number(peso)||0,ideal=22.5*(Number(talla)/100)**2;if(tipo==='ideal')return r1(ideal);if(tipo==='ajustado')return r1(kg>ideal?ideal+.25*(kg-ideal):kg);return kg;}
export function tmb(formula,{peso,talla,edad,sexo,mlg}){
 const h=sexo==='male',e=Number(edad),w=Number(peso),t=Number(talla),m=Number(mlg);
 if(formula==='harris')return h?88.362+13.397*w+4.799*t-5.677*e:447.593+9.247*w+3.098*t-4.33*e;
 if(formula==='cunningham')return m>0?500+22*m:null;
 if(formula==='katch')return m>0?370+21.6*m:null;
 if(formula==='fao')return h?(e<18?17.686*w+658.2:e<30?15.057*w+692.2:e<60?11.472*w+873.1:11.711*w+587.7):(e<18?13.384*w+692.6:e<30?14.818*w+486.6:e<60?8.126*w+845.6:9.082*w+658.5);
 return 10*w+6.25*t-5*e+(h?5:-161);
}
// [código, nombre, MET]. Valores leídos del Compendio 2024.
export const actividades=[
 ['17152','Caminar lento (3 a 4 km/h)',2.8],['17190','Caminar a paso normal (4,5 a 5,5 km/h)',3.8],['17200','Caminar rápido (5,6 a 6,3 km/h)',4.8],['17080','Trekking o cerro',6],
 ['12020','Trotar a ritmo propio',7.5],['12050','Correr a 10 km/h',9.3],['12070','Correr a 11 km/h',11],['12090','Correr a 13 km/h',12],
 ['01011','Bicicleta al trabajo o estudio',6.8],['01010','Bicicleta, paseo suave',4],['01030','Bicicleta a 20 km/h',8],['01220','Bicicleta estática, 90 a 100 W',6],['01236','Bicicleta estática, 200 a 229 W',10.8],
 ['02070','Remo en ergómetro, vigoroso',7.3],['02073','Remo en ergómetro, 150 a 199 W',11],['02074','Remo en ergómetro, 200 W o más',14],['02068','Saltar la cuerda',11],
 ['02054','Pesas, varias series de 8 a 15',3.5],['02052','Sentadillas y peso muerto',5],['02050','Pesas, vigoroso',6],['02022','Calisténicos, moderado',3.8],['02020','Calisténicos, vigoroso',7.5],['02040','Circuito vigoroso',7.5],['02214','Intervalos de alta intensidad (HIIT)',11],
 ['02110','Hacer clases de ejercicio',6.8],['15140','Entrenar a un equipo',4],['11580','Trabajo de escritorio',1.5],['11610','Trabajo de pie, liviano',3.3],['11615','Trabajo de pie, moviendo cargas',4.5],['11477','Trabajo físico pesado',6.5],
 ['05030','Aseo de la casa',3.3],['05186','Cuidado de niños',3.5],['08245','Jardinería',3.8],
 ['15610','Fútbol recreativo',7],['15605','Fútbol competitivo',9.5],['15055','Básquetbol',7.5],['15675','Tenis',6.8],['18240','Nadar crol, suave',5.8],['18230','Nadar crol, rápido',9.8],
 ['03042','Baile de salón',6],['02175','Yoga',2.3],['02105','Pilates',2.8],
].map(([codigo,nombre,met])=>({codigo,nombre,met}));
export const actividad=codigo=>actividades.find(a=>a.codigo===codigo);
// Lo que una actividad agrega sobre la base del día (descuenta el reposo, que ya está contado).
export const gastoActividad=(a,peso)=>Math.max(0,(Number(a.met)-1)*Number(peso)*Number(a.min)/60);

// Tipos de día deportivos y rangos de carbohidratos por kilo (editables).
export const tiposDia=[
 {id:'descanso',nombre:'Descanso',color:'#7d8276',cho:[3,5],nota:'Actividad ligera o sin entrenamiento'},
 {id:'fuerza',nombre:'Técnico o fuerza',color:'#41657b',cho:[4,6],nota:'Entre los rangos ligero y moderado'},
 {id:'metcon',nombre:'Metcon',color:'#a0673c',cho:[5,7],nota:'Cerca de 1 hora diaria a intensidad moderada o alta'},
 {id:'doble',nombre:'Doble sesión o competencia',color:'#7a3f52',cho:[6,10],nota:'De 1 a 3 horas diarias a intensidad moderada o alta'},
];
export const tipoDia=id=>tiposDia.find(t=>t.id===id)||tiposDia[0];
export const coloresDia=['#7d8276','#41657b','#a0673c','#7a3f52','#56604b','#5b5a86'];
export function clasificarDia(sesiones,ejercicioKcalKg=0){
 const activas=sesiones.filter(s=>dominioSesion(s)!=='movilidad');
 if(activas.length>1||/\b(competencia|competicion|torneo|open wod)\b/.test(norm(sesiones.map(s=>s.title).join(' '))))return 'doble';
 if(activas.length)return ['fuerza','halterofilia','gimnasticos'].includes(dominioSesion(activas[0]))?'fuerza':'metcon';
 // Sin sesión publicada, una actividad equivalente a una hora de circuito cuenta como día de metcon.
 return ejercicioKcalKg>=6?'metcon':ejercicioKcalKg>=3?'fuerza':'descanso';
}
export const energiaVacia=()=>({activo:false,formula:'mifflin',peso:'actual',factor:1.2,semana:'',dias:diasSemana.map(()=>({tipo:'',actividades:[]})),sesiones:{},tipos:{},rpe:[...factoresRpe]});
const fallo=()=>{throw new Error('Revisa el gasto por día. Hay un valor fuera de rango.');};
// Valida lo que guarda el plan. Sin datos (planes anteriores) devuelve la configuración vacía.
export function validarEnergia(raw){
 const base=energiaVacia();if(raw===undefined||raw===null)return base;
 if(typeof raw!=='object'||Array.isArray(raw))fallo();
 const n=(v,min,max)=>{if(v===''||v===null||typeof v==='boolean'||!Number.isFinite(Number(v))||Number(v)<min||Number(v)>max)fallo();return Number(v);};
 const txt=(v,max)=>{if(typeof v!=='string'||v.length>max)fallo();return v;},hora=v=>{if(v&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(v))fallo();return v||'';};
 const e={activo:raw.activo===true,formula:raw.formula??'mifflin',peso:raw.peso??'actual',factor:n(raw.factor??1.2,1,2),semana:raw.semana||'',sesiones:{},tipos:{}};
 if(!formulas.some(f=>f.id===e.formula)||!pesosCalculo.some(([k])=>k===e.peso)||e.semana&&!/^\d{4}-\d{2}-\d{2}$/.test(e.semana))fallo();
 const dias=raw.dias??base.dias;if(!Array.isArray(dias)||dias.length!==7)fallo();
 e.dias=dias.map(d=>{if(!d||!Array.isArray(d.actividades)||d.actividades.length>12||d.tipo&&!tiposDia.some(t=>t.id===d.tipo))fallo();return {tipo:d.tipo||'',actividades:d.actividades.map(a=>({codigo:txt(a.codigo||'',10),nombre:txt(a.nombre,80),met:n(a.met,1,25),min:n(a.min,1,1440),hora:hora(a.hora)}))};});
 const ses=Object.entries(raw.sesiones||{});if(ses.length>300)fallo();
 for(const [id,v] of ses){if(!/^[a-zA-Z0-9-]{1,100}$/.test(id)||!v)fallo();e.sesiones[id]={omitir:v.omitir===true,kcal:v.kcal===''||v.kcal==null?'':n(v.kcal,0,5000)};}
 for(const t of tiposDia){const v=raw.tipos?.[t.id];if(!v)continue;const cho=v.cho?[n(v.cho[0],0,15),n(v.cho[1],0,15)]:null;if(cho&&cho[0]>cho[1]||v.color&&!coloresDia.includes(v.color))fallo();e.tipos[t.id]={nombre:txt(v.nombre||'',40),color:v.color||'',...(cho?{cho}:{})};}
 const rpe=raw.rpe??factoresRpe;if(!Array.isArray(rpe)||rpe.length!==10)fallo();e.rpe=rpe.map(v=>n(v,.3,3));
 return e;
}
export const estiloTipo=(e,id)=>{const t=tipoDia(id),v=e?.tipos?.[id]||{};return {...t,nombre:v.nombre||t.nombre,color:v.color||t.color,cho:v.cho||t.cho};};
/* Semana de gasto. persona: {peso, talla, edad, sexo, mlg}. sesiones: las publicadas o completadas del alumno.
   reportes: lo que anotó el cliente, por id de sesión ({rpe, minutos, reloj}). */
export function semanaGasto(energia,persona,sesiones=[],reportes={},hoy=''){
 const e=energia,kg=pesoCalculo(e.peso,persona.peso,persona.talla),basal=tmb(e.formula,{...persona,peso:kg});
 if(!Number.isFinite(basal)||basal<=0)return {error:['cunningham','katch'].includes(e.formula)?'Esta fórmula necesita la masa libre de grasa. Completa una evaluación corporal o elige otra.':'Completa peso, estatura y edad para calcular el gasto.',dias:[]};
 const visibles=sesiones.filter(s=>['published','completed'].includes(s.status)),semanas=[...new Set(visibles.map(s=>lunesDe(s.date)))].sort();
 const actual=hoy?lunesDe(hoy):'',semana=e.semana||(semanas.includes(actual)?actual:semanas.filter(x=>x<actual).at(-1)||semanas[0]||actual);
 const base=basal*e.factor,dias=diasSemana.map((nombre,i)=>{
  const fecha=semana?masDias(semana,i):'',suyas=visibles.filter(s=>s.date===fecha).sort((a,b)=>String(a.time||'99').localeCompare(String(b.time||'99')));
  const entreno=suyas.map(s=>{const aj=e.sesiones[s.id]||{},r=reportes[s.id]||{};return {id:s.id,titulo:s.title,hora:s.time||'',omitida:!!aj.omitir,ajustada:aj.kcal!==''&&aj.kcal!==undefined,...gastoSesion(s,persona.peso,{...r,corregido:aj.kcal??'',factores:e.rpe})};});
  const extra=e.dias[i].actividades.map(a=>({...a,kcal:Math.round(gastoActividad(a,persona.peso))}));
  const ejercicio=sumar(entreno.filter(x=>!x.omitida).map(x=>x.neto)),otras=sumar(extra.map(x=>x.kcal)),activas=suyas.filter(s=>!e.sesiones[s.id]?.omitir);
  const auto=clasificarDia(activas,(ejercicio+otras)/(Number(persona.peso)||1)),tipo=e.dias[i].tipo||auto;
  return {i,nombre,fecha,base:Math.round(base),sesiones:entreno,actividades:extra,ejercicio,otras,total:Math.round(base+ejercicio+otras),tipo,automatico:!e.dias[i].tipo};
 });
 const tipos=tiposDia.map(t=>({...estiloTipo(e,t.id),dias:dias.filter(d=>d.tipo===t.id)})).filter(t=>t.dias.length).map(t=>({...t,promedio:Math.round(mediaDe(t.dias.map(d=>d.total)))}));
 return {semana,peso:kg,basal,base,dias,tipos,promedio:Math.round(mediaDe(dias.map(d=>d.total))),ejercicio:Math.round(mediaDe(dias.map(d=>d.ejercicio)))};
}
export const semanaConSesiones=(sesiones,fecha)=>sesiones.some(s=>['published','completed'].includes(s.status)&&lunesDe(s.date)===lunesDe(fecha));

// ---------- Carbohidratos, proteína y horarios (CF3 y CF4) ----------
export const rangoGramos=(rango,peso)=>rango.map(v=>Math.round(v*Number(peso)));
export const proteinaDia=peso=>({total:rangoGramos([1.6,2.2],peso),toma:rangoGramos([.3,.4],peso)});
const aMin=h=>{const [a,b]=h.split(':').map(Number);return a*60+b;},aHora=m=>{const x=((Math.round(m)%1440)+1440)%1440;return String(Math.floor(x/60)).padStart(2,'0')+':'+String(x%60).padStart(2,'0');};
export function horariosSesion(sesiones,peso){
 const con=sesiones.filter(s=>/^\d{2}:\d{2}$/.test(s.hora||s.time||'')).map(s=>({hora:s.hora||s.time,ini:aMin(s.hora||s.time),fin:aMin(s.hora||s.time)+(Number(s.minutos??s.duration)||60),titulo:s.titulo||s.title})).sort((a,b)=>a.ini-b.ini);
 return con.map((s,i)=>{
  const sig=con[i+1],horas=sig?(sig.ini-s.fin)/60:null,temprano=s.ini<8*60;
  const previa=temprano?{desde:aHora(s.ini-60),hasta:aHora(s.ini-30),gramos:[Math.round(.5*peso),Math.round(peso)],nota:'Entrena temprano: algo liviano y fácil de digerir, y más carbohidratos en la cena anterior.'}:{desde:aHora(s.ini-180),hasta:aHora(s.ini-60),gramos:rangoGramos([1,3],peso),nota:'A menos tiempo de la sesión, menos cantidad y menos grasa y fibra.'};
  return {titulo:s.titulo,hora:s.hora,fin:aHora(s.fin),previa,despues:{proteina:Math.round(.3*peso),cho:horas!==null&&horas<8?rangoGramos([1,1.2],peso):null,horas:horas===null?null:r1(horas)}};
 });
}
// Competencia con varios eventos: qué comer en cada espera.
export function pautaCompetencia(eventos,peso){
 const evs=eventos.filter(e=>/^\d{2}:\d{2}$/.test(e.hora||'')).map(e=>({...e,ini:aMin(e.hora),fin:aMin(e.hora)+(Number(e.minutos)||15)})).sort((a,b)=>a.ini-b.ini);if(!evs.length)return [];
 const filas=[{hora:aHora(evs[0].ini-180),texto:`Desayuno conocido con ${rangoGramos([1,3],peso).join(' a ')} g de carbohidratos.`}];
 evs.forEach((e,i)=>{filas.push({hora:e.hora,evento:true,texto:e.nombre||`Evento ${i+1}`});const sig=evs[i+1];
  if(!sig){filas.push({hora:aHora(e.fin+30),texto:`Al terminar: ${Math.round(.3*peso)} g de proteína y ${rangoGramos([1,1.2],peso).join(' a ')} g de carbohidratos.`});return;}
  const h=Math.max(0,(sig.ini-e.fin)/60),g=[Math.round(30*h),Math.round(60*h)];
  filas.push({hora:aHora(e.fin+10),texto:h<.5?'Agua a sorbos y, si lo tolera, un poco de bebida deportiva.':`${g[0]} a ${g[1]} g de carbohidratos hasta el próximo evento (30 a 60 g por hora), con líquido y sodio.${h>=2?' Alcanza para una comida liviana, baja en grasa y fibra.':''}`});});
 return filas;
}

// ---------- Energía disponible (CF5) ----------
export function energiaDisponible(ingesta,ejercicio,mlg){
 if(!(Number(ingesta)>0)||!(Number(mlg)>0)||!finito(ejercicio))return null;
 const valor=(Number(ingesta)-Number(ejercicio))/Number(mlg);
 return {valor:r1(valor),nivel:valor<30?'baja':valor<45?'intermedia':'adecuada',texto:valor<30?'Baja: revisa el riesgo de REDs':valor<45?'Intermedia':'Adecuada'};
}

// ---------- Carga de entrenamiento (CF2) ----------
export const cargaSesion=(rpe,minutos)=>finito(rpe)&&finito(minutos)&&Number(rpe)>0&&Number(minutos)>0?Math.round(Number(rpe)*Number(minutos)):null;
/* registros: [{fecha, rpe, minutos}]. La relación aguda:crónica necesita 28 días desde el primer registro:
   antes de eso el promedio crónico sale artificialmente bajo y daría falsos avisos. */
export function cargaSemanal(registros,hoy,semanas=8){
 const porDia={};for(const r of registros){const c=cargaSesion(r.rpe,r.minutos);if(c!==null)porDia[r.fecha]=(porDia[r.fecha]||0)+c;}
 const rango=(fin,n)=>Array.from({length:n},(_,i)=>porDia[masDias(fin,-i)]||0),lunes=lunesDe(hoy);
 const lista=Array.from({length:semanas},(_,i)=>{const inicio=masDias(lunes,-7*(semanas-1-i)),dias=Array.from({length:7},(_,d)=>porDia[masDias(inicio,d)]||0);return {inicio,dias,carga:sumar(dias),enCurso:inicio===lunes,...variacion(dias)};});
 const primero=Object.keys(porDia).sort()[0],historia=primero?Math.round((new Date(hoy+'T12:00:00')-new Date(primero+'T12:00:00'))/864e5)+1:0;
 const aguda=sumar(rango(hoy,7)),cronica=sumar(rango(hoy,28))/4,relacion=historia>=28&&cronica>0?Math.round(aguda/cronica*100)/100:null;
 return {semanas:lista,aguda,cronica:Math.round(cronica),relacion,historia,...variacion(rango(hoy,7)),nivel:relacion===null?'sin-datos':relacion>1.5?'alta':relacion>1.3?'atencion':relacion<.8?'baja':'adecuada'};
}
function variacion(dias){const m=mediaDe(dias),de=Math.sqrt(mediaDe(dias.map(v=>(v-m)**2)));if(!m||!de)return {monotonia:null,tension:null};const mono=m/de;return {monotonia:Math.round(mono*100)/100,tension:Math.round(sumar(dias)*mono)};}
export const nivelesCarga={'sin-datos':'Faltan datos: se necesitan 28 días de registros',baja:'Carga menor a la habitual',adecuada:'Dentro del rango habitual',atencion:'Subió más de lo habitual',alta:'Subió mucho respecto de lo habitual'};

// ---------- Hidratación (CF6) ----------
export function hidratacion({antes,despues,liquido=0,orina=0,minutos}){
 if(!(Number(antes)>0)||!(Number(despues)>0)||!(Number(minutos)>0))return null;
 const cambio=Number(antes)-Number(despues),sudor=cambio+(Number(liquido)||0)/1000-(Number(orina)||0)/1000;
 return {tasa:Math.round(Math.max(0,sudor)/(Number(minutos)/60)*100)/100,perdidaPct:r1(cambio/Number(antes)*100),aviso:cambio/Number(antes)>.02,reponer:cambio>0?[Math.round(cambio*1250/50)*50,Math.round(cambio*1500/50)*50]:null};
}

// ---------- Marcas y benchmarks (CF7) ----------
export const levantamientos=[['back-squat','Back squat'],['front-squat','Front squat'],['overhead-squat','Overhead squat'],['deadlift','Deadlift'],['clean','Clean'],['clean-jerk','Clean & jerk'],['snatch','Snatch'],['press','Strict press'],['push-press','Push press'],['bench','Bench press']].map(([id,nombre])=>({id,nombre,tipo:'carga'}));
export const benchmarks=[['fran','Fran','tiempo'],['grace','Grace','tiempo'],['isabel','Isabel','tiempo'],['helen','Helen','tiempo'],['murph','Murph','tiempo'],['cindy','Cindy','rondas']].map(([id,nombre,tipo])=>({id,nombre,tipo}));
export const tiposMarca=['carga','tiempo','rondas'];
export const nombreMarca=m=>[...levantamientos,...benchmarks].find(x=>x.id===m.prueba)?.nombre||m.nombre||m.prueba;
export const textoMarca=m=>{const v=Number(m.valor);if(m.tipo==='carga')return v.toLocaleString('es-CL',{maximumFractionDigits:1})+' kg';if(m.tipo==='tiempo')return Math.floor(v/60)+':'+String(Math.round(v%60)).padStart(2,'0');return v.toLocaleString('es-CL',{maximumFractionDigits:2})+' rondas';};
export function segundos(texto){const m=String(texto).trim().match(/^(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d)$/);return m?(+(m[1]||0))*3600+(+m[2])*60+(+m[3]):null;}
// En tiempo mejora quien baja; en carga y rondas, quien sube.
export const mejorMarca=(tipo,lista)=>lista.length?lista.reduce((a,b)=>(tipo==='tiempo'?b.valor<a.valor:b.valor>a.valor)?b:a):null;
export function fuerzaRelativa(kg,peso,musculo){return {peso:Number(peso)>0?Math.round(kg/peso*100)/100:null,musculo:Number(musculo)>0?Math.round(kg/musculo*100)/100:null};}

// ---------- Bienestar diario (CF8) ----------
// Escala de 1 a 5 donde 5 siempre es lo mejor, así el promedio se lee en un solo sentido.
export const preguntasBienestar=[['sueno','Sueño','Muy malo','Muy bueno'],['dolor','Dolor muscular','Mucho dolor','Sin dolor'],['energia','Energía','Agotado','Con mucha energía'],['estres','Estrés','Muy estresado','Muy tranquilo'],['animo','Ánimo','Muy bajo','Muy bueno']];
export const promedioBienestar=b=>r1(mediaDe(preguntasBienestar.map(([k])=>Number(b[k]))));
// Aviso cuando el promedio cae dos días seguidos y queda bajo 3,5. Exige tres registros en días consecutivos.
export function tendenciaBienestar(registros,hoy){
 const orden=[...registros].sort((a,b)=>a.fecha.localeCompare(b.fecha)).map(b=>({fecha:b.fecha,valor:promedioBienestar(b)})),u=orden.slice(-3);
 const seguidos=u.length===3&&masDias(u[0].fecha,1)===u[1].fecha&&masDias(u[1].fecha,1)===u[2].fecha&&u[2].fecha>=masDias(hoy,-2);
 const semana=orden.filter(x=>x.fecha>masDias(hoy,-7)&&x.fecha<=hoy);
 return {serie:orden,semana:semana.length?r1(mediaDe(semana.map(x=>x.valor))):null,cae:seguidos&&u[1].valor<u[0].valor&&u[2].valor<u[1].valor&&u[2].valor<3.5};
}

// ---------- Suplementos con nivel de evidencia (CF9) ----------
export const suplementos=[
 {id:'creatina',nombre:'Creatina monohidrato',dosis:'3 a 5 g al día',evidencia:'fuerte',nota:'Se toma todos los días, a cualquier hora.'},
 {id:'cafeina',nombre:'Cafeína',dosis:'3 a 6 mg/kg, 60 min antes',porKilo:[3,6],evidencia:'moderada',nota:'La revisión de 2025 en CrossFit encontró un efecto favorable. Revisa el sueño, la tolerancia y otras fuentes de cafeína.'},
 {id:'bicarbonato',nombre:'Bicarbonato de sodio',dosis:'0,2 a 0,3 g/kg, 60 a 180 min antes',evidencia:'mixta',nota:'Resultados inconsistentes y molestias digestivas frecuentes. Probar antes en entrenamiento.'},
];
export const evidencias={fuerte:'Evidencia fuerte',moderada:'Evidencia moderada',mixta:'Evidencia inconsistente',baja:'Poca evidencia'};
