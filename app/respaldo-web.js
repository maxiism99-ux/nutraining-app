// Arma y recupera el respaldo en el navegador. Los PDF y documentos van de a uno, así una consulta grande no agota el servidor.
const pedir=async(ruta,opciones,falla)=>{const r=await fetch(ruta,opciones);let d={};try{d=await r.json();}catch{}if(!r.ok&&r.status!==404)throw new Error(d.error||falla);return r.ok?d:null;};
const enviar=(ruta,cuerpo,falla)=>pedir(ruta,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(cuerpo)},falla);
async function deACuatro(lista,hacer){let i=0;await Promise.all(Array.from({length:4},async()=>{while(i<lista.length)await hacer(lista[i++]);}));}

export async function crearRespaldo(progreso=()=>{}){
 const falla='No se pudo crear el respaldo.',data=await pedir('/api/desktop/backup',{},falla);if(!data)throw new Error(falla);
 const lista=data.web?.archivos||[];let n=0;
 await deACuatro(lista,async a=>{const d=await pedir(`/api/desktop/backup/archivo/${a.tabla}/${a.id}`,{},falla);if(d)a.contenido=d.contenido;progreso(++n,lista.length);});
 if(data.web)data.web.archivos=lista.filter(a=>a.contenido); // lo que se borró mientras se armaba no va
 return data;
}
// Si se corta a mitad de los archivos, importar el mismo respaldo otra vez completa los que faltan.
export async function importarRespaldo(data,progreso=()=>{}){
 const falla='No se pudo importar.',archivos=Array.isArray(data?.web?.archivos)?data.web.archivos:[],base=data?.web?{...data,web:{...data.web,archivos:[]}}:data;
 const r=await enviar('/api/desktop/import',base,falla);if(!r)throw new Error(falla);
 let n=0,omitidos=0;await deACuatro(archivos,async({contenido,...a})=>{const d=await enviar('/api/desktop/import/archivo',{hash:r.hash,archivo:{...a,[a.tabla==='report_files'?'pdf':'data']:contenido}},falla);if(!d?.guardado)omitidos++;progreso(++n,archivos.length);});
 return {...r,archivos:archivos.length-omitidos,omitidos};
}
