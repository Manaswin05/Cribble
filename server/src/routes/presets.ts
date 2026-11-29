import { Router } from 'express';
import { CustomPresetModel } from '../models/CustomPreset';
import { requireDatabase, requireFields } from '../middleware/validate';
import { ApiError } from '../middleware/error-handler';

const router = Router();
router.use(requireDatabase);

// User freedom-of-choice decentralized preset manifests (themes, filters, AI crews)
router.get('/', async (req, res, next) => {
  try {
    const filter: Record<string, unknown> = {};
    if (req.query.kind) filter.kind = req.query.kind;
    if (req.query.owner) filter.ownerAddress = req.query.owner;
    const presets = await CustomPresetModel.find(filter).sort({ updatedAt: -1 }).limit(100);
    res.json(presets);
  } catch (err) {
    next(err);
  }
});

router.post('/', requireFields(['name', 'kind', 'config']), async (req, res, next) => {
  try {
    const preset = await CustomPresetModel.create(req.body);
    res.status(201).json(preset);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await CustomPresetModel.findByIdAndDelete(req.params.id);
    if (!deleted) throw new ApiError(404, 'Custom preset not found');
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
});

export default router;
