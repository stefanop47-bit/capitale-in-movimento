# capitale-in-movimento
Strategia di investimento e monitoraggio del portafoglio

## Aggiornamento centralizzato (fase 1)
- `data/snapshot.json`: aggregati verificati e struttura dei quattro report Excel generati nel browser. Nessun estratto originale o ID di transazione.
- `portfolio-data.js`, `reports-data.js`: risorse generate, condivise tra le pagine. `data-bindings.js` collega indicatori, tabelle di riconciliazione e confronto deposito.
- `node scripts/update-data.mjs --check`: controlli di quadratura, date, conteggi, flussi XIRR e report; verifica delle risorse generate. Senza `--check` rigenera le risorse della fotografia corrente.
- Una nuova fotografia deve essere ricalcolata a partire dagli estratti privati e dai due export, insieme alla rilevazione del saldo Mintos. Per preparare una nuova fotografia: `node scripts/update-data.mjs percorso/nuova-fotografia.json --stage percorso/cartella-nuova`. Il comando valida i dati e genera le risorse JS e i cinque CSV in una cartella separata; non pubblica nulla. Prima del commit verificare i testi e le date, gli XLSX di dettaglio e i dati di categoria, poi inserire in un unico commit tutte le risorse approvate. L’importazione diretta degli XLSX e la pubblicazione completamente automatica richiedono ulteriori collaudi.

## Importazione locale degli estratti privati
Richiede Python 3 e non necessita di librerie esterne. Esempio generico:

```sh
python scripts/import-mintos.py --active /percorso/Investments.xlsx --finished /percorso/Finished-Investments.xlsx --statements /percorso/archivio/*.xlsx --filtered /percorso/eventuale-estratto-filtrato.xlsx --date AAAA-MM-GG --value 17943.14 --out /percorso/privato/aggregati.json
```

Omettere `--filtered` se non ci sono estratti filtrati; gli eventuali file esclusi devono avere tutti i movimenti verificati negli estratti completi. Inserire data e valore contabile della rilevazione effettiva, non il valore esemplificativo. L’importatore legge gli XLSX, verifica categorie note e valute EUR, deduplica i movimenti per ID e controlla la liquidità finale; calcola XIRR, volumi, esposizioni e risultati giornalieri. L'output è un candidato aggregato da integrare con rilevazioni Mintos, riconciliazione per prodotto e quattro report aggiornati; non è il file completo `data/snapshot.json`. Non pubblicare l'archivio privato o i documenti originali. Se compaiono nuove categorie o valute, verificare prima di procedere. La procedura di staging resta separata dalla pubblicazione.

## Chiusura giornata Mintos
La data dell'ultimo movimento non coincide necessariamente con la chiusura dell'estratto. Verificare anche la data di creazione in `docProps/core.xml` del file XLSX e il suo offset, oltre alla copertura del periodo esportato. Per la rilevazione del 12 dicembre 2026 l'export è stato creato alle 00:04:18 +02:00 (23:04:18 dell'11 dicembre in Italia): la giornata dell'11 dicembre è chiusa anche se l'ultimo movimento risale alle 23:49:19. Usare l'ultima giornata chiusa nel quiz e nel diario. Non anticipare il giorno successivo senza un estratto che ne documenti la chiusura.
