import { Router, type Request, type Response, type NextFunction } from 'express';

const router = Router();
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

async function proxyToAIService(path: string, req: Request, res: Response, next: NextFunction) {
  try {
    const apiKeyHeader = req.header('x-ai-api-key') || req.body?.api_key || '';
    const providerHeader = req.header('x-ai-provider') || req.body?.provider || 'gemini';

    const upstream = await fetch(`${AI_SERVICE_URL}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-ai-api-key': apiKeyHeader,
        'x-ai-provider': providerHeader,
      },
      body: JSON.stringify(req.body),
    });

    const data = await upstream.json();
    res.status(upstream.status).json(data);
  } catch (err) {
    next(err);
  }
}

router.post('/generate', (req, res, next) => proxyToAIService('/api/ai/generate', req, res, next));
router.post('/design-crew', (req, res, next) => proxyToAIService('/api/ai/design-crew', req, res, next));
router.post('/suggest-colors', (req, res, next) => proxyToAIService('/api/ai/suggest-colors', req, res, next));
router.post('/suggest-layout', (req, res, next) => proxyToAIService('/api/ai/suggest-layout', req, res, next));
router.post('/photo-enhance', (req, res, next) => proxyToAIService('/api/ai/photo-enhance', req, res, next));

export default router;
