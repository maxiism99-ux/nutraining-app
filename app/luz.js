// Luz que sigue al puntero sobre las piezas de vidrio, igual en modo claro y oscuro (la dibujan vidrio.css e inicio.css
// con --lx y --ly). La usan la app y la portada. Solo con mouse o lápiz, y nunca con «reducir movimiento».
(function(){
 var PIEZAS='.nt-inicio-tarjeta,.nt-panel,.ni-tarjeta,.pp,.nt-rapido-recientes,.nt-rapido-proximas,.nt-rapido-todo,.nt-program-card,.nt-exercise-card,.nt-hub-panel,.nt-hub-dato,.patient-database,.plan-metadata,.nt-stat-strip,.patient-stats,.cs-metricas,.gs-panel,.cf-panel,.card,.nt-table-wrap,.nt-personas,.pc-dato,.nt-alumnos-tarjetas,.nt-novedad,.nt-acceso-caja,.nt-elegir,.cs-potencial,.al-hoy-tarjetas,.al-sesion,.al-comida,.al-ctl-hoy,.al-resumen-card,.al-vacio,.al-nut-resumen,.al-ctl-parte,.al-ctl-proximo,.al-ctl-detalle,.cs-panel,.cs-hero-principal,.cs-planes,.cs-tabla-scroll,.al-nut-bloque,.al-chat,.al-feedback,.gs-secciones,.consultation-steps,.source-note,.ag-rejilla,.nt-calendar-scroll,.nt-primeros,.preguntas-lista,.precios-camino,.rec-lista,.cf-nav,.vitrina-pieza,.areas,.pn-plan,.precios-hoja,.pr-tarjeta,.v-luz';
 if(!window.matchMedia||matchMedia('(prefers-reduced-motion: reduce)').matches||!matchMedia('(hover: hover)').matches)return;
 // La luz no salta al puntero: lo sigue con retraso (interpolación por cuadro) y se detiene sola al alcanzarlo.
 var pieza=null,x=0,y=0,lx=0,ly=0,antes=0,pedido=0;
 function cuadro(t){
  pedido=0;if(!pieza)return;var r=pieza.getBoundingClientRect(),dx=x-r.left-lx,dy=y-r.top-ly,k=1-Math.exp(-Math.min(50,t-antes||16)/190);antes=t;
  lx+=dx*k;ly+=dy*k;pieza.style.setProperty('--lx',lx.toFixed(1)+'px');pieza.style.setProperty('--ly',ly.toFixed(1)+'px');
  if(Math.abs(dx)+Math.abs(dy)>.8)pedido=requestAnimationFrame(cuadro);
 }
 document.addEventListener('pointermove',function(e){
  if(e.pointerType==='touch')return;x=e.clientX;y=e.clientY;
  var n=e.target.closest?e.target.closest(PIEZAS):null;
  if(n!==pieza){if(pieza)pieza.classList.remove('con-luz');pieza=n;if(n){var r=n.getBoundingClientRect();lx=x-r.left;ly=y-r.top;n.classList.add('con-luz');}}
  if(pieza&&!pedido){antes=performance.now();pedido=requestAnimationFrame(cuadro);}
 },{passive:true});
 document.documentElement.addEventListener('pointerleave',function(){if(pieza)pieza.classList.remove('con-luz');pieza=null;});
})();
