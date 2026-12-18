const router = require('express').Router();
const { Login, Register } = require('../controllers/auth.controller');

// Chống dò mật khẩu: tối đa 20 lần / 15 phút / IP.
// shortcut: lưu trong RAM, reset khi restart và không chia sẻ giữa nhiều server; chạy nhiều instance thì dùng Redis.
const CUA_SO = 15 * 60 * 1000, TOI_DA = 20;
const luot = new Map();
function gioiHan(req, res, next) {
  const now = Date.now();
  const r = luot.get(req.ip);
  if (!r || now - r.batDau > CUA_SO) luot.set(req.ip, { batDau: now, dem: 1 });
  else if (++r.dem > TOI_DA) return res.status(429).json({ message: 'Thử quá nhiều lần, vui lòng đợi 15 phút' });
  next();
}

router.post('/login', gioiHan, Login);
router.post('/register', gioiHan, Register);

module.exports = router;
