# Capitale in movimento

Diario personale dedicato alle Note su prestiti in euro. La pagina iniziale mostra il valore finale stimato e lo XIRR dell'insieme dei prestiti. Le pagine condividono una fotografia aggregata. Gli estratti, i dati identificativi e i report per singolo ISIN devono rimanere fuori da questa directory e dal repository.

## Preparare la rilevazione in una copia di lavoro

Richiede Python 3 con openpyxl e SciPy, più Node per i controlli. Predisporre una cartella privata distinta dalla radice del sito per tutti gli input e gli intermedi. Eseguire i comandi senza disattivare gli assert Python.

```sh
python scripts/extract.py ../privato/input.json ../privato/attivi.xlsx ../privato/conclusi.xlsx ../privato/estratti/*.xlsx
python scripts/calculate.py ../privato/input.json ../privato
python scripts/build.py ../privato/summary.json
node scripts/update-data.mjs --check
```

Usare tutti gli estratti dall'apertura. Verificare che gli export si riferiscano allo stesso momento e che la data dell'ultimo movimento corrisponda al giorno parziale dell'esportazione. Il diario e il quiz escludono quella data. In caso di giorni senza movimenti, cambio di tracciato, denominazioni, valute o categorie, ricontrollare la copertura prima di pubblicare. Il parser verifica i duplicati per ID e confronta le categorie delle Note con l'elenco ISIN. Verificare anche la quadratura con gli aggregati annuali indipendenti dell'estratto e le eccezioni senza ISIN.

La stima finale comprende il capitale residuo al nominale e il capitale in sospeso ricostruito per differenza, limitato ai sospesi dell'export. Una posizione attiva presente anche fra le concluse è una sola storia. Lo XIRR aggregato è calcolato direttamente sui flussi per data, anche per le società. Il report privato contiene i codici con esito del calcolo, le grandezze per la riconciliazione e gli scenari. Le pagine pubbliche comprendono solo aggregati e le società con posizioni attive. Il confronto ipotetico prima delle ritenute considera gli ISIN acquistati esclusivamente sul primario, rivenduti entro la scadenza prevista.

## Controlli

Confrontare gli indicatori statici e quelli interattivi in homepage, Panoramica, Risultati, Metodo, Rischi, Dati e simulatori. Verificare i collegamenti, l'ultima giornata completa, i quattro Excel generati nel browser, i CSV e gli arrotondamenti. Il controllo finale comprende il contenuto della modifica prima della pubblicazione. Conservare le fotografie precedenti nella storia Git. Le versioni storiche anteriori alla revisione del 19 dicembre 2026 usavano l'intero conto e non sono una serie confrontabile.
