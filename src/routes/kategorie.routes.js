import express from 'express';
import { validateKategorie } from '../validators/kategorien.validator.js';
import { 
    getKategorien, 
    getKategorienById,
    postKategorien,
    putKategorien,
    deleteKategorien
} from '../controllers/kategorien.controller.js';

const router = express.Router();

router.get('/', getKategorien);
router.get('/:id', getKategorienById);
router.post('/', validateKategorie, postKategorien);
router.put('/:id', validateKategorie, putKategorien);
router.delete('/:id', deleteKategorien);

export default router;