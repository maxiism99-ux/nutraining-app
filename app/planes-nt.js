// Los planes de NuTraining: de aquí salen la página de inicio, Configuración y el cobro. Precios en pesos chilenos, con IVA.
export const PRUEBA_DIAS=14;
const MES=27990;
export const PLANES_NT=[
 {id:'mensual',nombre:'Mensual',total:MES,meses:1,cobro:'Se cobra cada mes',cada:'al mes'},
 {id:'trimestral',nombre:'Trimestral',total:74990,meses:3,cobro:'Se cobra cada 3 meses',cada:'cada 3 meses',destacado:'Recomendado'},
 {id:'anual',nombre:'Anual',total:249990,meses:12,cobro:'Un pago al año',cada:'al año',extra:'Sesión de bienvenida 1 a 1 por videollamada'}
].map(p=>({...p,porMes:Math.round(p.total/p.meses),ahorro:Math.round((1-p.total/(MES*p.meses))*100),ahorroPesos:MES*p.meses-p.total}));
export const planNT=id=>PLANES_NT.find(p=>p.id===id)||null;
export const pesosNT=n=>'$'+Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g,'.');
// Lo que depende de claves del servidor se anuncia recién cuando funciona: cambia a true al activarlas (docs/activar-servicios.md).
export const ACTIVO={ia:false,google:false,mercadopago:false};
export const INCLUYE=[
 {titulo:'Entrenamiento',icono:'dumbbell',puntos:['Semana y calendario por alumno','1.689 ejercicios en video','Marcas y benchmarks de CrossFit','Carga, bienestar y energía disponible']},
 {titulo:'Nutrición',icono:'utensils',puntos:['Antropometría y bioimpedancia','Pauta por porciones, según el tipo de día','Lo que aporta cada alimento y para qué sirve','Anamnesis con tus preguntas',{si:'ia',texto:'Propuesta de pauta y lectura de bioimpedancia con IA, hasta 40 usos de cada una al mes'}]},
 {titulo:'App de tus alumnos',icono:'smartphone',puntos:['Su semana, su pauta y sus videos','Registro de porciones, peso y sensaciones','Mensajes contigo','Informes y citas en un solo lugar']},
 {titulo:'Consulta y cobros',icono:'calendar-days',puntos:['Agenda y página de reserva','Planes, cobros y vencimientos','Reseñas verificadas','Perfil público, cuando acreditas tu formación',{si:'mercadopago',texto:'Cobro en línea con tu Mercado Pago'},{si:'google',texto:'Sincronización con Google Calendar'}]},
 {titulo:'Tu marca',icono:'palette',puntos:['Logo y color en la app de tus alumnos','Informes y pautas en PDF','Exportación a Excel','Respaldo completo de tus datos']}
].map(g=>({...g,puntos:g.puntos.filter(p=>typeof p==='string'||ACTIVO[p.si]).map(p=>p.texto||p)}));
