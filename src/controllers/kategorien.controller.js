import pool from '../db.js';
import { sendeDatenbankFehler } from '../helpers/fehler.helper.js';

export const getKategorien = (req, res) => {
    pool.query('SELECT * FROM kategorien', (error, results) => {
        if(error){
            return sendeDatenbankFehler(res, error);
        }
        res.json(results);
    });
};

export const getKategorienById = (req, res) => {
    const id = req.params.id;
    pool.query('SELECT * FROM kategorien WHERE id = ?', [id], (error, results) => {
        if(error){
            return sendeDatenbankFehler(res, error);
        }

        if(results.length === 0){
            return res.status(404).json({
                message: 'Kategorie nicht gefunden'
            });
        }
        res.json(results[0]);
    })
};

// Prüft, ob bereits eine andere Kategorie mit diesem Namen existiert.
// idAusnehmen: beim Update wird die eigene Kategorie nicht mitgezählt (bei POST: null)
const pruefeNameVorhanden = (name, idAusnehmen, callback) => {
    pool.query(
        'SELECT id FROM kategorien WHERE name = ? AND id <> ?',
        [name, idAusnehmen ?? 0],
        (error, results) => {
            if(error){
                return callback(error);
            }
            callback(null, results.length > 0);
        }
    );
};

export const postKategorien = (req, res) => {
    const kategorien = req.body ?? {};

    pruefeNameVorhanden(kategorien.name, null, (error, vorhanden) => {
        if(error){
            return sendeDatenbankFehler(res, error);
        }
        if(vorhanden){
            return res.status(409).json({ message: 'Kategorie mit diesem Namen existiert bereits' });
        }

        pool.query('INSERT INTO kategorien (name, beschreibung) VALUES (?, ?)', 
            [
                kategorien.name,
                kategorien.beschreibung
            ], 
            (error, results) => {
            if(error){
                return sendeDatenbankFehler(res, error);
            }
            res.status(201).json({
                message: 'Kategorie erfolgreich erstellt',
                id: results.insertId
                //id selbstgewählter propertyname
            })  
        })
    });
};

export const putKategorien = (req, res) =>{
    const id = req.params.id;
    const kategorien = req.body ?? {};

    pruefeNameVorhanden(kategorien.name, id, (error, vorhanden) => {
        if(error){
            return sendeDatenbankFehler(res, error);
        }
        if(vorhanden){
            return res.status(409).json({ message: 'Kategorie mit diesem Namen existiert bereits' });
        }

        const sql = 'UPDATE kategorien SET name = ?, beschreibung = ? WHERE id = ?';
        pool.query(sql, [
            kategorien.name,
            kategorien.beschreibung,
            id
        ], (error, results) => {
            if(error){
                return sendeDatenbankFehler(res, error);
            }
            if(results.affectedRows === 0){
                return res.status(404).json({ message: 'Kategorie nicht gefunden'});
            }
            res.status(200).json({ message: 'Kategorie erfolgreich aktualisiert' });
        });
    });
};

export const deleteKategorien = (req, res) => {
    const id = req.params.id;

    // Beziehung beachten: Kategorie darf nicht gelöscht werden, solange Pflanzen sie verwenden
    pool.query('SELECT COUNT(*) AS anzahl FROM pflanzen WHERE kategorie_id = ?', [id], (error, results) => {
        if(error){
            return sendeDatenbankFehler(res, error);
        }
        if(results[0].anzahl > 0){
            return res.status(409).json({
                message: `Kategorie wird noch von ${results[0].anzahl} Pflanze(n) verwendet und kann nicht gelöscht werden`
            });
        }

        pool.query('DELETE FROM kategorien WHERE id = ?',[id], (error, results) => {
            if(error){
                return sendeDatenbankFehler(res, error);
            }
            if(results.affectedRows === 0){
                return res.status(404).json({ message: 'Kategorie nicht gefunden'});
            }
            res.status(200).json({ message: 'Kategorie gelöscht' });
        });
    });
};
