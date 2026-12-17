const express = require('express');

const app = express();
const PORT = 3000;

app.use(express.json());

let libri = [
  { id: 1, titolo: 'Il nome della rosa', autore: 'Umberto Eco', anno: 1980, disponibile: true },
  { id: 2, titolo: 'Se questo è un uomo', autore: 'Primo Levi', anno: 1947, disponibile: false }
];
let nextId = 3;

const CAMPI = ['titolo', 'autore', 'anno', 'disponibile'];

// Restituisce un messaggio d'errore, oppure null se il body è valido.
// Con parziale = true (PATCH) controlla solo i campi presenti.
function validaLibro(body, parziale = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'Il body deve essere un oggetto JSON';
  }
  if (parziale && CAMPI.every(campo => body[campo] === undefined)) {
    return 'Nessun campo da aggiornare';
  }

  const daControllare = campo => !parziale || body[campo] !== undefined;
  const testoValido = valore => typeof valore === 'string' && valore.trim() !== '';
  const annoCorrente = new Date().getFullYear();

  if (daControllare('titolo') && !testoValido(body.titolo)) {
    return 'titolo deve essere una stringa non vuota';
  }
  if (daControllare('autore') && !testoValido(body.autore)) {
    return 'autore deve essere una stringa non vuota';
  }
  if (daControllare('anno') &&
      (!Number.isInteger(body.anno) || body.anno < 1000 || body.anno > annoCorrente)) {
    return `anno deve essere un numero intero tra 1000 e ${annoCorrente}`;
  }
  // disponibile è facoltativo, ma se c'è deve essere booleano
  if (body.disponibile !== undefined && typeof body.disponibile !== 'boolean') {
    return 'disponibile deve essere true o false';
  }
  return null;
}

// Crea un libro "pulito" (senza id) a partire da un body già validato
function datiLibro({ titolo, autore, anno, disponibile = true }) {
  return { titolo: titolo.trim(), autore: autore.trim(), anno, disponibile };
}

// Posizione del libro nell'array, -1 se non esiste
function indiceLibro(id) {
  return libri.findIndex(libro => libro.id === Number(id));
}

const NON_TROVATO = { errore: 'Libro non trovato' };

// GET /libri  (filtro opzionale: ?autore=...)
app.get('/libri', (req, res) => {
  const { autore } = req.query;

  if (typeof autore !== 'string') {
    return res.json(libri);
  }
  const cercato = autore.toLowerCase();
  res.json(libri.filter(libro => libro.autore.toLowerCase().includes(cercato)));
});

// GET /libri/:id
app.get('/libri/:id', (req, res) => {
  const i = indiceLibro(req.params.id);
  if (i === -1) return res.status(404).json(NON_TROVATO);

  res.json(libri[i]);
});

// POST /libri
app.post('/libri', (req, res) => {
  const errore = validaLibro(req.body);
  if (errore) return res.status(400).json({ errore });

  const libro = { id: nextId++, ...datiLibro(req.body) };
  libri.push(libro);
  res.status(201).location(`/libri/${libro.id}`).json(libro);
});

// PUT /libri/:id  (sostituzione completa)
app.put('/libri/:id', (req, res) => {
  const i = indiceLibro(req.params.id);
  if (i === -1) return res.status(404).json(NON_TROVATO);

  const errore = validaLibro(req.body);
  if (errore) return res.status(400).json({ errore });

  // L'assegnazione va fatta sull'array, non su una variabile locale
  libri[i] = { id: libri[i].id, ...datiLibro(req.body) };
  res.json(libri[i]);
});

// PATCH /libri/:id  (aggiornamento parziale)
app.patch('/libri/:id', (req, res) => {
  const i = indiceLibro(req.params.id);
  if (i === -1) return res.status(404).json(NON_TROVATO);

  const errore = validaLibro(req.body, true);
  if (errore) return res.status(400).json({ errore });

  for (const campo of CAMPI) {
    const valore = req.body[campo];
    if (valore !== undefined) {
      libri[i][campo] = typeof valore === 'string' ? valore.trim() : valore;
    }
  }
  res.json(libri[i]);
});

// DELETE /libri/:id
app.delete('/libri/:id', (req, res) => {
  const i = indiceLibro(req.params.id);
  if (i === -1) return res.status(404).json(NON_TROVATO);

  libri.splice(i, 1);
  res.status(204).end();
});

// Se il body non è un JSON leggibile, risponde in JSON anziché con una pagina HTML
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ errore: 'JSON non valido' });
  }
  next(err);
});

app.listen(PORT, () => {
  console.log(`Server in ascolto su http://localhost:${PORT}`);
});
