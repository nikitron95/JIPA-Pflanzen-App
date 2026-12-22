import pool from '../db.js';
import { sendeDatenbankFehler } from '../helpers/fehler.helper.js';

export const getGiessen = (req, res) => {
    pool.query('SELECT * FROM giessen', (error, results) => {
        if(error){
            return sendeDatenbankFehler(res, error);
        }
        res.json(results);
    });
};

export const getGiessenById = (req, res) => {
    const id = req.params.id;
    pool.query('SELECT * FROM giessen WHERE id = ?', [id], (error, results) => {
        if(error){
            return sendeDatenbankFehler(res, error);
        }

        if(results.length === 0){
            return res.status(404).json({
                message: 'Giessangabe nicht gefunden'
            });
        }
        res.json(results[0]);
    })
};

// Prüft, ob bereits eine andere Giessangabe mit dieser Bezeichnung existiert.
// idAusnehmen: beim Update wird der eigene Eintrag nicht mitgezählt (bei POST: null)
const pruefeBezeichnungVorhanden = (bezeichnung, idAusnehmen, callback) => {
    pool.query(
        'SELECT id FROM giessen WHERE bezeichnung = ? AND id <> ?',
        [bezeichnung, idAusnehmen ?? 0],
        (error, results) => {
            if(error){
                return callback(error);
            }
            callback(null, results.length > 0);
        }
    );
};

export const postGiessen = (req, res) => {
    const giessen = req.body ?? {};

    pruefeBezeichnungVorhanden(giessen.bezeichnung, null, (error, vorhanden) => {
        if(error){
            return sendeDatenbankFehler(res, error);
        }
        if(vorhanden){
            return res.status(409).json({ message: 'Giessangabe mit dieser Bezeichnung existiert bereits' });
        }

        pool.query('INSERT INTO giessen (bezeichnung, intervall_tage, beschreibung) VALUES (?, ?, ?)', 
            [
                giessen.bezeichnung,
                giessen.intervall_tage,
                giessen.beschreibung,
            ], 
            (error, results) => {
            if(error){
                return sendeDatenbankFehler(res, error);
            }
            res.status(201).json({
                message: 'Giessangabe erfolgreich erstellt',
                id: results.insertId
            })  
        })
    });
};

export const putGiessen = (req, res) =>{
    const id = req.params.id;
    const giessen = req.body ?? {};

    pruefeBezeichnungVorhanden(giessen.bezeichnung, id, (error, vorhanden) => {
        if(error){
            return sendeDatenbankFehler(res, error);
        }
        if(vorhanden){
            return res.status(409).json({ message: 'Giessangabe mit dieser Bezeichnung existiert bereits' });
        }

        const sql = 'UPDATE giessen SET bezeichnung = ?, intervall_tage = ?, beschreibung = ?  WHERE id = ?';
        pool.query(sql, [
            giessen.bezeichnung,
            giessen.intervall_tage,
            giessen.beschreibung,
            id
        ], (error, results) => {
            if(error){
                return sendeDatenbankFehler(res, error);
            }
            if(results.affectedRows === 0){
                return res.status(404).json({ message: 'Giessangabe nicht gefunden'});
            }
            res.status(200).json({ message: 'Giessangabe erfolgreich aktualisiert' });
        });
    });
};

export const deleteGiessen = (req, res) => {
    const id = req.params.id;

    // Beziehung beachten: Giessangabe darf nicht gelöscht werden, solange Pflanzen sie verwenden
    pool.query('SELECT COUNT(*) AS anzahl FROM pflanzen WHERE giessen_id = ?', [id], (error, results) => {
        if(error){
            return sendeDatenbankFehler(res, error);
        }
        if(results[0].anzahl > 0){
            return res.status(409).json({
                message: `Giessangabe wird noch von ${results[0].anzahl} Pflanze(n) verwendet und kann nicht gelöscht werden`
            });
        }

        pool.query('DELETE FROM giessen WHERE id = ?',[id], (error, results) => {
            if(error){
                return sendeDatenbankFehler(res, error);
            }
            if(results.affectedRows === 0){
                return res.status(404).json({ message: 'Giessangabe nicht gefunden'});
            }
            res.status(200).json({ message: 'Giessangabe gelöscht' });
        });
    });
};
