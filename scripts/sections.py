"""Loan dashboard, public ISIN report and separate account section."""
import re,json,datetime as dt,csv
from pathlib import Path
import sys
def apply(w,s,htmlpage,metric,row,table,box,cells,actions,link,desc,pct,money,date,standalone):
    g=s['global'];d=s['data'][:10]
    acc=json.loads((w/'data/conto.json').read_text())
    hist=acc['history']
    end,value,irr=hist[-1];before,prev,old=hist[-2]
    assert end==d and acc['oldDate'][:10]==before
    assert abs(g['profit']-acc['loanProfit'])<1e-8
    deposits,out,net=acc['totals']
    assert abs(deposits-out-net)<1e-6 and abs(sum(t[-1] for t in acc['annual'])-net)<1e-6
    change=value-prev;gain=value-net
    delta=acc['loanChange'];other=change-delta
    def sign(v):
        return f'<span class="{"gold" if v<0 else "mint"}">{money(v,True)}</span>'
    def export(name,rows):
        with open(w/'open-data'/name,'w',encoding='utf-8-sig',newline='') as fh:
            outcsv=csv.writer(fh,delimiter=';')
            for r in rows:outcsv.writerow([str(round(x,12)).replace('.',',') if isinstance(x,float) else x for x in r])
    export('conto-rilevazioni.csv',[['Data','Valore EUR','XIRR annuo decimale']]+hist)
    export('conto-versamenti.csv',[['Anno','Versamenti EUR','Prelievi EUR','Versamenti netti EUR']]+acc['annual']+[['Totale',*acc['totals']]])
    header=desc('Qui seguo il valore di tutti gli investimenti su Mintos e della liquidità disponibile. Il rendimento tiene conto delle date in cui ho versato e prelevato denaro.')
    main=cells(metric('Valore del conto',money(value),f'{sign(change)} rispetto alla rilevazione del {date(before)}.','hero'),metric('XIRR annuo del conto',pct(irr,True),f'Dal {date(g["first"])} al {date(d)}. Nella rilevazione precedente era {pct(old,True)}.','hero'))
    composition=f'''<section class="pane spaced"><div class="row"><h2>Come si compone il valore</h2><a href="report-isin.html">Esplora i prestiti →</a></div>
<div class="account-strip" aria-hidden="true"><i style="width:{g['end']/value*100:.5f}%"></i></div><div class="account-split"><div><span class="mint">●</span> Prestiti stimati · {pct(g['end']/value)}<strong>{money(g['end'])}</strong></div><div><span class="gold">●</span> Altri investimenti e liquidità · {pct(1-g['end']/value)}<strong>{money(value-g['end'])}</strong></div></div>
<p class="fine rule">Il valore del conto è quello rilevato su Mintos. Valuto i prestiti al capitale residuo più la quota di capitale che stimo in transito. Ricavo il resto per differenza. L’importo ottenibile vendendo oggi potrebbe essere diverso.</p></section>'''
    split='<div class="cols">'+box('Dall’apertura del conto',row('Versamenti accreditati',money(deposits))+row('Prelievi',money(-out))+row('Capitale netto versato',money(net),'total')+row('Valore attuale',money(value))+row('Risultato complessivo',sign(gain),'total')+'<p class="fine">Il risultato comprende anche le variazioni di valore delle posizioni aperte. Non tutto il guadagno è già stato incassato.</p>')+box('Dall’ultima rilevazione',row('Risultato dei prestiti',sign(delta))+row('Resto del conto per differenza',sign(other))+row('Variazione del conto',sign(change),'total')+f'''<p>Tra il {date(before)} e il {date(d)} non ci sono stati versamenti o prelievi.</p><p class="fine">La variazione del resto del conto è la differenza tra la variazione totale e il risultato stimato dei prestiti. Può includere variazioni di valore delle posizioni aperte. Per capire quanto ho realizzato sulle vendite servono i costi e gli incassi di ciascun titolo.</p>''')+'</div>'
    liquidity=''
    if all(k in acc for k in ('cash','previousCash','investmentIn','sharesOut','loansNet')):
        moved=acc['bondTransfers']+acc['investmentIn']+acc['sharesOut']-acc['loansNet']
        assert abs(acc['cash']-acc['previousCash']-moved)<1e-6
        liquidity='<details><summary>Come è cambiata la liquidità</summary>'+table(['Movimento','Importo'],[
            ['Liquidità al '+date(before),money(acc['previousCash'])],
            ['Trasferimenti dalle obbligazioni',money(acc['bondTransfers'],True)],
            ['Accrediti da investimenti',money(acc['investmentIn'],True)],
            ['Pagamenti azionari',money(acc['sharesOut'],True)],
            ['Flusso netto dei prestiti',money(-acc['loansNet'],True)]],
            ['Liquidità al '+date(d),money(acc['cash'])])+f'''<p>La liquidità è variata di {money(moved,True)}. I trasferimenti tra investimenti e liquidità sono interni al conto e non cambiano il capitale netto versato. Gli importi sono arrotondati al centesimo.</p></details>'''
    graph=f'''<section class="pane spaced" id="storico"><div class="row"><h2>Andamento del conto</h2><div class="switch" aria-label="Indicatore del grafico"><button type="button" data-trace="1" aria-pressed="true">Valore</button><button type="button" data-trace="2" aria-pressed="false">XIRR annuo</button></div></div>
<p class="caption">Seleziona un punto per leggere l’importo e il tasso. Le date sono quelle delle rilevazioni disponibili, con orari diversi.</p>
<div id="accountChart" tabindex="0" aria-label="Grafico del conto. Usa le frecce sinistra e destra per consultare le date."></div><div class="readout" id="accountLabel" aria-live="polite"></div><p class="fine rule">Il tratteggio collega due rilevazioni separate da almeno un giorno senza dati. Nessun valore è stato stimato per le date mancanti.</p>'''+table(['Data','Valore del conto','Variazione¹','XIRR annuo'],[[date(t),money(v),sign(v-hist[i-1][1]) if i else '—',pct(x,True)] for i,(t,v,x) in reversed(list(enumerate(hist)))])+'''<p class="fine">¹ Variazione dalla rilevazione precedente. Ogni XIRR copre il periodo dall’apertura del conto alla data indicata.</p><a download href="open-data/conto-rilevazioni.csv">Scarica le rilevazioni in CSV ↓</a></section>'''
    compare=box('Due rendimenti con perimetri diversi',table(['Perimetro','Valore finale','Risultato storico','XIRR annuo'],[['Intero conto',money(value),money(gain,True),pct(irr,True)],['Soltanto prestiti',money(g['end']),money(g['profit'],True),pct(g['xirr'],True)]])+'''<p><strong>Intero conto.</strong> Considero i versamenti come uscite, i prelievi come entrate e il valore finale come ultimo incasso teorico. I passaggi di denaro fra investimenti restano interni.</p><p><strong>Prestiti.</strong> Considero acquisti, vendite, interessi, rimborsi, premi, sconti, costi e ritenute, più la stima finale. La liquidità ferma è esclusa.</p><p class="fine">La differenza tra le due percentuali non indica il rendimento degli altri investimenti. Cambiano gli importi investiti e le date dei flussi.</p>''')
    flows='<details><summary>Versamenti e prelievi per anno</summary>'+table(['Anno','Versamenti','Prelievi','Netto'],[[y,money(v),money(o),money(q)] for y,v,o,q in acc['annual']],['Totale',money(deposits),money(out),money(net)])+'<p>I versamenti includono gli accrediti classificati come depositi nell’estratto. I totali annuali sono riepilogativi. Per lo XIRR uso le date effettive dei singoli movimenti su base 365 giorni.</p><a download href="open-data/conto-versamenti.csv">Scarica i totali per anno ↓</a></details>'
    htmlpage('conto-completo','Conto completo','Il mio conto Mintos',header+main+split+liquidity+graph+composition+compare+flows+actions(link('index.html','Prestiti',True),link('report-isin.html','Report per ISIN →')),sub='Conto completo')
    path=w/'conto-completo.html'
    text=path.read_text().replace('Racconto la mia esperienza personale con i prestiti su Mintos.','Racconto la mia esperienza personale su Mintos.').replace('<script defer src="portfolio-data.js?v=prestiti"></script>','').replace('<script defer src="data-bindings.js?v=prestiti"></script>','<script defer src="conto-completo.js?v=1"></script>').replace('id="accountChart"',"""id="accountChart" data-points='"""+json.dumps(hist,separators=(',',':'))+"'")
    path.write_text(text)
    landing=w/'index.html';homepage=landing.read_text()
    nav=re.search(r'<header class="cim-emerald-header">.*?</header>',homepage,re.S)[0]
    # One common menu for all pages. Keep the two detailed views near the home link.
    nav=nav.replace(' aria-current="page"','').replace('Dashboard</a>','Prestiti</a>').replace('Conto e prelievi</a>','Prelievi</a>')
    if 'report-isin.html' not in nav:
        nav=nav.replace('Prestiti</a>','Prestiti</a><a href="report-isin.html"><span class="cim-nav-icon" aria-hidden="true">≣</span>Report per ISIN</a><a href="conto-completo.html"><span class="cim-nav-icon" aria-hidden="true">◎</span>Conto completo</a>')
    def menu(filename):
        return nav.replace('href="'+filename+'"><span class="cim-nav-icon"','href="'+filename+'" aria-current="page"><span class="cim-nav-icon"')
    def shortcuts(filename):
        return '<nav class="finance-nav" aria-label="Sezione finanziaria">'+''.join('<a href="'+fn+'"'+(' aria-current="page"' if fn==filename else '')+'>'+name+'</a>' for fn,name in [('index.html','Prestiti'),('report-isin.html','Report ISIN'),('conto-completo.html','Conto completo')])+'</nav>'
    if not standalone:raise ValueError('Manca il report ISIN')
    report=Path(standalone).read_text()
    assert s['data'][11:] in report and date(d) in report and '/*FLOWS*/' not in report and '/*SUMMARY*/' not in report
    assert not re.search(r'@gmail|@outlook|PAZZAIA|libfile_|/workspace/|ID transazione|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}',report,re.I)
    report=report.replace('Il report funziona offline. ','').replace('Apri questo file in un browser con JavaScript','Attiva JavaScript').replace('<style>','<link rel="stylesheet" href="emerald-v2.css?v=2"><style>',1)
    report=report.replace('<body><main>','<body data-cim-page="report-isin"><a href="#main" class="skip">Vai al contenuto</a>'+menu('report-isin.html')+'<main id="main">',1)
    report=report.replace('<head>','<head><meta name="theme-color" content="#10231e"><script defer src="mobile-20261211.js"></script>',1)
    report=report.replace('<div class="tablewrap scroll mini" id="list">','<div class="tablewrap scroll mini" tabindex="0" aria-label="Posizioni per ISIN" id="list">')
    foot=re.search(r'<footer>.*?</footer>',homepage,re.S)[0]
    report=report.replace('</main><script>','</main>'+foot+'<script>',1)
    (w/'report-isin.html').write_text(report)
    for path in w.glob('*.html'):
        name=path.name
        v=path.read_text()
        if 'id="cim-site-links"' not in v:continue
        v=re.sub(r'<header class="cim-emerald-header">.*?</header>',lambda _:menu(name),v,count=1,flags=re.S)
        v=v.replace('emerald-v2.css?v=1','emerald-v2.css?v=2')
        if name in ['index.html','conto-completo.html','report-isin.html']:
            v=re.sub(r'<nav class="finance-nav".*?</nav>','',v,flags=re.S)
            v=v.replace('<main id="main">','<main id="main">'+shortcuts(name),1)
        if name=='panoramica.html':
            v=v.replace('<div class="subnav">','<div class="subnav"><a href="report-isin.html#positions">Cerca un ISIN</a>',1)
        if name=='index.html':
            v=v.replace('Dal '+date(g['first'])+' al '+date(d)+' seguo gli acquisti, le vendite e i rimborsi delle sole Note legate a prestiti. La liquidità ferma sul conto resta esclusa.','Acquisti, vendite e rimborsi delle Note legate a prestiti dal '+date(g['first'])+'. Il rendimento esclude la liquidità ferma sul conto.')
            v=v.replace('di capitale stimato in transito.','di capitale stimato in transito. Importi arrotondati.')
        if name=='politica-editoriale.html' and 'report-isin.html#positions' not in v:
            v=v.replace('Come vengono presentati i dati</h2>','Come vengono presentati i dati</h2><p>Il <a href="report-isin.html#positions">report per ISIN</a> mostra importi, flussi aggregati per giornata e rendimenti dei prestiti. La pagina <a href="conto-completo.html">Conto completo</a> riporta i valori del conto rilevati su Mintos e lo XIRR ricalcolato con versamenti e prelievi effettivi. Gli estratti originali e gli identificativi delle transazioni restano esclusi.</p>').replace('11 dicembre 2026','21 dicembre 2026')
        path.write_text(v)
