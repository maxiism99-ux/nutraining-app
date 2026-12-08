// Brand presentation only. Patient data, session state and calculations remain in their own modules.
const labels={workspace:'NUTRAINING / ESPACIO PROFESIONAL',training:'NUTRAINING PROGRAM / ENTRENAMIENTO',nutrition:'NUTRAINING NUTRICIÓN / CONSULTA'};
function syncBrand(){
 const area=document.body.classList.contains('nt-mode')?(document.body.dataset.brandArea||'workspace'):'nutrition';
 if(document.body.dataset.brandArea!==area)document.body.dataset.brandArea=area;
 const label=document.querySelector('.header-note');if(label)label.textContent=labels[area]||labels.workspace;
 const dark=document.documentElement.dataset.theme==='dark';
 document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#202321':'#F3EFE6');
}
new MutationObserver(syncBrand).observe(document.body,{attributes:true,attributeFilter:['data-brand-area','class']});
new MutationObserver(syncBrand).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
syncBrand();
