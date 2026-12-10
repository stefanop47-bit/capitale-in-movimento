# Privacy — mantenere le funzioni utili
Decisione: non rimuovere funzioni per il solo fatto che trattano dati. Mantenere gli adempimenti applicabili.
- Font: ripristinare DM Sans, Outfit, Manrope, Space Grotesk tramite asset locali con licenze OFL. Non serve inviare gli IP dei visitatori a Google per ottenere la stessa grafica. COMPLETATO: i quattro file originali sono presenti in fonts/ con licenze OFL e checksum Git verificati.
- Cloudflare Web Analytics: recuperare configurazione manuale e verificare DPA, destinatari, dati e conservazione, disattivare eventuale iniezione automatica. Verificare condizioni di esenzione del Garante; in caso di dubbio utilizzare consenso preventivo, registrabile, rifiuto equivalente, revoca. Non attivare prima dell'informativa completa e del test di rete. Il beacon e la CSP restano disattivati fino a quel momento.
- Workers Observability: valutare finalità sicurezza e diagnostica, retention, accessi, necessità effettiva; non confondere con Web Analytics.
- Google Search Console: verificare proprietà e attivare indicizzazione solo al lancio.
- Google Analytics/AdSense: verificare finalità, DPA, trasferimenti e CMP/consenso preventivo, se applicabile.
- Referral: attendere chiarimenti contrattuali Mintos.
- Titolare e contatto email: da completare; dominio ultimo.

## Preferenze privacy
Modulo in mobile-20261211.js, disabilitato per default (enabled:false, token vuoto). Il link nel footer mostra lo stato reale, senza storage o rete. Non abilitare finché non sono verificati DPA, informativa completa, configurazione manuale del beacon, endpoint CSP, scadenze e registrazione dimostrabile del consenso, rifiuto e revoca in browser reale. Il modulo non costituisce da solo prova della conformità. Verificare anche possibili esigenze di un CMP certificato in caso di AdSense. Nessuna pubblicità è implementata.
