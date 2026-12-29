// Luz que sigue al puntero sobre las piezas de vidrio, igual en modo claro y oscuro (la dibujan vidrio.css e inicio.css
// con --lx y --ly). La usan la app y la portada. Solo con mouse o lápiz, y nunca con «reducir movimiento».
(function(){
 var PIEZAS='.nt-inicio-tarjeta,.nt-panel,.ni-tarjeta,.pp,.nt-rapido-recientes,.nt-rapido-proximas,.nt-rapido-todo,.nt-program-card,.nt-exercise-card,.nt-hub-panel,.nt-hub-dato,.patient-database,.plan-metadata,.nt-stat-strip,.patient-stats,.cs-metricas,.ad-panel,.cf-panel,.card,.nt-table-wrap,.nt-personas,.pc-dato,.nt-alumnos-tarjetas,.nt-novedad,.nt-acceso-caja,.nt-elegir,.al-hoy-tarjetas,.al-sesion,.al-comida,.al-ctl-hoy,.al-resumen-card,.al-vacio,.vitrina-pieza,.precios-hoja,.pr-tarjeta,.v-luz';
 if(!window.matchMedia||matchMedia('(prefers-reduced-motion: reduce)').matches||!matchMedia('(hover: hover)').matches)return;
 var pieza=null,x=0,y=0,pedido=0;
 function pintar(){pedido=0;if(!pieza)return;var r=pieza.getBoundingClientRect();pieza.style.setProperty('--lx',Math.round(x-r.left)+'px');pieza.style.setProperty('--ly',Math.round(y-r.top)+'px');}
 document.addEventListener('pointermove',function(e){
  if(e.pointerType==='touch')return;x=e.clientX;y=e.clientY;
  var n=e.target.closest?e.target.closest(PIEZAS):null;
  if(n!==pieza){if(pieza)pieza.classList.remove('con-luz');pieza=n;if(n)n.classList.add('con-luz');}
  if(pieza&&!pedido)pedido=requestAnimationFrame(pintar);
 },{passive:true});
 document.documentElement.addEventListener('pointerleave',function(){if(pieza)pieza.classList.remove('con-luz');pieza=null;});
})();
