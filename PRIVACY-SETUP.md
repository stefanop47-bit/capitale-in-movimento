# Privacy — mantenere le funzioni utili
Decisione: non rimuovere funzioni per il solo fatto che trattano dati. Mantenere gli adempimenti applicabili.
- Font: ripristinare DM Sans, Outfit, Manrope, Space Grotesk tramite asset locali con licenze OFL. Non serve inviare gli IP dei visitatori a Google per ottenere la stessa grafica. I font binari non sono stati acquisiti.
- Cloudflare Web Analytics: recuperare configurazione manuale e verificare DPA, destinatari, dati e conservazione, disattivare eventuale iniezione automatica. Verificare condizioni di esenzione del Garante; in caso di dubbio utilizzare consenso preventivo, registrabile, rifiuto equivalente, revoca. Non attivare prima dell'informativa completa e del test di rete. Il beacon e la CSP restano disattivati fino a quel momento.
- Workers Observability: valutare finalità sicurezza e diagnostica, retention, accessi, necessità effettiva; non confondere con Web Analytics.
- Google Search Console: verificare proprietà e attivare indicizzazione solo al lancio.
- Google Analytics/AdSense: verificare finalità, DPA, trasferimenti e CMP/consenso preventivo, se applicabile.
- Referral: attendere chiarimenti contrattuali Mintos.
- Titolare e contatto email: da completare; dominio ultimo.
