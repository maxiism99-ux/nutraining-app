import {icon} from './icons.js';
const key='nutraining-theme',lightSheet=document.getElementById('nt-light-theme');
const button=document.createElement('button');button.type='button';button.className='nt-theme-switch';button.id='nt-theme-switch';document.body.append(button);
function apply(theme,remember=false){
 const dark=theme==='dark';document.documentElement.dataset.theme=dark?'dark':'light';if(lightSheet)lightSheet.media=dark?'not all':'all';
 button.setAttribute('aria-pressed',String(dark));button.setAttribute('aria-label',dark?'Activar modo claro':'Activar modo oscuro');button.title=dark?'Cambiar a modo claro':'Cambiar a modo oscuro';
 button.innerHTML=`${icon(dark?'sun':'moon',{size:16})}<span>${dark?'Modo claro':'Modo oscuro'}</span>`;
 document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#0D1420':'#F3EFE6');
 if(remember)try{localStorage.setItem(key,dark?'dark':'light');}catch{}
}
button.addEventListener('click',()=>apply(document.documentElement.dataset.theme==='dark'?'light':'dark',true));
window.addEventListener('storage',e=>{if(e.key===key)apply(e.newValue==='dark'?'dark':'light');});
apply(document.documentElement.dataset.theme||'light');
