const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();

const path = require('path');

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});
app.use(cors({ origin: 'http://localhost:3000' }));
app.use(express.json());

// Phục vụ các file tĩnh trong thư mục public
app.use('/uploads', express.static(path.join(__dirname, '../public/uploads'), {
  setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
}));

// Test route
app.get('/', (req, res) => {
  res.json({ message: 'Bakery API đang chạy!' });
});

// Routes 
app.use('/api/auth', require('./routes/auth.route'));
app.use('/api/banh', require('./routes/banh.route'));
app.use('/api/admin/banh', require('./routes/admin.banh.route'));
app.use('/api/donhang', require('./routes/donhang.route'));
app.use('/api/dvvc', require('./routes/dvvc.route'));
app.use('/api/kh', require('./routes/kh.route'));
app.use('/api/admin/sanxuat', require('./routes/sanxuat.route'));
app.use('/api/admin/dashboard', require('./routes/admin.dashboard.route'));
app.use('/api/hoadon', require('./routes/hoadon.route'));
app.use('/api/admin/kho', require('./routes/kho.route'));
app.use('/api/admin/phieunhap', require('./routes/phieunhap.route'));
app.use('/api/admin/nhacc', require('./routes/nhacc.route'));
app.use('/api/admin/congthuc', require('./routes/congthuc.route'));
app.use('/api/loaibanh', require('./routes/loaibanh.route'));

// Lỗi chưa bắt (vd. lỗi DB trong login/register): ghi log, không lộ chi tiết ra client
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.status < 500 ? err.message : 'Lỗi hệ thống' });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`✅ Server chạy tại http://localhost:${PORT}`);
});