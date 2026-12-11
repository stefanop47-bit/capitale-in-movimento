# capitale-in-movimento
Strategia di investimento e monitoraggio del portafoglio

## Aggiornamento centralizzato (fase 1)
- `data/snapshot.json`: aggregati verificati e struttura dei quattro report Excel generati nel browser. Nessun estratto originale o ID di transazione.
- `portfolio-data.js`, `reports-data.js`: risorse generate, condivise tra le pagine. `data-bindings.js` collega indicatori, tabelle di riconciliazione e confronto deposito.
- `node scripts/update-data.mjs --check`: controlli di quadratura, date, conteggi, flussi XIRR e report; verifica delle risorse generate. Senza `--check` rigenera le risorse della fotografia corrente.
- Una nuova fotografia deve essere ricalcolata a partire dagli estratti privati e dai due export, insieme alla rilevazione del saldo Mintos. Il comando blocca nuovi dataset finché non vengono aggiornati anche CSV, Excel di dettaglio e testi storici. Importazione diretta degli XLSX e pubblicazione automatica non ancora completate.
