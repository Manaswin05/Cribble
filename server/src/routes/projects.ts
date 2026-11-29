import { Router } from 'express';
import { ProjectModel } from '../models/Project';
import { ApiError } from '../middleware/error-handler';
import { requireDatabase, requireFields } from '../middleware/validate';

const router = Router();
router.use(requireDatabase);

router.post('/', requireFields(['name', 'type']), async (req, res, next) => {
  try {
    const project = await ProjectModel.create({
      userId: req.body.userId || 'local-creator',
      walletAddress: req.body.walletAddress,
      name: req.body.name,
      type: req.body.type,
      data: req.body.data || {},
      thumbnail: req.body.thumbnail,
      tags: req.body.tags || [],
    });
    res.status(201).json(project);
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const filter: Record<string, unknown> = {};
    if (req.query.type) filter.type = req.query.type;
    if (req.query.userId) filter.userId = req.query.userId;

    const [items, total] = await Promise.all([
      ProjectModel.find(filter).sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit),
      ProjectModel.countDocuments(filter),
    ]);
    res.json({ items, total, page, limit });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const project = await ProjectModel.findById(req.params.id);
    if (!project) throw new ApiError(404, 'Project not found');
    res.json(project);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const project = await ProjectModel.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!project) throw new ApiError(404, 'Project not found');
    res.json(project);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await ProjectModel.findByIdAndDelete(req.params.id);
    if (!deleted) throw new ApiError(404, 'Project not found');
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/duplicate', async (req, res, next) => {
  try {
    const original = await ProjectModel.findById(req.params.id);
    if (!original) throw new ApiError(404, 'Project not found');
    const copy = await ProjectModel.create({
      userId: original.userId,
      walletAddress: original.walletAddress,
      name: `${original.name} Copy`,
      type: original.type,
      data: original.data,
      thumbnail: original.thumbnail,
      tags: original.tags,
    });
    res.status(201).json(copy);
  } catch (err) {
    next(err);
  }
});

export default router;
