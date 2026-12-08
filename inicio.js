// Página de inicio: botón de modo claro/oscuro y sombra de la barra al bajar.
(function(){
 var raiz=document.documentElement,boton=document.querySelector('[data-tema]'),barra=document.querySelector('.barra');
 function etiqueta(){if(boton)boton.setAttribute('aria-label',raiz.dataset.theme==='dark'?'Cambiar a modo claro':'Cambiar a modo oscuro');}
 etiqueta();
 if(boton)boton.addEventListener('click',function(){raiz.dataset.theme=raiz.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('nutraining-theme',raiz.dataset.theme);}catch(e){}etiqueta();});
 function sombra(){if(barra)barra.classList.toggle('con-sombra',window.scrollY>8);}
 sombra();window.addEventListener('scroll',sombra,{passive:true});
})();
