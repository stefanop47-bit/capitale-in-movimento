/* Mobile navigation and accessible table scrolling. */
(function(){
'use strict';
const nav=document.querySelector('.site-nav'),toggle=document.querySelector('.cim-menu-toggle'),links=document.getElementById('cim-site-links');
const mobile=window.matchMedia('(max-width: 730px)');
if(nav&&toggle&&links){
  function setOpen(open,focusToggle){
    nav.dataset.menuOpen=String(Boolean(open));
    toggle.setAttribute('aria-expanded',String(Boolean(open)));
    if(focusToggle)toggle.focus();
  }
  nav.dataset.menuReady='true';toggle.hidden=false;setOpen(false,false);
  toggle.addEventListener('click',()=>setOpen(nav.dataset.menuOpen!=='true',false));
  links.addEventListener('click',e=>{if(mobile.matches&&e.target.closest('a'))setOpen(false,false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mobile.matches&&nav.dataset.menuOpen==='true'){e.preventDefault();setOpen(false,true)}});
  document.addEventListener('pointerdown',e=>{if(mobile.matches&&nav.dataset.menuOpen==='true'&&!nav.contains(e.target))setOpen(false,false)});
  const onResize=()=>setOpen(false,false);
  if(mobile.addEventListener)mobile.addEventListener('change',onResize);else if(mobile.addListener)mobile.addListener(onResize);
}
const wrapList=[...document.querySelectorAll('main .tablewrap')];
const tables=wrapList.map((wrap,i)=>{
  const table=wrap.querySelector('table');
  if(!table)return null;
  const hint=document.createElement('p');hint.className='cim-table-hint';hint.hidden=true;
  hint.textContent='Scorri orizzontalmente per vedere tutte le colonne →';
  hint.id='cim-scroll-hint-'+(i+1);
  wrap.before(hint);
  const oldLabel=wrap.getAttribute('aria-label');
  function refresh(){
    const overflow=wrap.scrollWidth>wrap.clientWidth+2;
    hint.hidden=!overflow;
    if(overflow){wrap.setAttribute('tabindex','0');wrap.setAttribute('role','region');wrap.setAttribute('aria-label',oldLabel||'Tabella scorrevole');wrap.setAttribute('aria-describedby',hint.id)}
    else{wrap.removeAttribute('tabindex');wrap.removeAttribute('role');if(!oldLabel)wrap.removeAttribute('aria-label');wrap.removeAttribute('aria-describedby')}
  }
  return {wrap,table,refresh};
}).filter(Boolean);
const refreshAll=()=>tables.forEach(t=>t.refresh());
refreshAll();
if('ResizeObserver' in window){const ro=new ResizeObserver(refreshAll);tables.forEach(t=>{ro.observe(t.wrap);ro.observe(t.table)})}
window.addEventListener('resize',refreshAll,{passive:true});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(refreshAll);
})();