import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
if(process.argv[2]!=='--check')throw Error('Generare i dati dei prestiti con scripts/build.py e passare --check per verificarli.');
const snap=JSON.parse(read('data/snapshot.json'));
const context={window:{}};
vm.runInNewContext(read('portfolio-data.js'),context);
assert.equal(JSON.stringify(snap),JSON.stringify(context.window.LOANS));
const g=snap.global;
const close=(a,b)=>assert(Math.abs(a-b)<1e-6);
close(g.cash+g.end,g.profit);close(g.balance+g.pprincipal,g.end);
close(g.profit,snap.days.reduce((a,r)=>a+r[6],0)-g.gap);
close(g.count,snap.states.reduce((a,r)=>a+r.count,0));
close(g.balance,snap.firms.reduce((a,r)=>a+r.balance,0));
const npv=snap.cashflow.reduce((a,[d,v])=>a+(v+(d===snap.data.slice(0,10)?g.end:0))/Math.pow(1+g.xirr,(Date.parse(d)-Date.parse(g.first))/86400000/365),0);
close(npv,0);
const days=snap.days;
assert(days.at(-1)[0]===snap.data.slice(0,10)&&Date.parse(days.at(-1)[0])-Date.parse(days.at(-2)[0])===86400000);
for(const name of ['diario_prestiti','flussi_xirr','confronto_2_percento','esposizione_societa','riconciliazione','risultati_mensili','movimenti_aggregati_annuali']){
 const file=read('open-data/'+name+'.csv');
 assert(!/\b[A-Z]{2}[A-Z0-9]{9}\d\b/.test(file));
 const n={diario_prestiti:days.length,flussi_xirr:days.length,confronto_2_percento:days.length-1,esposizione_societa:snap.firms.length,riconciliazione:4,risultati_mensili:snap.byMonth.length,movimenti_aggregati_annuali:snap.annual.length}[name];
 assert.equal(file.trim().split('\n').length,n+1);
}
for (const name of ['index','scopri','simulatori','panoramica','metodo'])assert(read(name+'.html').includes((g.xirr*100).toFixed(2).replace('.',',')+'%'));
for (const name of ['data-bindings.js','reports-data.js','mobile-20261211.js'])new vm.Script(read(name));
console.log('Prestiti verificati',snap.data,g.count,g.xirr);
