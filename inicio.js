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

})();
