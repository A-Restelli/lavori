# Test dell'API

I test vanno eseguiti **in quest'ordine**, con il server appena avviato: i dati sono in memoria, quindi ogni richiesta modifica lo stato visto da quelle successive.

| # | Richiesta | Atteso | Ottenuto | Esito |
|---|-----------|--------|----------|-------|
| 1 | GET /libri | 200, array di 2 libri | 200 `[{"id":1,"titolo":"Il nome della rosa","autore":"Umberto Eco","anno":1980,"disponibile":true},{"id":2,"titolo":"Se questo è un uomo","autore":"Primo Levi","anno":1947,"disponibile":false}]` | OK |
| 2 | GET /libri/1 | 200, libro con id 1 | 200 `{"id":1,"titolo":"Il nome della rosa","autore":"Umberto Eco","anno":1980,"disponibile":true}` | OK |
| 3 | GET /libri?autore=levi | 200, solo il libro di Primo Levi | 200 `[{"id":2,"titolo":"Se questo è un uomo","autore":"Primo Levi","anno":1947,"disponibile":false}]` | OK |
| 4 | POST /libri `{"titolo":"I promessi sposi","autore":"A. Manzoni","anno":1827,"disponibile":true}` | 201, libro creato con id 3, header Location | 201 `{"id":3,"titolo":"I promessi sposi","autore":"A. Manzoni","anno":1827,"disponibile":true}`, Location: /libri/3 | OK |
| 5 | PUT /libri/1 `{"titolo":"Il nome della rosa","autore":"U. Eco","anno":1980,"disponibile":false}` | 200, libro sostituito | 200 `{"id":1,"titolo":"Il nome della rosa","autore":"U. Eco","anno":1980,"disponibile":false}` | OK |
| 6 | PATCH /libri/1 `{"disponibile":true}` | 200, cambia solo disponibile | 200 `{"id":1,"titolo":"Il nome della rosa","autore":"U. Eco","anno":1980,"disponibile":true}` | OK |
| 7 | DELETE /libri/2 | 204, nessun body | 204, senza body | OK |
| 8 | GET /libri/999 | 404, errore "Libro non trovato" | 404 `{"errore":"Libro non trovato"}` | OK |
| 9 | GET /libri/2 | 404, il libro eliminato non c'è più | 404 `{"errore":"Libro non trovato"}` | OK |
| 10 | POST /libri `{"titolo":""}` | 400, messaggio di errore | 400 `{"errore":"titolo deve essere una stringa non vuota"}` | OK |
| 11 | PUT /libri/1 `{"titolo":"X","autore":"Y","anno":"duemila"}` | 400, errore sul campo anno | 400 `{"errore":"anno deve essere un numero intero tra 1000 e 2026"}` | OK |
| 12 | PUT /libri/999 `{"titolo":"I promessi sposi","autore":"A. Manzoni","anno":1827,"disponibile":true}` | 404, errore "Libro non trovato" | 404 `{"errore":"Libro non trovato"}` | OK |
| 13 | PATCH /libri/999 `{"disponibile":true}` | 404, errore "Libro non trovato" | 404 `{"errore":"Libro non trovato"}` | OK |
| 14 | PATCH /libri/1 `{"anno":3000}` | 400, errore sul campo anno | 400 `{"errore":"anno deve essere un numero intero tra 1000 e 2026"}` | OK |
| 15 | PATCH /libri/1 `{}` | 400, "Nessun campo da aggiornare" | 400 `{"errore":"Nessun campo da aggiornare"}` | OK |
| 16 | POST /libri | 400, richiesta senza body | 400 `{"errore":"Il body deve essere un oggetto JSON"}` | OK |
| 17 | POST /libri `{"titolo":` | 400, JSON scritto male | 400 `{"errore":"JSON non valido"}` | OK |
| 18 | DELETE /libri/999 | 404, errore "Libro non trovato" | 404 `{"errore":"Libro non trovato"}` | OK |
