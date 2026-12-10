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

// Optional statistics: deliberately disabled pending final notice, DPA, provider settings and live tests.
(function(){
'use strict';
const config=Object.freeze({enabled:false,token:'',version:'draft-2026-12-11'});
const enabled=config.enabled===true&&typeof config.token==='string'&&config.token.length>0;
const key='cim-statistics-consent';
let panel=null,opener=null,choice=null,beacon=null;
const footer=document.querySelector('.cim-legal-links');
if(!footer)return;
const link=document.createElement('a');link.href='#statistiche';link.className='cim-privacy-control';link.textContent='Preferenze privacy';footer.appendChild(document.createTextNode(' · '));footer.appendChild(link);
function read(){
 if(!enabled)return null;
 try{const x=JSON.parse(localStorage.getItem(key)||'null');if(!x||x.version!==config.version||typeof x.allow!=='boolean'||!Number.isFinite(x.time)||x.time>Date.now())return null;const limit=new Date(x.time);limit.setMonth(limit.getMonth()+6);return Date.now()<limit.getTime()?x:null;}catch(e){return null;}
}
function load(){
 if(!enabled||!choice||!choice.allow||beacon)return;
 beacon=document.createElement('script');beacon.src='https://static.cloudflareinsights.com/beacon.min.js';beacon.async=true;beacon.setAttribute('data-cf-beacon',JSON.stringify({token:config.token,spa:false}));document.head.appendChild(beacon);
}
function dismiss(){if(panel){panel.remove();panel=null;}if(opener){opener.focus();opener=null;}}
function decide(allow){
 if(!enabled){dismiss();return;}
 // A withdrawal reloads the document to stop future events from the previously executed beacon.
 const withdraw=!!(choice&&choice.allow&&!allow);
 choice={version:config.version,allow:allow===true,time:Date.now()};
 let persisted=false;
 try{localStorage.setItem(key,JSON.stringify(choice));persisted=localStorage.getItem(key)===JSON.stringify(choice);}catch(e){}
 if(!persisted&&withdraw){try{localStorage.removeItem(key);persisted=localStorage.getItem(key)===null;}catch(e){}}
 dismiss();
 if(withdraw){if(persisted){location.reload();}else{if(beacon)beacon.remove();alert('Non è stato possibile aggiornare le preferenze memorizzate. Cancella i dati del sito dal browser e ricarica la pagina.');}return;}
 if(allow)load();
}
function show(trigger){
 if(panel)return;
 opener=trigger||null;
 panel=document.createElement('aside');panel.className='cim-consent-panel';panel.setAttribute('role','region');panel.setAttribute('aria-labelledby','cim-consent-heading');
 panel.innerHTML='<button class="cim-consent-close" type="button" aria-label="Chiudi senza accettare">×</button><h2 id="cim-consent-heading">Preferenze privacy</h2><p>Le funzioni necessarie sono sempre disponibili.</p>'+ (enabled?'<p>Con il tuo consenso, Cloudflare Web Analytics misura il traffico e le prestazioni. Puoi rifiutare o modificare la scelta in qualsiasi momento. La X equivale al rifiuto. Scelta attuale: <strong></strong>.</p><div class="cim-consent-actions"><button type="button" data-choice="no">Rifiuta statistiche</button><button type="button" data-choice="yes">Accetta statistiche</button></div>':'<p>Al momento le statistiche facoltative e la pubblicità non sono attive. Non è necessario prestare alcun consenso.</p><div class="cim-consent-actions"><button type="button" data-choice="no">Chiudi</button></div>')+'<p class="cim-consent-more"><a href="privacy.html#statistiche">Informazioni sulla privacy</a></p>';
 if(enabled){panel.querySelector('strong').textContent=choice?(choice.allow?'consentite':'rifiutate'):'non espressa';panel.querySelector('[data-choice="yes"]').addEventListener('click',()=>decide(true));}
 panel.querySelector('[data-choice="no"]').addEventListener('click',()=>decide(false));
 panel.querySelector('.cim-consent-close').addEventListener('click',()=>decide(false));
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();decide(false);}});
 document.body.appendChild(panel);
 if(trigger)panel.querySelector('.cim-consent-close').focus();
}
link.addEventListener('click',e=>{e.preventDefault();show(link);});
choice=read();
if(enabled){if(choice){if(choice.allow)load();}else show(null);}
})();
