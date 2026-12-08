import express from 'express';
import remittanceRouter from './routes/remittances.js';
import externalRouter from './routes/external.js';
import budgetRouter from './routes/budgets.js';
import clientRouter from './routes/clients.js';
import { requireClient } from './middleware/requireClient.js';
import { notFoundHandler, errorHandler } from './middleware/errors.js';


const app = express();

app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/remittances', requireClient, remittanceRouter);
app.use('/api/budgets', requireClient, budgetRouter);
app.use('/api/clients', clientRouter);
app.use('/api', externalRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;