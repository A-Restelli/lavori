# Progettazione dell'API

La risorsa è il **libro**:

```json
{ "id": 1, "titolo": "Il nome della rosa", "autore": "Umberto Eco", "anno": 1980, "disponibile": true }
```

## Endpoint

| Metodo | Endpoint     | Descrizione                      | Codici di stato previsti |
|--------|--------------|----------------------------------|--------------------------|
| GET    | `/libri`     | Elenco dei libri (filtro opzionale `?autore=`) | 200 |
| GET    | `/libri/:id` | Dettaglio di un libro            | 200, 404 |
| POST   | `/libri`     | Crea un nuovo libro              | 201, 400 |
| PUT    | `/libri/:id` | Sostituisce un libro esistente   | 200, 400, 404 |
| PATCH  | `/libri/:id` | Aggiorna parzialmente un libro   | 200, 400, 404 |
| DELETE | `/libri/:id` | Elimina un libro                 | 204, 404 |

## Domande guida

**Perché gli endpoint usano sostantivi al plurale e non verbi?**
In REST l'URL identifica una risorsa, mentre l'azione è già espressa dal metodo HTTP. `/libri` è la collezione e `/libri/1` un suo elemento: non servono URL come `/creaLibro` o `/eliminaLibro`.

**Perché la richiesta è stateless? Cosa implica?**
Ogni richiesta contiene tutte le informazioni necessarie per essere elaborata: il server non conserva una sessione del client tra una richiesta e l'altra. Questo semplifica il server e permette di distribuire le richieste su più istanze; di contro, dati come le credenziali vanno inviati ogni volta. Stateless non significa "senza dati": il catalogo è lo stato delle risorse, non lo stato del client.

**Qual è la differenza tra PUT e PATCH?**
PUT sostituisce l'intera risorsa: il client invia la rappresentazione completa (qui `titolo`, `autore` e `anno` sono obbligatori; `disponibile`, se omesso, torna `true`). PATCH modifica solo i campi presenti nel body e lascia invariati gli altri. PUT è idempotente per definizione, PATCH non lo è necessariamente.
