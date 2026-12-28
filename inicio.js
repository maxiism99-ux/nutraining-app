// Página de inicio: modo claro/oscuro (con fotos de la app en el mismo modo), sombra de la barra,
// y el borde de la barra al bajar.
(function(){
 var raiz=document.documentElement,boton=document.querySelector('[data-tema]'),barra=document.querySelector('.barra');
 var quieto=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

 // Cada foto tiene su versión clara (src/srcset) y oscura (data-oscuro/data-oscuro-srcset).
 var fotos=[].slice.call(document.querySelectorAll('img[data-oscuro]'));
 fotos.forEach(function(i){i.dataset.claro=i.getAttribute('src');i.dataset.claroSrcset=i.getAttribute('srcset')||'';});
 var fuentes=[].slice.call(document.querySelectorAll('source[data-oscuro-srcset]'));
 fuentes.forEach(function(f){f.dataset.claroSrcset=f.getAttribute('srcset');});
 function pintarFotos(){var o=raiz.dataset.theme==='dark';fuentes.forEach(function(f){f.setAttribute('srcset',o?f.dataset.oscuroSrcset:f.dataset.claroSrcset);});fotos.forEach(function(i){
  var src=o?i.dataset.oscuro:i.dataset.claro,set=o?i.dataset.oscuroSrcset:i.dataset.claroSrcset;
  if(i.getAttribute('src')===src)return;if(set)i.setAttribute('srcset',set);else i.removeAttribute('srcset');i.setAttribute('src',src);});}
 pintarFotos();

 function etiqueta(){if(boton)boton.setAttribute('aria-label',raiz.dataset.theme==='dark'?'Cambiar a modo claro':'Cambiar a modo oscuro');}
 etiqueta();
 if(boton)boton.addEventListener('click',function(){
  raiz.classList.add('cambiando-tema');raiz.dataset.theme=raiz.dataset.theme==='dark'?'light':'dark';
  try{localStorage.setItem('nutraining-theme',raiz.dataset.theme);}catch(e){}
  etiqueta();pintarFotos();setTimeout(function(){raiz.classList.remove('cambiando-tema');},450);});

 function sombra(){if(barra)barra.classList.toggle('con-sombra',window.scrollY>8);}
 sombra();window.addEventListener('scroll',sombra,{passive:true});

 // Movimiento: entradas al aparecer y órbitas que solo giran en pantalla.
 [].forEach.call(document.querySelectorAll('.antes tbody tr,.recibe>div'),function(e){e.style.setProperty('--i',[].indexOf.call(e.parentNode.children,e));});
 var puedeVer='IntersectionObserver' in window;
 if(!quieto&&puedeVer){
  raiz.classList.add('mov');
  var vistos=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;e.target.classList.add('visto');vistos.unobserve(e.target);});},{rootMargin:'0px 0px -12% 0px',threshold:.15});
  [].forEach.call(document.querySelectorAll('.antes,.funciona,.telefono-zona,.recibe,.final'),function(el){vistos.observe(el);});
 }
 function enPantalla(el,fn){if(!puedeVer){fn(true);return;}new IntersectionObserver(function(es){fn(es[0].isIntersecting);},{threshold:.25}).observe(el);}
 [].forEach.call(document.querySelectorAll('.orbitas'),function(el){enPantalla(el,function(v){el.classList.toggle('corriendo',v);});});

 // Soy profesional / Soy alumno: cambia el mensaje y los accesos de la portada.
 var soy=[].slice.call(document.querySelectorAll('[data-soy]'));
 function elegirSoy(q){soy.forEach(function(b){var si=b.dataset.soy===q;b.classList.toggle('activo',si);b.setAttribute('aria-pressed',si);});[].forEach.call(document.querySelectorAll('[data-para]'),function(d){d.hidden=d.dataset.para!==q;});}
 soy.forEach(function(b){b.addEventListener('click',function(){elegirSoy(b.dataset.soy);});});
 if(location.hash==='#alumno')elegirSoy('alumno');

 // Cómo funciona: elegir recorrido (pauta o entrenamiento).
 var ops=[].slice.call(document.querySelectorAll('.funciona .selector-op'));
 ops.forEach(function(b){b.addEventListener('click',function(){
  ops.forEach(function(o){var si=o===b;o.classList.toggle('activo',si);o.setAttribute('aria-pressed',si);});
  [].forEach.call(document.querySelectorAll('.recorrido'),function(r){var si=r.dataset.recorrido===b.dataset.ver;r.hidden=!si;r.classList.toggle('activo',si);if(si&&r.reiniciar)r.reiniciar();});
 });});

 // Cada recorrido avanza solo mientras se ve (la barra del paso marca el tiempo); se detiene al pasar el mouse o con el foco.
 [].forEach.call(document.querySelectorAll('.recorrido'),function(r){
  var pasos=[].slice.call(r.querySelectorAll('.paso')),escenas=[].slice.call(r.querySelectorAll('.escena')),actual=0;
  function ir(n){actual=(n+escenas.length)%escenas.length;
   pasos.forEach(function(p,i){var si=i===actual;p.classList.toggle('activo',si);p.setAttribute('aria-selected',si);});
   escenas.forEach(function(e,i){e.classList.toggle('activa',i===actual);e.setAttribute('aria-hidden',i!==actual);});}
  pasos.forEach(function(p,i){p.addEventListener('click',function(){ir(i);r.classList.add('elegido');});
   p.querySelector('.paso-barra').addEventListener('animationend',function(){if(p.classList.contains('activo')&&!r.classList.contains('elegido'))ir(actual+1);});});
  r.addEventListener('pointerenter',function(){r.classList.add('pausa');});r.addEventListener('pointerleave',function(){r.classList.remove('pausa');});
  r.addEventListener('focusin',function(){r.classList.add('pausa');});r.addEventListener('focusout',function(){r.classList.remove('pausa');});
  r.reiniciar=function(){r.classList.remove('elegido');ir(0);};
  ir(0);
  if(!quieto)enPantalla(r,function(v){r.classList.toggle('corriendo',v&&!r.hidden);});
 });

 // Teléfono del paciente: sus pantallas pasan solas cada 3,5 s mientras se ve; los puntos permiten elegir.
 var tel=document.querySelector('.telefono-vivo');
 if(tel){
  var pant=[].slice.call(tel.querySelectorAll('.tel-pantalla')),puntos=[].slice.call(document.querySelectorAll('.tel-punto')),t=0,reloj=null,visible=false,quietoTel=false;
  function verTel(n){t=(n+pant.length)%pant.length;pant.forEach(function(p,i){p.classList.toggle('activa',i===t);p.classList.toggle('siguiente',i===(t+1)%pant.length);});
   puntos.forEach(function(d,i){d.classList.toggle('activo',i===t);d.setAttribute('aria-current',i===t?'true':'false');});}
  function andar(){clearInterval(reloj);if(!quieto&&visible&&!quietoTel)reloj=setInterval(function(){verTel(t+1);},3500);}
  puntos.forEach(function(d,i){d.addEventListener('click',function(){verTel(i);quietoTel=true;andar();});});
  tel.addEventListener('pointerenter',function(){quietoTel=true;andar();});tel.addEventListener('pointerleave',function(){quietoTel=false;andar();});
  verTel(0);enPantalla(tel,function(v){visible=v;andar();});
 }
})();