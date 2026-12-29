// Consultas que venden solo planes en línea: sin agenda. Se oculta del menú y nada vuelve a pedirla.
export const sinAgenda=()=>!!window.ntCuenta?.organizacion?.sinAgenda;
const marcar=()=>{document.documentElement.toggleAttribute('data-sin-agenda',sinAgenda());};
export function aplicarModo(sin){if(window.ntCuenta?.organizacion)window.ntCuenta.organizacion.sinAgenda=sin;marcar();document.dispatchEvent(new CustomEvent('nt-modo-agenda',{detail:sin}));}
// Devuelve el perfil ya actualizado, para no pedirlo dos veces.
export async function cambiarModo(sin){
 let r;try{r=await fetch('/api/directorio/modo',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({sinAgenda:sin})});}catch{throw new Error('No hay conexión. Intenta de nuevo.');}
 const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'No se pudo guardar. Intenta de nuevo.');aplicarModo(sin);return d;
}
marcar();
