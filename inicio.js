// Página de inicio: modo claro/oscuro (con fotos de la app en el mismo modo), sombra de la barra,
// y animaciones suaves al bajar. Quien pidió menos movimiento en su sistema ve todo quieto.
(function(){
 var raiz=document.documentElement,boton=document.querySelector('[data-tema]'),barra=document.querySelector('.barra');
 var quieto=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

 // Cada foto tiene su versión clara (src/srcset) y oscura (data-oscuro/data-oscuro-srcset).
 var fotos=[].slice.call(document.querySelectorAll('img[data-oscuro]'));
 fotos.forEach(function(i){i.dataset.claro=i.getAttribute('src');i.dataset.claroSrcset=i.getAttribute('srcset')||'';});
 function pintarFotos(){var o=raiz.dataset.theme==='dark';fotos.forEach(function(i){
  var src=o?i.dataset.oscuro:i.dataset.claro,set=o?i.dataset.oscuroSrcset:i.dataset.claroSrcset;
  if(i.getAttribute('src')===src)return;i.setAttribute('srcset',set);i.setAttribute('src',src);});}
 pintarFotos();

 function etiqueta(){if(boton)boton.setAttribute('aria-label',raiz.dataset.theme==='dark'?'Cambiar a modo claro':'Cambiar a modo oscuro');}
 etiqueta();
 if(boton)boton.addEventListener('click',function(){
  raiz.classList.add('cambiando-tema');raiz.dataset.theme=raiz.dataset.theme==='dark'?'light':'dark';
  try{localStorage.setItem('nutraining-theme',raiz.dataset.theme);}catch(e){}
  etiqueta();pintarFotos();setTimeout(function(){raiz.classList.remove('cambiando-tema');},450);});

 function sombra(){if(barra)barra.classList.toggle('con-sombra',window.scrollY>8);}
 sombra();window.addEventListener('scroll',sombra,{passive:true});

 if(quieto||!('IntersectionObserver' in window))return;

 // Aparición al bajar: títulos, textos, fotos y tarjetas entran con un leve desplazamiento, en cascada.
 var grupos=['.problema-dentro > *','.pasos-lista > li','.funcion .contenedor > *','.biblioteca .contenedor > *','.pacientes .contenedor > *','.confianza .contenedor > *','.alumnos-dentro > *','.preguntas .contenedor > *','.final .contenedor > *','section > .contenedor > header > *','section h2','.cifras > li'];
 var vistos=[];
 grupos.forEach(function(sel){[].forEach.call(document.querySelectorAll(sel),function(el){
  if(el.closest('.portada-dentro')||vistos.indexOf(el)>=0||vistos.some(function(v){return v.contains(el);}))return;vistos.push(el);});});
 vistos.forEach(function(el){var h=[].filter.call(el.parentNode.children,function(x){return vistos.indexOf(x)>=0;});el.style.setProperty('--retraso',Math.min(h.indexOf(el),5)*80+'ms');el.classList.add('revelar');});
 raiz.classList.add('con-animaciones');
 var ver=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('visto');ver.unobserve(e.target);}});},{rootMargin:'0px 0px -8% 0px',threshold:.08});
 vistos.forEach(function(el){ver.observe(el);});

})();
