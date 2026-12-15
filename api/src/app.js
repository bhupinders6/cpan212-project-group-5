import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import express from 'express';
import remittanceRouter from './routes/remittances.js';
import externalRouter from './routes/external.js';
import budgetRouter from './routes/budgets.js';
import clientRouter from './routes/clients.js';
import { requireClient } from './middleware/requireClient.js';
import { notFoundHandler, errorHandler } from './middleware/errors.js';


const app = express();
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}
app.use(helmet());
app.use(express.json());

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 100, // Limit each IP to 100 requests per windowMs
  standardHeaders: 'draft-8',
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  message: 'Too many requests from this IP, please try again later.',
});


app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/remittances', requireClient, remittanceRouter);
app.use('/api/budgets', requireClient, budgetRouter);
app.use('/api/clients', authLimiter, clientRouter);
app.use('/api/auth', authLimiter, clientRouter);
app.use('/api', externalRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;