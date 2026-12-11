# capitale-in-movimento
Strategia di investimento e monitoraggio del portafoglio

## Aggiornamento centralizzato (fase 1)
- `data/snapshot.json`: aggregati verificati e struttura dei quattro report Excel generati nel browser. Nessun estratto originale o ID di transazione.
- `portfolio-data.js`, `reports-data.js`: risorse generate, condivise tra le pagine. `data-bindings.js` collega indicatori, tabelle di riconciliazione e confronto deposito.
- `node scripts/update-data.mjs --check`: controlli di quadratura, date, conteggi, flussi XIRR e report; verifica delle risorse generate. Senza `--check` rigenera le risorse della fotografia corrente.
- Una nuova fotografia deve essere ricalcolata a partire dagli estratti privati e dai due export, insieme alla rilevazione del saldo Mintos. Per preparare una nuova fotografia: `node scripts/update-data.mjs percorso/nuova-fotografia.json --stage percorso/cartella-nuova`. Il comando valida i dati e genera le risorse JS e i cinque CSV in una cartella separata; non pubblica nulla. Prima del commit verificare i testi e le date, gli XLSX di dettaglio e i dati di categoria, poi inserire in un unico commit tutte le risorse approvate. L’importazione diretta degli XLSX e la pubblicazione completamente automatica richiedono ulteriori collaudi.
