import pool from '../db.js';
import { sendeDatenbankFehler } from '../helpers/fehler.helper.js';

// ---------- Filter und Sortierung ----------

// Erlaubte Filter (Query-Parameter = Spaltenname in der Tabelle pflanzen)
// Textfelder: Teilsuche mit LIKE, IDs: genauer Vergleich
const textFilter = ['name', 'substrat', 'standort_licht'];
const idFilter = ['kategorie_id', 'giessen_id'];

// Baut aus den Query-Parametern die WHERE-Bedingung und die Werte für die Platzhalter (?)
const baueFilter = (query) => {
    const bedingungen = [];
    const werte = [];

    textFilter.forEach((feld) => {
        if (query[feld]) {
            bedingungen.push(`${feld} LIKE ?`);
            werte.push(`%${query[feld]}%`);
        }
    });

    idFilter.forEach((feld) => {
        if (query[feld]) {
            bedingungen.push(`${feld} = ?`);
            werte.push(query[feld]);
        }
    });

    const where = bedingungen.length > 0 ? ` WHERE ${bedingungen.join(' AND ')}` : '';
    return { where, werte };
};

// Sortierung nach Erstelldatum. Nur "asc" oder "desc" ist erlaubt (Schutz vor SQL-Injection)
const baueSortierung = (query) => {
    const richtung = String(query.sortierung || 'desc').toLowerCase() === 'asc' ? 'ASC' : 'DESC';
    return ` ORDER BY erstellt_am ${richtung}, id ${richtung}`;
};

// ---------- Beziehungen prüfen ----------

// Prüft, ob die angegebene Kategorie und Giessangabe existieren.
// callback(error, fehlermeldung) -> fehlermeldung ist null, wenn alles in Ordnung ist
const pruefeBeziehungen = (kategorieId, giessenId, callback) => {
    const sql = 'SELECT ' +
        '(SELECT COUNT(*) FROM kategorien WHERE id = ?) AS kategorie, ' +
        '(SELECT COUNT(*) FROM giessen WHERE id = ?) AS giessen';

    pool.query(sql, [kategorieId, giessenId], (error, results) => {
        if(error){
            return callback(error);
        }
        if(results[0].kategorie === 0){
            return callback(null, 'Kategorie existiert nicht');
        }
        if(results[0].giessen === 0){
            return callback(null, 'Giessangabe existiert nicht');
        }
        callback(null, null);
    });
};

// ---------- Endpunkte ----------

// GET /api/pflanzen?name=aloe&kategorie_id=1&giessen_id=2&substrat=erde&standort_licht=sonnig&sortierung=asc
export const getPflanzen = (req, res) => {
    const { where, werte } = baueFilter(req.query);
    const sql = 'SELECT * FROM pflanzen' + where + baueSortierung(req.query);

    pool.query(sql, werte, (error, results) => {
        if(error){
            return sendeDatenbankFehler(res, error);
        }
        res.json(results);
    });
};

export const getPflanzenById = (req, res) => {
    const id = req.params.id;
    pool.query('SELECT * FROM pflanzen WHERE id = ?', [id], (error, results) => {
        if(error){
            return sendeDatenbankFehler(res, error);
        }

        if(results.length === 0){
            return res.status(404).json({
                message: 'Pflanze nicht gefunden'
            });
        }
        res.json(results[0]);
    })
};

export const postPflanzen = (req, res) => {
    const pflanze = req.body ?? {};

    pruefeBeziehungen(pflanze.kategorie_id, pflanze.giessen_id, (error, fehlermeldung) => {
        if(error){
            return sendeDatenbankFehler(res, error);
        }
        if(fehlermeldung){
            return res.status(400).json({ message: fehlermeldung });
        }

        pool.query('INSERT INTO pflanzen (name, substrat, standort_licht, bemerkungen, kategorie_id, giessen_id) VALUES (?, ?, ?, ?, ?, ?)', 
            [
                pflanze.name,
                pflanze.substrat,
                pflanze.standort_licht,
                pflanze.bemerkungen,
                pflanze.kategorie_id,
                pflanze.giessen_id
            ], 
            (error, results) => {
            if(error){
                return sendeDatenbankFehler(res, error);
            }
            res.status(201).json({
                message: 'Pflanze erfolgreich erstellt',
                id: results.insertId
            })  
        })
    });
};

export const putPflanzen = (req, res) =>{
    const id = req.params.id;
    const pflanze = req.body ?? {};

    pruefeBeziehungen(pflanze.kategorie_id, pflanze.giessen_id, (error, fehlermeldung) => {
        if(error){
            return sendeDatenbankFehler(res, error);
        }
        if(fehlermeldung){
            return res.status(400).json({ message: fehlermeldung });
        }

        const sql = 'UPDATE pflanzen SET name = ?, substrat = ?, standort_licht = ?, bemerkungen = ?,  kategorie_id = ?, giessen_id = ? WHERE id = ?';
        pool.query(sql, [
            pflanze.name,
            pflanze.substrat,
            pflanze.standort_licht,
            pflanze.bemerkungen,
            pflanze.kategorie_id,
            pflanze.giessen_id, 
            id
        ], (error, results) => {
            if(error){
                return sendeDatenbankFehler(res, error);
            }
            if(results.affectedRows === 0){
                return res.status(404).json({ message: 'Pflanze nicht gefunden'});
            }
            res.status(200).json({ message: 'Pflanze erfolgreich aktualisiert' });
        });
    });
};

export const deletePflanzen = (req, res) => {
    const id = req.params.id;
    pool.query('DELETE FROM pflanzen WHERE id = ?',[id], (error, results) => {
        if(error){
            return sendeDatenbankFehler(res, error);
        }
        if(results.affectedRows === 0){
            return res.status(404).json({ message: 'Pflanze nicht gefunden'});
        }
        res.status(200).json({ message: 'Pflanze gelöscht' });
    });
};
