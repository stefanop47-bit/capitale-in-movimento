import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
function validate(s){
 const errors=[],p=s.portfolio,r=s.reports;
 const need=(ok,msg)=>{if(!ok)errors.push(msg);};
 const sum=a=>a.reduce((x,y)=>x+y,0),near=(a,b,t=.005)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<t;
 const n=v=>typeof v==='object'&&v!==null?v.v:v;
 if(s.schema!==1||!p||!Array.isArray(r)||r.length!==4)throw Error('Schema non valido');
 const h=p.history;if(!Array.isArray(h)||h.length!==1)throw Error('Pubblicare solo l’ultima fotografia, non lo storico privato.');
 const l=h[0],m=p.movements,e=p.loanExposure,d=p.positionDetails,q=p.reconciliation;
 need(/^\d{4}-\d{2}-\d{2}$/.test(l.date)&&Number.isFinite(l.value)&&Number.isFinite(l.net)&&Number.isFinite(l.xirr),'Fotografia non valida');
 need(m.date===l.date&&e.date===l.date&&d.sourceDate===l.date,'Date degli aggregati discordanti');
 need(m.raw-m.duplicates===m.total&&sum(m.annual.map(x=>x[1]))===m.total,'Conteggi movimenti');
 need(d.open+d.closed===p.positions&&p.positions>=0,'Conteggi posizioni');
 need(near(sum(p.annualVolume.map(x=>x[1])),p.volume),'Volume acquisti');
 need(near(sum(e.companies.map(x=>x.capital)),e.total)&&near(e.total,q.loanPrincipal),'Capitale per società');
 need(near(q.reportedRealized+q.reportedUnrealized,q.reportedTotal),'Rendimento Mintos');
 need(near(l.value-l.net,q.bookIncrease,.011)&&near(q.bookIncrease-q.bookReconstructed,q.bookResidual,.000001),'Incremento e scostamento contabile');
 need(near(sum(q.products.map(x=>x.bookResult)),q.bookReconstructed),'Riconciliazione prodotti');
 need(near(l.value-q.nominalBonds+q.bondCost,q.costAdjustedValue),'Scenario obbligazioni al costo');
 need(p.dailyResults.length>0&&p.dailyResults.every(x=>x.date<l.date&&near(x.interest+x.premiums+x.fees+x.withholding,x.net,.000001)),'Risultati giornalieri completi');
 need(p.depositComparison.rate===.02&&p.depositComparison.periods.every(x=>x.days>0&&x.end<l.date&&Number.isFinite(x.net)),'Periodi confronto deposito');
 const perf=r[0].sheets.find(x=>x.name==='Sintesi').rows, get=(name)=>n(perf.find(x=>x[0]===name)?.[1]);
 need(near(get('Capitale netto versato'),l.net)&&near(get('Valore contabile finale ('+l.date.split('-').reverse().join('/')+' Mintos)'),l.value),'Report: capitale e valore finale');
 need(near(get('XIRR annualizzato sul valore contabile')*100,l.xirr,.0051),'Report: XIRR');
 const flows=r[0].sheets.find(x=>x.name==='Flussi XIRR').rows.slice(1).filter(x=>Number.isFinite(n(x[0]))&&Number.isFinite(n(x[2]))).map(x=>[n(x[0]),n(x[2])]);
 need(flows.length>=2&&near(flows.at(-1)[1],l.value)&&near(-sum(flows.slice(0,-1).map(x=>x[1])),l.net),'Flussi esterni');
 const npv=(rate,final)=>sum(flows.map(([date,v],i)=>(i===flows.length-1?final:v)/Math.pow(1+rate,(date-flows[0][0])/365)));
 const root=final=>{let lo=-.9999,hi=1;while(npv(lo,final)*npv(hi,final)>0&&hi<1e6)hi=hi*2+1;if(npv(lo,final)*npv(hi,final)>0)return NaN;for(let i=0;i<160;i++){const mid=(lo+hi)/2;if(npv(lo,final)*npv(mid,final)>0)lo=mid;else hi=mid;}return(lo+hi)/2;};
 const computed=root(l.value),cost=root(q.costAdjustedValue);
 need(near(computed*100,l.xirr,.0051)&&near(computed,get('XIRR annualizzato sul valore contabile'),1e-8),'XIRR ricalcolato dai flussi');
 need(near(cost,q.costAdjustedXirr,1e-8),'XIRR al costo ricalcolato');
 const daily=r[0].sheets.find(x=>x.name==='Risultati giornalieri').rows;
 for(const x of p.dailyResults){const row=daily.find(y=>y[0]===x.date);need(!!row&&near(n(row[5]),x.net)&&n(row[6])===x.movements,'Report giorno '+x.date);}
 if(errors.length)throw Error(errors.join('\n'));
 return {date:l.date,checks:'OK',xirr:computed,costAdjustedXirr:cost,movements:m.total,positions:p.positions};
}
const candidate=process.argv.find(x=>x.endsWith('.json'));
const checkOnly=process.argv.includes('--check');
const source=candidate?path.resolve(candidate):path.join(root,'data/snapshot.json');
const snapshot=JSON.parse(fs.readFileSync(source,'utf8'));
const result=validate(snapshot);
const safe=x=>JSON.stringify(x).replace(/</g,'\\u003c');
const generated={'portfolio-data.js':'/* Generated from data/snapshot.json. Do not edit. */\nwindow.CIM_PORTFOLIO = '+safe(snapshot.portfolio)+';\n','reports-data.js':'/* Generated from data/snapshot.json. Do not edit. */\nwindow.CIM_REPORTS = '+safe(snapshot.reports)+';\n'};
const current=JSON.parse(fs.readFileSync(path.join(root,'data/snapshot.json'),'utf8'));
// Until all historical narratives/CSV/detail XLSX have their own versioned generator, fail closed for a changed dataset.
if(!checkOnly&&JSON.stringify(current)!==JSON.stringify(snapshot))throw Error('Nuovo dataset: verificare e aggiornare anche testi datati, CSV e XLSX di dettaglio prima del commit. Importatore completo non ancora attivo.');
for(const [name,content] of Object.entries(generated)){const file=path.join(root,name);if(checkOnly){if(fs.readFileSync(file,'utf8')!==content)throw Error(name+' non corrisponde alla fotografia');}else fs.writeFileSync(file,content);}
if(!checkOnly)fs.writeFileSync(path.join(root,'data/snapshot.json'),JSON.stringify(snapshot,null,2)+'\n');
console.log(JSON.stringify(result,null,2));
