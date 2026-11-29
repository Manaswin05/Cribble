import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import projectsRouter from './routes/projects';
import templatesRouter from './routes/templates';
import presetsRouter from './routes/presets';
import aiRouter from './routes/ai';
import { errorHandler } from './middleware/error-handler';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 4000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/cribble';

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'cribble-express-backend',
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    aiServiceUrl: process.env.AI_SERVICE_URL || 'http://localhost:8000',
  });
});

app.use('/api/projects', projectsRouter);
app.use('/api/templates', templatesRouter);
app.use('/api/presets', presetsRouter);
app.use('/api/ai', aiRouter);
app.use(errorHandler);

async function start() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 3000 });
    console.log('✅ Connected to MongoDB:', MONGODB_URI);
  } catch (err) {
    console.warn('⚠️  MongoDB not available yet (continuing without DB):', (err as Error).message);
  }

  const server = app.listen(PORT, () => {
    console.log(`🚀 Cribble Express API running on http://localhost:${PORT}`);
  });

  const shutdown = async () => {
    console.log('Shutting down Express server...');
    await mongoose.disconnect().catch(() => {});
    server.close(() => process.exit(0));
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start();
