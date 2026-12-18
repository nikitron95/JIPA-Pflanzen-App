// import ... kann der Name selbstbestummen werden. Mit {} wird genaue Funktion importier

import express from 'express';
import fs from 'fs';
import YAML from 'yaml';
import swaggerUi from 'swagger-ui-express';
import pflanzenRoutes from './routes/pflanzen.routes.js';
import giessenRoutes from './routes/giessen.routes.js';
import kategorienRoutes from './routes/kategorie.routes.js';

const app = express();
app.use(express.json());

const swaggerDokument = YAML.parse(fs.readFileSync(new URL('./swagger/openapi.yaml', import.meta.url), 'utf8'));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDokument));

app.get('/health', (req, res) => {
    res.json({status: 'ok'})
});

app.use('/api/pflanzen', pflanzenRoutes);
app.use('/api/giessen', giessenRoutes);
app.use('/api/kategorien', kategorienRoutes);

export default app;
