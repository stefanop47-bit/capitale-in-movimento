(()=>{
'use strict';
const s=window.LOANS,g=s.global,el=id=>document.getElementById(id);
const fmt=(x,n=2)=>x.toLocaleString('it-IT',{minimumFractionDigits:n,maximumFractionDigits:n});
const euros=x=>fmt(x)+' €',pct=x=>x==null?'n.d.':fmt(100*x)+'%',date=t=>t.split('-').reverse().join('/');
const target=document.querySelector('.chartbox');
if(target){
 let range=7,mode='sum',active=-1,xFor,hover,series=[],view;
 const complete=s.days.slice(0,-1);
 function draw(){
  let sum=0;
  series=complete.slice(-range).map(r=>[r[0],r[6],sum+=r[6]]);
  const W=target.clientWidth,H=W<520?200:228,left=W<480?52:68,right=16,base=H-30,top=16;
  const len=series.length,unit=(W-left-right)/len,idx=mode==='sum'?2:1,ys=series.map(x=>x[idx]);
  const low=Math.min(0,...ys),hi=Math.max(0,...ys),pad=(hi-low||1)*.09;
  const min=low<0?low-pad:0,max=hi+pad;
  const x=i=>left+unit*(i+.5),y=v=>base-(base-top)*(v-min)/(max-min);
  xFor=x;view={left,unit,W,y,idx,top,base};
  let svg='<svg role="img" aria-label="'+(idx===2?'Saldo cumulato':'Saldo giornaliero')+' in euro" viewBox="0 0 '+W+' '+H+'"><defs><linearGradient id="fade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#65ecab" stop-opacity=".33"/><stop offset="1" stop-color="#65ecab" stop-opacity=".015"/></linearGradient></defs>';
  const grid=[0];for(let j=1;j<=4;j++){grid.push((hi>=Math.abs(low)?hi:low)*j/4)}
  if(low<0&&hi>0)grid.push(hi>=Math.abs(low)?low:hi);
  for(let v of grid){
   if(v&&Math.abs(y(v)-y(0))<13)continue;
   svg+='<path d="M'+left+' '+y(v)+' H'+(W-right)+'" stroke="'+(v===0?'#78a48e':'#335145')+'" stroke-dasharray="'+(v===0?'0':'3 5')+'"/><text x="'+(left-8)+'" y="'+(y(v)+4)+'" text-anchor="end">'+fmt(v,Math.abs(hi-low)<10?1:0)+'</text>';
  }
  if(idx===2){
   const path='M'+left+' '+y(0)+' '+ys.map((v,i)=>'L'+x(i).toFixed(2)+' '+y(v).toFixed(2)).join(' ');
   svg+='<path d="'+path+' V'+y(0)+' Z" fill="url(#fade)"/><path d="'+path+'" stroke="#8ff1b9" stroke-width="2.8" stroke-linejoin="round" fill="none"/>';
   if(len<=30)ys.forEach((v,i)=>{svg+='<circle cx="'+x(i)+'" cy="'+y(v)+'" r="'+(len<=7?4:2)+'" fill="#96fbc2"/>'});
  }else{
   ys.forEach((v,i)=>{let b=Math.min(48,unit*.7);svg+='<rect x="'+(x(i)-b/2)+'" y="'+Math.min(y(v),y(0))+'" width="'+Math.max(.5,b)+'" height="'+Math.abs(y(v)-y(0))+'" rx="'+Math.min(4,b/5)+'" fill="'+(v>=0?'#88edb6':'#f6b77c')+'"/>'});
  }
  let ticks=Math.min(len,Math.max(3,Math.floor((W-left-right)/(len>365?95:58))));
  for(let k=0;k<ticks;k++){
   let i=Math.round(k*(len-1)/(ticks-1));
   svg+='<text x="'+x(i)+'" y="'+(H-6)+'" text-anchor="'+(k===ticks-1&&unit<45?'end':k===0&&unit<45?'start':'middle')+'">'+date(series[i][0]).slice(0,len>365?10:5)+'</text>';
  }
  target.innerHTML=svg+'<g id="cursor"><line stroke="#95c7aa" stroke-dasharray="3 3" y1="'+top+'" y2="'+base+'"/><circle fill="#eaffef" stroke="#28664a" stroke-width="2" r="5"/></g></svg>';
  hover=el('cursor');el('chartPeriod').textContent=date(series[0][0])+' – '+date(series.at(-1)[0])+' · EUR';
  focus(active<0?len-1:active);
 }
 function focus(i){
  active=Math.max(0,Math.min(series.length-1,i));
  const r=series[active];hover.setAttribute('transform','translate('+xFor(active)+' 0)');hover.lastChild.setAttribute('cy',view.y(r[view.idx]));
  el('readout').innerHTML='<span>'+date(r[0])+'</span><span>Giorno <b>'+euros(r[1])+'</b></span><span>Cumulato <b>'+euros(r[2])+'</b></span>';
 }
 function pointer(e){focus(Math.floor((e.clientX-target.getBoundingClientRect().left-view.left)/view.unit))}
 target.addEventListener('pointermove',pointer);target.addEventListener('pointerdown',pointer);
 target.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','End','Home'].includes(e.key)){e.preventDefault();focus(e.key==='End'?series.length-1:e.key==='Home'?0:active+(e.key==='ArrowRight'?1:-1))}});
 document.querySelectorAll('[data-range],[data-mode]').forEach(b=>b.onclick=()=>{
  if(b.dataset.range!=null){range=Number(b.dataset.range);active=-1}else mode=b.dataset.mode;
  b.parentElement.querySelectorAll('button').forEach(t=>t.setAttribute('aria-pressed',String(t===b)));draw()
 });
 draw();if(window.ResizeObserver)new ResizeObserver(draw).observe(target);else window.addEventListener('resize',draw)
}
if(el('firms')){
 function render(){
  const q=el('search').value.toLowerCase().trim(),sort=el('order').value;
  const rows=s.firms.filter(r=>r.name.toLowerCase().includes(q)).sort((a,b)=>sort==='name'?a.name.localeCompare(b.name,'it'):(b[sort]??-Infinity)-(a[sort]??-Infinity));
  const tb=el('firms').tBodies[0];tb.replaceChildren();
  for(let f of rows){let tr=tb.insertRow();for(let val of [f.name,fmt(f.open,0),euros(f.balance),pct(f.balance/g.balance),euros(f.pprincipal),euros(f.profit),pct(f.xirr)])tr.insertCell().textContent=val}
  el('found').textContent=rows.length+' di '+s.firms.length+' società';
 }
 el('search').oninput=el('order').onchange=render;render();
}
if(el('saleResult')){
 const fields=['methodCapital','soldPart','methodPremium','quizDays'].map(el);
 const calc=()=>{
  const [cap,sold,premium,days]=fields.map(f=>f.valueAsNumber),out=el('saleResult');
  if(!(cap>0&&sold>=0&&sold<=cap&&days>0&&Number.isInteger(days)&&premium>=-100)){out.value='Verifica gli importi. Il nominale venduto deve essere compreso tra zero e il capitale acquistato.';return}
  const gross=sold*(1+premium/100),fee=gross*.0085,net=gross-fee,irr=sold>0?Math.pow(net/sold,365/days)-1:NaN;
  out.value='Incasso netto '+euros(net)+' · Commissione '+fmt(fee,3)+' € · Margine '+fmt(net-sold,3)+' € · Residuo '+euros(cap-sold)+' · Tasso annuo teorico '+(Number.isFinite(irr)&&irr<1e6?pct(irr):'n.d.');
 };
 fields.forEach(x=>x.oninput=calc);calc()
}
if(el('taxout')){
 const calc=()=>{const v=el('taxbase').valueAsNumber,t=el('taxrate').valueAsNumber;el('taxout').value=v>=0&&t>=0&&t<=100?'Imposta ipotetica '+euros(v*t/100)+' · Importo residuo '+euros(v*(1-t/100)):'Inserisci un importo positivo e un’aliquota tra 0 e 100.'};
 el('taxbase').oninput=el('taxrate').oninput=calc;calc();
}
if(el('bookstatus')){
 const report=(name,rows)=>({name,rows}),asof=s.data.slice(0,10),ca=s.cases;
 const amounts=['Interessi','Premi e sconti','Costi','Ritenute','Movimenti','Saldo'];
 function sheets(i){
  const methodology=report('Guida',[['Ambito','Criterio'],['Periodo',date(g.first)+' – '+date(asof)+'. Ultimo giorno parziale. Valori in euro.'],['Prestiti','Solo Note su prestiti. Nessuna liquidità inattiva o versamento.'],['Valutazione','Residuo al nominale più stima del capitale in transito. Rischio di perdita.'],['Rendimento','XIRR annuo sui flussi datati, al netto dei costi e delle ritenute registrati, salvo scenari dichiarati.'],['Scenari','Ipotesi semplificate. Perimetro e limiti nelle pagine Metodo, Mercato secondario e Rischi.']]);
  let tabs=[];
  if(i===0){
   const flow=report('Flussi',[['Giorno','Flusso netto','Stima finale','Per XIRR'],...s.cashflow.map(([t,v],i)=>{let end=t===asof?g.end:0;return [dateCell(t),v,end,{v:v+end,f:'B'+(i+2)+'+C'+(i+2)}]})]);
   tabs=[flow,report('Stati',[['Stato','ISIN','Flussi','Stima finale','Risultato','XIRR annuo'],...[...s.states,g].map(r=>[r.name,countCell(r.count),r.cash,r.end,r.profit,pctCell(r.xirr)])])];
   methodology.rows.push(['Totale','Comprende anche i flussi senza ISIN. La colonna D include già la valutazione finale.'],['XIRR sui flussi',{style:3,v:g.xirr,f:'XIRR(Flussi!D2:D'+flow.rows.length+',Flussi!A2:A'+flow.rows.length+')'}]);
  }
  if(i===1)tabs=[report('Società attive',[['Società','Primo flusso','ISIN storici','Attivi','Residuo','Peso','Capitale sospeso','Risultato','XIRR annuo'],...s.firms.map(f=>[f.name,dateCell(f.first),countCell(f.count),countCell(f.open),f.balance,pctCell(f.balance/g.balance),f.pprincipal,f.profit,pctCell(f.xirr)])])];
  if(i===2)tabs=[report('Diario',[['Giorno',...amounts],...s.days.map(([t,a,b,c,d,e,f])=>[dateCell(t),a,b,c,d,countCell(e),f])]),report('Mesi',[['Mese',...amounts],...s.byMonth.map(([t,a,b,c,d,e,f])=>[t,a,b,c,d,countCell(e),f])]),report('Volumi',[['Anno','Acquisti nominali','Vendite nominali','Rimborsi','Nuovi ISIN'],...s.annual.map(([t,a,b,c,e])=>[t,a,b,c,countCell(e)])])];
  if(i===3){
   tabs=[report('Secondario',[['Campione','ISIN','XIRR','Fabbisogno max'],...['Mai secondario','Con secondario','Vendute','Trattenute'].map((l,k)=>[['Solo primario','Con secondario','Vendite osservate prima delle ritenute','Mantenimento simulato prima delle ritenute'][k],countCell(ca[l][0]),pctCell(ca[l][1]),s.funding[l]??''])]),report('Sensibilità',[['Ipotesi','Valore finale','XIRR'],...s.sensitivity.map(([v,x],k)=>[['Senza sospesi','Solo capitale sospeso','Tutti i sospesi','Riduzione del 5% sul valore base'][k],v,pctCell(x)])]),report('Deposito',[['Data','Saldo prestiti','Capitale al 2% lordo'],...s.days.slice(0,-1).map(r=>[dateCell(r[0]),r[6],r[6]<0?'n.a.':r[6]*365/.02])])];
   methodology.rows.push(['Gruppi','Le prime due righe confrontano insiemi diversi, con ritenute registrate.'],['Simulazione','Le ultime due righe usano gli stessi ISIN comprati sul primario, prima delle ritenute.'],['Mantenimento','Capitale più interesse semplice ACT/365 fino alla prima tra scadenza e rilevazione. Nessuna rata intermedia o perdita sulla quota venduta.'],['Limite','Gli acquisti restano invariati. Il fabbisogno cumulato è diverso. Il confronto non dimostra l’effetto causale delle vendite.'],['Deposito','Interesse ipotetico lordo al 2% per un giorno su base 365. Rischi e fiscalità differenti.']);
  }
  return [...tabs,methodology];
 }
 document.querySelectorAll('[data-book]').forEach(b=>b.onclick=()=>{let i=Number(b.dataset.book),name=['XIRR','Societa','Diario','Scenari'][i];exportBook('Prestiti-'+name+'-'+asof,sheets(i));el('bookstatus').textContent='Report '+name+' preparato.'});
}
})();