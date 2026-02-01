import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import cleanupDataRouter from './routes/cleanup-data';
import { initializeDBConnections } from '@common-library';
import { validateAuthorization } from './middlewares';

const app = express();
const PORT = process.env.PORT;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Apply auth middleware to all routes
app.use('/api/v1', validateAuthorization, cleanupDataRouter);

initializeDBConnections()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Data Processing Service running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize connections:', err);
    process.exit(1);
  });
