// Entrada de cada pantalla: al cambiar de sección, lo que queda a la vista sube en cascada una sola vez.
// No se repite cuando la pantalla se vuelve a pintar por escribir, filtrar o recibir datos.
const quieta=matchMedia('(prefers-reduced-motion: reduce)');
const PIEZAS='.nt-heading,.nt-page-heading,.nt-hub-cab,.nt-inicio-saludo,.nt-stat-strip,.patient-stats,.nt-hub-dato,.nt-hub-herramientas,.nt-inicio-tarjeta,.nt-panel,.nt-hub-panel,.cf-panel,.nt-program-card,.nt-exercise-card,.nt-day,.nt-rapido,.card,.pc-dato,.nt-persona,.nt-table tbody tr,#patients-table tbody tr,.ag-rejilla,.ag-cita,.nt-fila,.eq-tarjeta,.gs-panel,.gs-lista>li,.nt-chat-persona,.al-sesion,.al-hoy-tarjeta,.al-comida,.al-resumen-card,.al-ctl-hoy,.al-chat';
const DISPARA='.office-rail nav button,[role=tab],.al-pestana,.nt-segment button,.consultation-steps button,#nt-alumnos-abrir,[data-gs-ir]';
let vigia=null,fin=0;
function animar(raiz){
 const altos=innerHeight,elegidos=[];
 for(const el of raiz.querySelectorAll(PIEZAS)){if(elegidos.length>=26)break;const r=el.getBoundingClientRect();if(!r.width||r.bottom<0||r.top>altos||elegidos.some(x=>x!==el&&x.contains(el)&&!x.matches('.nt-panel,.card,.gs-panel')))continue;elegidos.push(el);}
 elegidos.forEach((el,i)=>el.animate([{opacity:.35,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:620,delay:Math.min(i*14,160),easing:'cubic-bezier(.25,.6,.3,1)',fill:'backwards'}));
 return elegidos.length;
}
export function entrar(){
 if(quieta.matches)return;const raiz=document.querySelector('#nt-alumno:not([hidden])')||document.querySelector('main');if(!raiz)return;
 vigia?.disconnect();clearTimeout(fin);
 // Se espera a que la sección pinte su contenido (puede venir del servidor) y se anima antes de mostrarlo.
 vigia=new MutationObserver(()=>{if(raiz.querySelector('.gs-esqueleto'))return;if(animar(raiz)>1){vigia.disconnect();clearTimeout(fin);}});
 vigia.observe(raiz,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','class']});fin=setTimeout(()=>vigia.disconnect(),1600);
}
document.addEventListener('click',e=>{const b=e.target.closest?.(DISPARA);if(b&&b.getAttribute('aria-selected')!=='true'&&!b.classList.contains('active'))entrar();},true);
