import { Router } from 'express';
import { TemplateModel } from '../models/Template';
import { ApiError } from '../middleware/error-handler';
import { requireDatabase, requireFields } from '../middleware/validate';

const router = Router();
router.use(requireDatabase);

router.get('/', async (req, res, next) => {
  try {
    const filter: Record<string, unknown> = {};
    if (req.query.category && req.query.category !== 'All') filter.category = req.query.category;
    if (req.query.type) filter.type = req.query.type;
    const templates = await TemplateModel.find(filter).sort({ usageCount: -1, createdAt: -1 }).limit(50);
    res.json(templates);
  } catch (err) {
    next(err);
  }
});

router.post('/', requireFields(['name', 'category', 'data']), async (req, res, next) => {
  try {
    const tpl = await TemplateModel.create(req.body);
    res.status(201).json(tpl);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/use', async (req, res, next) => {
  try {
    const tpl = await TemplateModel.findByIdAndUpdate(
      req.params.id,
      { $inc: { usageCount: 1 } },
      { new: true }
    );
    if (!tpl) throw new ApiError(404, 'Template not found');
    res.json(tpl);
  } catch (err) {
    next(err);
  }
});

export default router;
