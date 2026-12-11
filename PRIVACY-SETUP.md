# Privacy — mantenere le funzioni utili
Decisione: non rimuovere funzioni per il solo fatto che trattano dati. Mantenere gli adempimenti applicabili.
- Font: ripristinare DM Sans, Outfit, Manrope, Space Grotesk tramite asset locali con licenze OFL. Non serve inviare gli IP dei visitatori a Google per ottenere la stessa grafica. COMPLETATO: i quattro file originali sono presenti in fonts/ con licenze OFL e checksum Git verificati.
- Cloudflare Web Analytics: recuperare configurazione manuale e verificare DPA, destinatari, dati e conservazione, disattivare eventuale iniezione automatica. Verificare condizioni di esenzione del Garante; in caso di dubbio utilizzare consenso preventivo, registrabile, rifiuto equivalente, revoca. Non attivare prima dell'informativa completa e del test di rete. Il beacon e la CSP restano disattivati fino a quel momento.
- Workers Observability: valutare finalità sicurezza e diagnostica, retention, accessi, necessità effettiva; non confondere con Web Analytics.
- Google Search Console: verificare proprietà e attivare indicizzazione solo al lancio.
- Google Analytics/AdSense: verificare finalità, DPA, trasferimenti e CMP/consenso preventivo, se applicabile.
- Referral: attendere chiarimenti contrattuali Mintos.
- Titolare e contatto email: pubblicati nelle pagine informative su autorizzazione del gestore; verificare le condizioni del servizio di posta. Dominio ultimo.

## Preferenze privacy
Modulo in mobile-20261211.js, disabilitato per default (enabled:false, token vuoto). Il link nel footer mostra lo stato reale, senza storage o rete. Non abilitare finché non sono verificati DPA, informativa completa, configurazione manuale del beacon, endpoint CSP, scadenze e registrazione dimostrabile del consenso, rifiuto e revoca in browser reale. Il modulo non costituisce da solo prova della conformità. Verificare anche possibili esigenze di un CMP certificato in caso di AdSense. Nessuna pubblicità è implementata.

## Punto 1 — verifica prima del lancio (11 dicembre 2026)
Fonti: https://eur-lex.europa.eu/eli/reg/2016/679/oj/?locale=it (art. 5, 6, 12, 13, 21, 28, 44 ss.); https://www.garanteprivacy.it/home/docweb/-/docweb-display/docweb/9677876; https://developers.cloudflare.com/web-analytics/get-started/; https://www.cloudflare.com/cloudflare-customer-dpa/.
- Fatto: struttura informativa per finalità, categorie, basi proposte, destinatari, conservazione, diritti, conferimento, assenza di profilazione applicativa. Non dichiarare conformità finale. Nome e contatto pubblico inseriti nelle pagine informative su autorizzazione del gestore. Restano da verificare i trattamenti connessi al servizio di posta.
- Cloudflare dashboard > Web Analytics > Manage site: verificare sito associato al workers.dev; controllare automatic setup (non assumere che sia attivo o disattivo). Per una gestione tramite consenso, selezionare la configurazione manuale e verificare assenza di beacon automatici. Conservare evidenza delle impostazioni effettive.
- Workers & Pages > progetto > Settings > Observability: verificare impostazioni effettive e retention. Conservare documentazione della necessità e del bilanciamento per i log di sicurezza. Observability disattivata nel repository non equivale a zero log del provider.
- Verificare termini Cloudflare, DPA art. 28, entità contrattuale, ruoli, sub-responsabili, trasferimenti e garanzie. Documentare effettivi tempi o criteri di conservazione; valutare legittimo interesse per servizio e sicurezza.
- Collaudo browser: Network (Disable cache) e Application/Storage, risposta HTML e Set-Cookie, intestazioni CSP/X-Robots-Tag, richieste esterne prima delle scelte. Quando analytics sarà abilitabile, verificare separatamente consenso/rifiuto/revoca, nuova sessione, scadenza, cambi di versione, errori di storage e prova del consenso. Non attribuire validità legale a soli test di unità.
- Non pubblicare credenziali, indirizzi privati o informazioni d'account nel repository pubblico; annotare esiti e documentazione in archivio riservato. Non riattivare Google/index/referral/monetizzazione in questa fase.
