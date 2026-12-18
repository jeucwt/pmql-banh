const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const { verifyToken, requireRole } = require('../middlewares/auth.middleware');
const {
  layDanhSachBanh,
  layChiTietBanh,
  themBanh,
  capNhatBanh,
  xoaBanh,
  uploadAnhBanh
} = require('../controllers/banh.controller');

// Cấu hình multer — chỉ nhận ảnh; đuôi file lấy theo loại ảnh, không theo tên gốc,
// để không ai upload được .html/.svg chạy script khi mở qua /uploads
const DUOI_ANH = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '../../public/uploads'));
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'banh-' + uniqueSuffix + DUOI_ANH[file.mimetype]);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, Boolean(DUOI_ANH[file.mimetype])),
});

router.post('/upload', verifyToken, requireRole('QuanLy'), upload.single('hinhAnh'), uploadAnhBanh);
router.get('/', verifyToken, requireRole('QuanLy'), layDanhSachBanh);
router.get('/:id', verifyToken, requireRole('QuanLy'), layChiTietBanh);
router.post('/', verifyToken, requireRole('QuanLy'), themBanh);
router.put('/:id', verifyToken, requireRole('QuanLy'), capNhatBanh);
router.delete('/:id', verifyToken, requireRole('QuanLy'), xoaBanh);

module.exports = router;