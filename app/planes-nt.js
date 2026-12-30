// Los planes de NuTraining: de aquí salen la página de inicio, Configuración y el cobro. Precios en pesos chilenos, con IVA.
export const PRUEBA_DIAS=7;
const MES=24990;
export const PLANES_NT=[
 {id:'mensual',nombre:'Mensual',total:MES,meses:1,cobro:'Se cobra cada mes',cada:'al mes'},
 {id:'trimestral',nombre:'Trimestral',total:60000,meses:3,cobro:'Se cobra cada 3 meses',cada:'cada 3 meses',destacado:'Recomendado',motivo:'Alcanza para evaluar, controlar y ajustar con tus clientes.'},
 {id:'anual',nombre:'Anual',total:216000,meses:12,cobro:'Un pago al año',cada:'al año',extra:'Sesión de bienvenida 1 a 1 por videollamada'}
].map(p=>({...p,porMes:Math.round(p.total/p.meses),ahorro:Math.round((1-p.total/(MES*p.meses))*100),ahorroPesos:MES*p.meses-p.total}));
export const DESTACADO='trimestral';
export const planNT=id=>PLANES_NT.find(p=>p.id===id)||null;
export const pesosNT=n=>'$'+Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g,'.');
// Lo que depende de claves del servidor va en «En camino» y pasa solo a su grupo al cambiarlo a true (docs/activar-servicios.md).
export const ACTIVO={ia:false,google:false,mercadopago:false,recordatorios:false};
// Cada función: [nombre, para qué sirve, qué clave necesita]. De aquí salen la página de precios y la suscripción de la app.
const FUNCIONES=[
 {titulo:'Entrenamiento',linea:'Planificas la semana y ves la carga de cada persona.',icono:'dumbbell',puntos:[
  ['Programas','Crea un programa con su objetivo y asígnalo a una persona.'],
  ['Planificación semanal','Arma las sesiones en vista de semana, lista o mes.'],
  ['1.689 ejercicios en video','Búscalos en español y agrega los tuyos con su enlace.'],
  ['Plantillas','Guarda una sesión o una semana y úsala con otra persona.'],
  ['Marcas y benchmarks','Registra 1RM, tiempos y WODs de CrossFit para compararlos.'],
  ['Carga y bienestar','Compara la carga de la semana con la habitual y cómo se siente.']]},
 {titulo:'Nutrición',linea:'De la evaluación a la pauta, con los cálculos hechos.',icono:'utensils',puntos:[
  ['Anamnesis','Parte con una entrevista lista y suma tus propias preguntas.'],
  ['Evaluación corporal','Pliegues, perímetros y bioimpedancia, con sus cálculos hechos.'],
  ['Gasto por tipo de día','Estima cuánto gasta según las sesiones que planificaste.'],
  ['Recordatorio de 24 horas','Anota lo que comió y mira cuánto aporta por porciones.'],
  ['Prescripción','Define calorías y gramos por kilo para cada tipo de día.'],
  ['Pauta por porciones','Una pauta distinta para metcon, fuerza, descanso o doble sesión.'],
  ['Equivalencias','Cada alimento con su porción, sus nutrientes y para qué sirve.'],
  ['Suplementos y recetario','Indica dosis y horarios, y adjunta recetas en porciones.'],
  ['Energía disponible','Te avisa cuando come poco para lo que entrena.'],
  ['Propuesta de pauta con IA','Un borrador de porciones y menú para que lo revises.','ia'],
  ['Lectura de bioimpedancia con IA','Lee la foto o el PDF del informe y completa los valores.','ia']]},
 {titulo:'App de tus clientes',linea:'Ven qué entrenar y qué comer hoy, y te escriben ahí mismo.',icono:'smartphone',puntos:[
  ['Su día','La sesión, la pauta y la próxima cita en una pantalla.'],
  ['Sesiones con video','Ven series, carga y descanso, y anotan cómo les fue.'],
  ['Registro de porciones','Marcan lo que comen y ven cuánto les queda.'],
  ['Progreso','Peso, medidas y días seguidos con registros.'],
  ['Mensajes contigo','Te escriben ahí mismo, también sobre una sesión puntual.'],
  ['Sin costo para ellos','Entran desde el celular, sin instalar ni pagar nada.']]},
 {titulo:'Consulta y cobros',linea:'Quién viene hoy, quién reservó y quién te debe.',icono:'calendar-days',puntos:[
  ['Agenda','Citas, bloqueos y horario de atención en un calendario.'],
  ['Página de reserva','Tus clientes eligen servicio y hora desde tu enlace.'],
  ['Planes y cobros','Anota qué plan tiene cada persona, qué pagó y qué debe.'],
  ['Ingresos por mes','Mira lo cobrado, lo pendiente y lo que viene.'],
  ['Tu inicio','Las citas de hoy, las pautas por vencer y quién no ha vuelto.'],
  ['Recordatorio de citas','Un correo a tu cliente 24 horas antes.','recordatorios'],
  ['Cobro con Mercado Pago','Tus clientes pagan al reservar, directo a tu cuenta.','mercadopago'],
  ['Google Calendar','Tus citas copiadas y tus horas ocupadas respetadas.','google']]},
 {titulo:'Informes y marca',linea:'6 informes en PDF con tu logo, tu color y tu firma.',icono:'file-text',puntos:[
  ['6 informes en PDF','Evaluación, informe clínico, comparación, pauta, exámenes y entrenamiento.'],
  ['Envío por correo','Mándalos desde la ficha. También quedan en la app del cliente.'],
  ['Tu logo, color y firma','En los informes y en la app que ven tus clientes.'],
  ['Excel y respaldo','Exporta la pauta y descarga todos tus datos cuando quieras.']]},
 {titulo:'Directorio de profesionales',linea:'Tu perfil, a la vista de quien busca con quién atenderse.',icono:'badge-check',puntos:[
  ['Perfil público','Tus servicios y precios, a la vista de quien busca con quién atenderse.'],
  ['Formación acreditada','Revisamos tu título o certificado y tu perfil lleva la insignia.'],
  ['Reseñas verificadas','Solo opina quien tuvo una cita contigo.']]},
 {titulo:'Soporte',linea:'Nos escribes desde la app o por WhatsApp.',icono:'life-buoy',puntos:[
  ['Mensajes con NuTraining','Nos escribes desde la app y te respondemos ahí.'],
  ['WhatsApp','Si te acomoda más, nos escribes por ahí.'],
  ['Guías cortas','Cada parte de la app explicada en pocos pasos.']]}
];
const listo=p=>!p[2]||ACTIVO[p[2]],punto=([nombre,texto])=>({nombre,texto});
export const INCLUYE=FUNCIONES.map(g=>({...g,puntos:g.puntos.filter(listo).map(punto)}));
export const EN_CAMINO=FUNCIONES.flatMap(g=>g.puntos.filter(p=>!listo(p)).map(punto));
