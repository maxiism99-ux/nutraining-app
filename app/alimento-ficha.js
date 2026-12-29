// Ficha de un alimento o de un grupo: por qué está en la pauta y qué aporta 1 porción. La usan el profesional y el alumno.
import {CAMPOS,PRINCIPALES,cifra} from './alimentos-info.js';
import {icon} from './icons.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* d: {nombre, grupo, porcion, kcalGrupo, nota, alumno, info:{v,texto,grupo,origen,estado}} */
export function fichaHtml(d){
 const {v,texto,grupo,origen,estado}=d.info,hay=v&&v.some(x=>x!==null),resto=CAMPOS.map((_,i)=>i).filter(i=>!PRINCIPALES.includes(i)),conDato=hay&&resto.some(i=>v[i]!==null);
 return `<div class="fa-cab"><div><h2 id="fa-titulo">${esc(d.nombre)}</h2><p>${esc(d.porcion)}</p></div><button type="button" class="fa-cerrar" data-fa-cerrar aria-label="Cerrar">${icon('x',{size:20})}</button></div>
 ${hay?`<dl class="fa-cifras">${PRINCIPALES.map(i=>`<div><dt>${CAMPOS[i][0]}</dt><dd>${v[i]===null?'<span class="fa-sin">Sin dato</span>':`${cifra(v[i],i)}<small>${CAMPOS[i][1]}</small>`}</dd></div>`).join('')}</dl>`:d.info.soloTexto?'':'<p class="fa-aviso">Aún no tenemos la composición de este alimento.</p>'}
 ${texto||grupo?`<section class="fa-porque"><h3>${d.alumno?'¿Por qué está en tu pauta?':'Para qué se indica'}</h3>${texto?`<p class="fa-propio">${esc(texto)}</p>`:''}${grupo?`<p>${d.grupo&&texto?`<strong>${esc(d.grupo)}.</strong> `:''}${esc(grupo)}</p>`:''}</section>`:''}
 ${conDato?`<details class="fa-mas"><summary>Ver toda la información nutricional${icon('chevron-down',{size:18})}</summary><table><tbody>${CAMPOS.map(([n,u,,dentro],i)=>`<tr${dentro?' class="es-parte"':''}><th scope="row">${n}</th><td>${v[i]===null?'Sin dato':cifra(v[i],i)+' '+u}</td></tr>`).join('')}</tbody></table></details>`:''}
 ${d.nota?`<p class="fa-nota">${esc(d.nota)}</p>`:''}${hay?`<p class="fa-nota">${d.kcalGrupo?`En ${d.alumno?'tu':'la'} pauta cuenta como 1 porción de ${esc(d.grupo.toLowerCase())}, unas ${d.kcalGrupo} kcal promedio del grupo. `:''}${estado?`Valores del alimento pesado así: ${esc(estado)}. `:''}Son aproximados y cambian según marca y preparación. Fuente: ${esc(origen)}</p>`:''}`;
}
export function abrirFicha(d,destino=document.body){
 document.querySelector('dialog.fa-ficha')?.remove();
 const vuelve=document.activeElement,m=document.createElement('dialog');m.className='fa-ficha';m.setAttribute('aria-labelledby','fa-titulo');m.innerHTML=fichaHtml(d);destino.append(m);
 m.addEventListener('click',e=>{if(e.target===m||e.target.closest('[data-fa-cerrar]'))m.close();});
 m.addEventListener('close',()=>{m.remove();if(vuelve?.isConnected)vuelve.focus({preventScroll:true});});
 m.showModal();return m;
}
