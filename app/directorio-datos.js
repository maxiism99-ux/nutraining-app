// Directorio de profesionales: profesiones, qué debe acreditar cada una y especialidades. Lo usan la app, la página pública y el servidor.
// exige: 'titulo' (título profesional) o 'formacion' (título o certificado). registro: número en la Superintendencia de Salud.
export const PROFESIONES=[
 {id:'nutricionista',nombre:'Nutricionista',plural:'Nutrición',exige:'titulo',registro:true},
 {id:'educacion-fisica',nombre:'Educación física',plural:'Educación física',exige:'titulo'},
 {id:'kinesiologia',nombre:'Kinesiología',plural:'Kinesiología',exige:'titulo',registro:true},
 {id:'entrenador',nombre:'Entrenamiento',plural:'Entrenamiento',exige:'formacion'}
];
export const profesion=id=>PROFESIONES.find(p=>p.id===id)||null;
export const ESPECIALIDADES=[['fuerza','Fuerza'],['crossfit','CrossFit'],['resistencia','Running y resistencia'],['deportistas','Deportistas'],['perdida-grasa','Pérdida de grasa'],['masa-muscular','Masa muscular'],['habitos','Hábitos'],['recomposicion','Recomposición corporal'],['vegetariana','Alimentación vegetariana'],['clinica','Nutrición clínica'],['adulto-mayor','Personas mayores'],['embarazo','Embarazo y posparto'],['movilidad','Movilidad'],['lesiones','Regreso de una lesión'],['jovenes','Niñez y adolescencia'],['principiantes','Para empezar']];
export const especialidad=id=>ESPECIALIDADES.find(e=>e[0]===id)?.[1]||'';
export const MODALIDADES={presencial:'Presencial',online:'En línea',ambas:'Presencial y en línea'};
export const TIPOS_DOCUMENTO={titulo:'Título profesional',certificado:'Certificado o curso'};
export const insignia=titulo=>titulo?'Título verificado':'Formación verificada';
