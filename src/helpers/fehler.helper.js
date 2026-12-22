// Gemeinsame Fehlerantwort für alle Controller.
// Der genaue Fehler wird nur im Terminal ausgegeben, der Client erhält eine kurze JSON-Meldung.
export const sendeDatenbankFehler = (res, error) => {
    console.error(error);
    return res.status(500).json({
        message: 'Datenbankfehler'
    });
};
