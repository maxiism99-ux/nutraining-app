// Entrada de cada pantalla: al cambiar de sección, lo que queda a la vista sube en cascada una sola vez.
// No se repite cuando la pantalla se vuelve a pintar por escribir, filtrar o recibir datos.
const quieta=matchMedia('(prefers-reduced-motion: reduce)');
const PIEZAS='.nt-heading,.nt-page-heading,.nt-hub-cab,.nt-inicio-saludo,.nt-stat-strip,.patient-stats,.nt-hub-dato,.nt-hub-herramientas,.nt-inicio-tarjeta,.nt-panel,.nt-hub-panel,.cf-panel,.nt-program-card,.nt-exercise-card,.nt-day,.nt-rapido,.card,.pc-dato,.nt-persona,.nt-table tbody tr,#patients-table tbody tr,.ag-rejilla,.ag-cita,.nt-fila,.eq-tarjeta,.gs-panel,.gs-lista>li,.nt-chat-persona,.al-sesion,.al-hoy-tarjeta,.al-comida,.al-resumen-card,.al-ctl-hoy,.al-chat,.al-nut-resumen,.al-ctl-parte,.al-ctl-proximo,.al-ctl-detalle,.cs-panel,.cs-hero-principal,.cs-planes,.cs-tabla-scroll,.al-nut-bloque,.al-burbuja,.al-vacio,.cs-metricas,.plan-metadata,.consultation-steps,.source-note,.patient-database,.nt-lista-cab,.nt-rapido-app,.ni-tarjeta,.pp,.nt-rapido-recientes,.nt-rapido-proximas,.nt-rapido-todo,.nt-novedad,.gs-secciones,.nt-codigo,.nt-calendar-scroll,.cf-nav>div';
const DISPARA='.office-rail nav button,[role=tab],.al-pestana,.nt-segment button,.consultation-steps button,#nt-alumnos-abrir,[data-gs-ir]';
const GRANDES='.nt-inicio-tarjeta,.nt-panel,.nt-hub-panel,.nt-hub-dato,.cf-panel,.gs-panel,.card,.nt-program-card,.nt-exercise-card,.al-comida,.al-resumen-card,.al-ctl-hoy,.al-nut-bloque,.nt-persona,.nt-fila',SUBE=[{opacity:0,transform:'translateY(18px) scale(.985)'},{opacity:1,transform:'none'}];
let vigia=null,fin=0,abajo=null;
function animar(raiz){
 const altos=innerHeight,elegidos=[];
 for(const el of raiz.querySelectorAll(PIEZAS)){if(elegidos.length>=26)break;const r=el.getBoundingClientRect();if(!r.width||r.bottom<0||r.top>altos||elegidos.some(x=>x!==el&&x.contains(el)&&!x.matches('.nt-panel,.card,.gs-panel')))continue;elegidos.push(el);}
 elegidos.forEach((el,i)=>el.animate(SUBE,{duration:680,delay:Math.min(i*24,280),easing:'cubic-bezier(.22,.7,.2,1)',fill:'backwards'}));
 // Un reflejo cruza una vez las primeras piezas de vidrio, y lo que está más abajo entra cuando aparece.
 elegidos.slice(0,6).forEach((el,i)=>el.animate([{'--barrido':'0%'},{'--barrido':'100%'}],{duration:1500,delay:240+i*70,easing:'cubic-bezier(.4,0,.2,1)'}));
 abajo?.disconnect();abajo=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){abajo.unobserve(e.target);e.target.animate(SUBE,{duration:560,easing:'cubic-bezier(.22,.7,.2,1)'});}});
 let n=0;for(const el of raiz.querySelectorAll(GRANDES)){if(n>=40)break;if(el.getBoundingClientRect().top>altos){abajo.observe(el);n++;}}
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
