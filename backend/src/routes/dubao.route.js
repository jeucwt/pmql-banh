const router = require('express').Router();
const { goiYNhapHang } = require('../controllers/dubao.controller');
const { verifyToken, requireRole } = require('../middlewares/auth.middleware');

router.get('/nhap-hang', verifyToken, requireRole('QuanLy'), goiYNhapHang);

module.exports = router;
