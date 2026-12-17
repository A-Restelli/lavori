# Biblioteca API

Servizio web RESTful per gestire il catalogo dei libri della biblioteca dell'istituto: permette di creare, leggere, aggiornare ed eliminare libri.

I dati sono tenuti in memoria: a ogni riavvio del server il catalogo torna quello iniziale.

## Tecnologie

- Node.js (versione 18 o successiva)
- Express 5

## Installazione e avvio

```bash
npm install
node server.js
```

Il server risponde su `http://localhost:3000`.

## Endpoint

| Metodo | Endpoint     | Descrizione                    | Codici di stato |
|--------|--------------|--------------------------------|-----------------|
| GET    | `/libri`     | Elenco dei libri (`?autore=` per filtrare) | 200 |
| GET    | `/libri/:id` | Dettaglio di un libro          | 200, 404 |
| POST   | `/libri`     | Crea un nuovo libro            | 201, 400 |
| PUT    | `/libri/:id` | Sostituisce un libro           | 200, 400, 404 |
| PATCH  | `/libri/:id` | Aggiorna parzialmente un libro | 200, 400, 404 |
| DELETE | `/libri/:id` | Elimina un libro               | 204, 404 |

## Validazione

| Campo         | Regola |
|---------------|--------|
| `titolo`      | stringa non vuota (obbligatorio in POST e PUT) |
| `autore`      | stringa non vuota (obbligatorio in POST e PUT) |
| `anno`        | intero tra 1000 e l'anno corrente (obbligatorio in POST e PUT) |
| `disponibile` | booleano, facoltativo (predefinito `true` in POST e PUT) |

L'`id` è assegnato dal server: un `id` inviato nel body viene ignorato. Gli errori hanno sempre la forma `{ "errore": "..." }`.

## Esempi

### Creare un libro

```bash
curl -i -X POST http://localhost:3000/libri \
  -H "Content-Type: application/json" \
  -d '{"titolo":"I promessi sposi","autore":"A. Manzoni","anno":1827}'
```

Risposta: `201 Created`, header `Location: /libri/3`

```json
{ "id": 3, "titolo": "I promessi sposi", "autore": "A. Manzoni", "anno": 1827, "disponibile": true }
```

### Cercare un libro inesistente

```bash
curl -i http://localhost:3000/libri/999
```

Risposta: `404 Not Found`

```json
{ "errore": "Libro non trovato" }
```

> Gli esempi usano la sintassi di una shell bash. In PowerShell o nel Prompt dei comandi di Windows le virgolette si comportano diversamente: conviene usare Git Bash o Thunder Client.

## Bonus realizzati

- Filtro per autore: `GET /libri?autore=levi` (ricerca parziale, senza distinzione tra maiuscole e minuscole)
- Header `Location` nella risposta di `POST /libri`
- Risposta JSON anche quando il body è un JSON scritto male

## Documentazione

- [PROGETTAZIONE.md](PROGETTAZIONE.md): progettazione degli endpoint
- [TEST.md](TEST.md): esiti dei test
