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
 // I riepiloghi per prodotto di Mintos possono precedere l'ultimo estratto.
 const asOf=q.asOf??l.date, account=q.accountValue??l.value, net=q.net??l.net;
 const recDate=Date.parse(asOf+'T00:00:00Z')/86400000+25569;
 need(asOf===q.ledgerThrough.slice(0,10)&&asOf<=l.date&&Number.isFinite(recDate),'Data riconciliazione');
 if(p.intraday?.statementThrough===m.statementThrough){
  const u=p.intraday,t=u.dailyPartial;
  need(u.date===l.date && near(u.value,l.value)&&near(u.xirr,l.xirr,1e-8)&&near(u.net,l.net)&&u.movementsTotal===m.total,'Rilevazione intragiornaliera');
  need(u.positions===p.positions&&near(u.volume,p.volume)&&near(u.loanExposure.total,e.total),'Portafoglio intragiornaliero');
  need(t.date===l.date&&near(t.net,t.interest+t.premiums+t.fees+t.withholding,1e-8)&&t.movements===u.statementRows,'Risultato parziale');
  need(p.depositComparison.periods.every(i=>i.end===u.completeThrough&&i.days===1+(Date.parse(i.end)-Date.parse(i.start))/86400000),'Intervalli giornalieri');
  need(near(u.cash,sum(r[0].sheets.find(x=>x.name==='Movimenti aggregati').rows.slice(1).map(x=>n(x[3])))),'Verifica liquidità');
 }
 need(/^\d{4}-\d{2}-\d{2}$/.test(l.date)&&Number.isFinite(l.value)&&Number.isFinite(l.net)&&Number.isFinite(l.xirr),'Fotografia non valida');
 need(m.date===l.date&&e.date===l.date&&d.sourceDate===l.date,'Date degli aggregati discordanti');
 need(m.raw-m.duplicates===m.total&&sum(m.annual.map(x=>x[1]))===m.total,'Conteggi movimenti');
 need(d.open+d.closed===p.positions&&p.positions>=0,'Conteggi posizioni');
 need(near(sum(p.annualVolume.map(x=>x[1])),p.volume),'Volume acquisti');
 need(near(sum(e.companies.map(x=>x.capital)),e.total)&&near(e.total,r[2].sheets.find(x=>x.name==="Sintesi Mintos").rows.find(x=>x[0]==="Capitale residuo")[1])&&(asOf===l.date?near(e.total,q.loanPrincipal):Number.isFinite(q.loanPrincipal)),'Capitale per società');
 need(near(q.reportedRealized+q.reportedUnrealized,q.reportedTotal),'Rendimento Mintos');
 need(near(account-net,q.bookIncrease,.011)&&near(q.bookIncrease-q.bookReconstructed,q.bookResidual,.000001),'Incremento e scostamento contabile');
 need(near(sum(q.products.map(x=>x.bookResult)),q.bookReconstructed),'Riconciliazione prodotti');
 need(near(account-q.nominalBonds+q.bondCost,q.costAdjustedValue),'Scenario obbligazioni al costo');
 need(p.dailyResults.length>0&&p.dailyResults.every(x=>x.date<l.date&&near(x.interest+x.premiums+x.fees+x.withholding,x.net,.000001)),'Risultati giornalieri completi');
 need(p.depositComparison.rate===.02&&p.depositComparison.periods.every(x=>x.days>0&&x.end<l.date&&Number.isFinite(x.net)),'Periodi confronto deposito');
 const perf=r[0].sheets.find(x=>x.name==='Sintesi').rows, get=(name)=>n(perf.find(x=>x[0]===name)?.[1]);
 need(near(get('Capitale netto versato'),l.net)&&near(get('Valore contabile finale ('+l.date.split('-').reverse().join('/')+' Mintos)'),l.value),'Report: capitale e valore finale');
 need(near(get('XIRR annualizzato sul valore contabile')*100,l.xirr,.0051),'Report: XIRR');
 const flows=r[0].sheets.find(x=>x.name==='Flussi XIRR').rows.slice(1).filter(x=>Number.isFinite(n(x[0]))&&Number.isFinite(n(x[2]))).map(x=>[n(x[0]),n(x[2])]);
 need(flows.length>=2&&near(flows.at(-1)[1],l.value)&&near(-sum(flows.slice(0,-1).map(x=>x[1])),l.net),'Flussi esterni');
 const dated=flows.slice(0,-1).filter(([date])=>date<=recDate);
 need(near(-sum(dated.map(x=>x[1])),net)&&near(get('Incremento del valore contabile'),l.value-l.net,.011),'Flussi e incremento alle date di riferimento');
 const npv=(rate,final,at=flows.at(-1)[0])=>{
  const series=[...flows.slice(0,-1).filter(([date])=>date<=at),[at,final]];
  return sum(series.map(([date,v])=>v/Math.pow(1+rate,(date-series[0][0])/365)));
 };
 const root=(final,at)=>{let lo=-.9999,hi=1;while(npv(lo,final,at)*npv(hi,final,at)>0&&hi<1e6)hi=hi*2+1;if(npv(lo,final,at)*npv(hi,final,at)>0)return NaN;for(let i=0;i<160;i++){const mid=(lo+hi)/2;if(npv(lo,final,at)*npv(mid,final,at)>0)lo=mid;else hi=mid;}return(lo+hi)/2;};
 const computed=root(l.value),cost=root(q.costAdjustedValue,recDate);
 need(near(computed*100,l.xirr,.0051)&&near(computed,get('XIRR annualizzato sul valore contabile'),1e-8),'XIRR ricalcolato dai flussi');
 need(near(cost,q.costAdjustedXirr,1e-8),'XIRR al costo ricalcolato');
 const daily=r[0].sheets.find(x=>x.name==='Risultati giornalieri').rows;
 for(const x of p.dailyResults){const row=daily.find(y=>y[0]===x.date);need(!!row&&near(n(row[5]),x.net)&&n(row[6])===x.movements,'Report giorno '+x.date);}
 const agg=r[0].sheets.find(x=>x.name==='Movimenti aggregati').rows.slice(1);
 need(sum(agg.map(x=>n(x[4])))===m.total,'Report: totale movimenti aggregati');
 for(const [year,count] of m.annual)need(sum(agg.filter(x=>String(x[0])===String(year)).map(x=>n(x[4])))===count,'Report: movimenti anno '+year);
 const dist=r[2].sheets.find(x=>x.name==='Distribuzione prestiti').rows.slice(1);
 need(dist.length===e.companies.length&&near(sum(dist.map(x=>n(x[1]))),e.total),'Report: esposizione per società');
 for(const company of e.companies){const row=dist.find(x=>x[0]===company.name);need(!!row&&near(n(row[1]),company.capital)&&near(n(row[2]),company.capital/e.total,1e-8),'Report: esposizione '+company.name);}
 const compare=r[3].sheets.find(x=>x.name==='Confronto 2%').rows.slice(1);
 need(compare.length===p.depositComparison.periods.length,'Report: periodi deposito');
 for(const x of p.depositComparison.periods){const row=compare.find(y=>y[0]===x.label);need(!!row&&row[1]===x.start&&row[2]===x.end&&n(row[3])===x.days&&near(n(row[4]),x.net)&&near(n(row[7]),Math.max(0,x.net/x.days*365/p.depositComparison.rate)),'Report: confronto '+x.label);}
 if(errors.length)throw Error(errors.join('\n'));
 return {date:l.date,checks:'OK',xirr:computed,costAdjustedXirr:cost,movements:m.total,positions:p.positions};
}
function versionOf(s){let h=2166136261;for(const c of JSON.stringify(s)){h^=c.codePointAt(0);h=Math.imul(h,16777619);}return s.portfolio.history[0].date+'-'+(h>>>0).toString(16);}
function generate(s){
 const safe=x=>JSON.stringify(x).replace(/</g,'\\u003c'),v=versionOf(s),r=s.reports;
 const cell=x=>typeof x==='object'&&x!==null?x.v:x;
 const csv=rows=>'\ufeff'+rows.map(row=>row.map(x=>'"'+String(cell(x)??'').replace(/"/g,'""')+'"').join(';')).join('\r\n')+'\r\n';
 const sheet=(i,name)=>r[i].sheets.find(x=>x.name===name).rows;
 return {'portfolio-data.js':'/* Generated from data/snapshot.json. Do not edit. */\nwindow.CIM_DATA_VERSION = '+JSON.stringify(v)+';\nwindow.CIM_PORTFOLIO = '+safe(s.portfolio)+';\n',
 'reports-data.js':'/* Generated from data/snapshot.json. Do not edit. */\nwindow.CIM_REPORTS_VERSION = '+JSON.stringify(v)+';\nwindow.CIM_REPORTS = '+safe(s.reports)+';\n',
 'open-data/movimenti_aggregati_annuali.csv':csv(sheet(0,'Movimenti aggregati')),
 'open-data/risultati_mensili_2026.csv':csv(sheet(1,'Mensile')),
 'open-data/esposizione_societa.csv':csv(sheet(2,'Distribuzione prestiti')),
 'open-data/confronto_2_percento.csv':csv(sheet(3,'Confronto 2%')),
 'open-data/riconciliazione.csv':csv(sheet(0,'Riconciliazione'))};
}
const args=process.argv.slice(2),candidate=args.find(x=>x.endsWith('.json')),checkOnly=args.includes('--check'),stageIndex=args.indexOf('--stage');
const source=candidate?path.resolve(candidate):path.join(root,'data/snapshot.json');
const snapshot=JSON.parse(fs.readFileSync(source,'utf8')),result=validate(snapshot),generated=generate(snapshot);
const current=JSON.parse(fs.readFileSync(path.join(root,'data/snapshot.json'),'utf8'));
if(stageIndex>=0){
 const dest=args[stageIndex+1];if(!dest||dest.startsWith('--'))throw Error('Indicare cartella staging nuova');
 const folder=path.resolve(dest);if(fs.existsSync(folder))throw Error('La cartella staging deve essere nuova');
 fs.mkdirSync(folder,{recursive:true});
 for(const [name,content] of Object.entries({...generated,'data/snapshot.json':JSON.stringify(snapshot,null,2)+'\n'})){const file=path.join(folder,name);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,content);}
 fs.writeFileSync(path.join(folder,'REVIEW.txt'),'NON PUBBLICARE AUTOMATICAMENTE. Controllare testi e date, report di dettaglio XLSX, dati di categoria Mintos, note di riconciliazione, confronti storici e tutti i download. Solo dopo approvazione pubblicare in un commit unico.\n');
 console.log(JSON.stringify({...result,stage:folder,publication:'manual review required'},null,2));
}else{
 if(JSON.stringify(current)!==JSON.stringify(snapshot))throw Error('Usare --stage per un dataset nuovo. Nessuna pubblicazione automatica.');
 for(const [name,content] of Object.entries(generated)){if(!name.endsWith('.js'))continue;const file=path.join(root,name);if(checkOnly){if(fs.readFileSync(file,'utf8')!==content)throw Error(name+' non corrisponde alla fotografia');}else fs.writeFileSync(file,content);}
 console.log(JSON.stringify(result,null,2));
}
