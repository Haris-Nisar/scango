const router = require('express').Router();
const { verifyAuth } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');
const { successResponse } = require('../utils/apiResponse');
const taxes = require('../services/tax.service');

router.use(verifyAuth, requireRole(['STORE_MANAGER', 'ADMIN']));
router.get('/', async (req, res, next) => {
  try { return successResponse(res, { rates: await taxes.listRates() }); }
  catch (error) { next(error); }
});
async function save(req, res, next) {
  try {
    const rate = await taxes.saveRate(req.params.id, req.body);
    return successResponse(res, { rate }, req.params.id ? 200 : 201);
  } catch (error) { next(error); }
}
router.post('/', save);
router.put('/:id', save);
module.exports = router;
