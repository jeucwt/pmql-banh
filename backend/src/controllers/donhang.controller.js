// src/controllers/donhang.controller.js
const pool = require('../config/db');

async function taoDonHang(req, res) {
  const maKH = req.user.maNguoiDung;
  const { items, phuongThucThanhToan = 'TienMat' } = req.body;

  if (!maKH) return res.status(401).json({ message: 'Tài khoản không hợp lệ' });
  if (!Array.isArray(items) || items.length === 0)
    return res.status(400).json({ message: 'Đơn hàng phải có ít nhất 1 sản phẩm' });

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    let tongTien = 0;
    const chiTietItems = [];
    let tatCaDuHang = true;
    const canTheoBanh = {}; // cùng 1 bánh nhiều size dùng chung tồn kho Banh.SoLuong

    for (const item of items) {
      const { maBanh, maSize } = item;
      const soLuong = Number(item.soLuong);

      if (!maBanh || !maSize || !Number.isInteger(soLuong) || soLuong <= 0) {
        await conn.rollback();
        return res.status(400).json({ message: 'Thông tin sản phẩm không hợp lệ' });
      }

      const [rows] = await conn.query(
        `SELECT b.MaBanh, b.SoLuong AS TonKho, s.MaSize, s.GiaTien
         FROM Banh b
         INNER JOIN SizeBanh s ON b.MaBanh = s.MaBanh
         WHERE b.MaBanh = ? AND s.MaSize = ? AND b.TrangThaiBanh = 'dang_ban'
         FOR UPDATE`,
        [maBanh, maSize]
      );

      if (rows.length === 0) {
        await conn.rollback();
        return res.status(400).json({ message: `Bánh hoặc size không hợp lệ: MaBanh=${maBanh}` });
      }

      const sanPham = rows[0];
      const donGia = Number(sanPham.GiaTien);
      tongTien += donGia * soLuong;

      canTheoBanh[maBanh] = (canTheoBanh[maBanh] || 0) + soLuong;
      if (Number(sanPham.TonKho) < canTheoBanh[maBanh]) tatCaDuHang = false;

      chiTietItems.push({ maBanh, maSize, soLuong, donGia });
    }

    const trangThai = tatCaDuHang ? 'DangXuLy' : 'ChoXacNhan';

    const [dhResult] = await conn.query(
      'INSERT INTO DonHang (MaKH, NgayDat, TongTien, TrangThai) VALUES (?, NOW(), ?, ?)',
      [maKH, tongTien, trangThai]
    );
    const maDH = dhResult.insertId;

    // Insert ChiTietDH
    for (const item of chiTietItems) {
      await conn.query(
        'INSERT INTO ChiTietDH (MaDH, MaBanh, MaSize, SoLuong, DonGia) VALUES (?, ?, ?, ?, ?)',
        [maDH, item.maBanh, item.maSize, item.soLuong, item.donGia]
      );
    }

    // Chưa thu tiền lúc đặt: hóa đơn chỉ thành DaThanhToan khi đơn hoàn tất / thu ngân duyệt.
    // MaNV = 1 là nhân viên tạm, được thay bằng người duyệt/hoàn tất đơn.
    const [hdResult] = await conn.query(
      `INSERT INTO HoaDon (MaNV, NgayLap, TongTien, TrangThai, MaDH)
       VALUES (1, NOW(), ?, 'ChuaThanhToan', ?)`,
      [tongTien, maDH]
    );
    const maHD = hdResult.insertId;

    await conn.query(
      `INSERT INTO ThanhToan (SoTien, PhuongThuc, LoaiTT, TrangThai, NgayTT, MaHD)
       VALUES (?, ?, 'ThanhToanToanBo', 'ChoThanhToan', NOW(), ?)`,
      [tongTien, phuongThucThanhToan, maHD]
    );

    if (tatCaDuHang) {
      for (const item of chiTietItems) {
        await conn.query(
          'UPDATE Banh SET SoLuong = SoLuong - ? WHERE MaBanh = ?',
          [item.soLuong, item.maBanh]
        );
      }
    }

    await conn.commit();

    res.status(201).json({
      message: tatCaDuHang ? 'Đặt hàng thành công' : 'Đặt hàng thành công, chờ xác nhận',
      donHang: { MaDH: maDH, TongTien: tongTien, TrangThai: trangThai },
      maHD,
      duHang: tatCaDuHang
    });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Lỗi khi tạo đơn hàng' });
  } finally {
    conn.release();
  }
}

async function layDonHangCuaToi(req, res) {
  const maKH = req.user.maNguoiDung;

  try {
    const [rows] = await pool.query(
      `
      SELECT dh.*, dv.TenDVVC
      FROM DonHang dh
      LEFT JOIN DonViVanChuyen dv ON dh.MaDVVC = dv.MaDVVC
      WHERE dh.MaKH = ?
      ORDER BY dh.NgayDat DESC
      `,
      [maKH]
    );

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: 'Lỗi khi lấy danh sách đơn hàng'
    });
  }
}

async function layChiTietDonHang(req, res) {
  const { id } = req.params;
  // Khách chỉ xem đơn của mình; nhân viên/quản lý xem mọi đơn (maNguoiDung của họ là MaNV, không phải MaKH)
  const laKhach = req.user.role === 'KhachHang';

  try {
    const [donHangRows] = await pool.query(
      `
      SELECT dh.*, dv.TenDVVC
      FROM DonHang dh
      LEFT JOIN DonViVanChuyen dv ON dh.MaDVVC = dv.MaDVVC
      WHERE dh.MaDH = ? ${laKhach ? 'AND dh.MaKH = ?' : ''}
      `,
      laKhach ? [id, req.user.maNguoiDung] : [id]
    );

    if (donHangRows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    }

    const [chiTietRows] = await pool.query(
      `
      SELECT ct.*, b.TenBanh, s.KichThuoc
      FROM ChiTietDH ct
      INNER JOIN Banh b ON ct.MaBanh = b.MaBanh
      INNER JOIN SizeBanh s ON ct.MaSize = s.MaSize
      WHERE ct.MaDH = ?
      `,
      [id]
    );

    res.json({
      donHang: donHangRows[0],
      chiTiet: chiTietRows
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: 'Lỗi khi lấy chi tiết đơn hàng'
    });
  }
}

async function capNhatVanChuyen(req, res) {
  const { id } = req.params;
  let { maVanDon } = req.body;

  try {
    const [dvvcRows] = await pool.query('SELECT MaDVVC FROM DonViVanChuyen WHERE TenDVVC = ?', ['Grab']);
    if (dvvcRows.length === 0) {
      return res.status(500).json({ message: 'Không tìm thấy đơn vị vận chuyển Grab' });
    }
    const maDVVC = dvvcRows[0].MaDVVC;

    if (!maVanDon) {
      maVanDon = `GRAB${Date.now()}`;
    }

    const [result] = await pool.query(
      `UPDATE DonHang 
       SET MaDVVC = ?, MaVanDon = ?, TrangThai = 'DangGiao' 
       WHERE MaDH = ? AND TrangThai = 'DangXuLy'`,
      [maDVVC, maVanDon, id]
    );

    if (result.affectedRows === 0) {
      return res.status(400).json({ message: 'Đơn hàng không tồn tại hoặc không ở trạng thái Đang xử lý' });
    }

    res.json({ message: 'Cập nhật thông tin vận chuyển thành công' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Lỗi cập nhật vận chuyển' });
  }
}

async function xacNhanHoanThanhDonHang(req, res) {
  const { id } = req.params;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [dhRows] = await conn.query('SELECT TrangThai, TongTien FROM DonHang WHERE MaDH = ? FOR UPDATE', [id]);
    if (dhRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    }
    
    const dh = dhRows[0];
    if (dh.TrangThai !== 'DangXuLy' && dh.TrangThai !== 'DaGiao') {
      await conn.rollback();
      return res.status(400).json({ message: 'Đơn hàng không ở trạng thái hợp lệ để hoàn thành' });
    }

    await conn.query(`UPDATE DonHang SET TrangThai = 'HoanThanh' WHERE MaDH = ?`, [id]);

    const [hdRows] = await conn.query('SELECT MaHD FROM HoaDon WHERE MaDH = ?', [id]);
    if (hdRows.length > 0) {
      const maHD = hdRows[0].MaHD;
      await conn.query(`UPDATE HoaDon SET MaNV = ?, TrangThai = 'DaThanhToan' WHERE MaHD = ?`, [req.user.maNguoiDung || 1, maHD]);
      await conn.query(`UPDATE ThanhToan SET TrangThai = 'ThanhCong', NgayTT = NOW() WHERE MaHD = ?`, [maHD]);
    } else {
      const maNV = req.user.maNguoiDung || 1;
      const [newHd] = await conn.query(
        `INSERT INTO HoaDon (MaNV, NgayLap, TongTien, TrangThai, MaDH) VALUES (?, NOW(), ?, 'DaThanhToan', ?)`,
        [maNV, dh.TongTien, id]
      );
      await conn.query(
        `INSERT INTO ThanhToan (SoTien, PhuongThuc, LoaiTT, TrangThai, NgayTT, MaHD) VALUES (?, 'TienMat', 'ThanhToanToanBo', 'ThanhCong', NOW(), ?)`,
        [dh.TongTien, newHd.insertId]
      );
    }

    await conn.commit();
    res.json({ message: 'Xác nhận hoàn tất đơn hàng thành công' });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Lỗi xác nhận hoàn tất đơn hàng' });
  } finally {
    conn.release();
  }
}

async function layDonHangDangXuLy(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT dh.*, u.HoTen as TenKhachHang 
       FROM DonHang dh 
       LEFT JOIN KhachHang u ON dh.MaKH = u.MaTK 
       WHERE dh.TrangThai IN ('DangXuLy', 'DangGiao', 'DaGiao') 
       ORDER BY dh.NgayDat ASC`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Lỗi khi lấy đơn hàng đang xử lý' });
  }
}

async function khachHangXacNhanDaGiao(req, res) {
  const maKH = req.user.maNguoiDung;
  const { id } = req.params;

  try {
    const [result] = await pool.query(
      `UPDATE DonHang 
       SET TrangThai = 'DaGiao' 
       WHERE MaDH = ? AND MaKH = ? AND TrangThai = 'DangGiao'`,
      [id, maKH]
    );

    if (result.affectedRows === 0) {
      return res.status(400).json({ message: 'Không thể xác nhận đã giao. Đơn hàng không tồn tại hoặc không ở trạng thái Đang giao.' });
    }

    res.json({ message: 'Xác nhận đã giao hàng thành công' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Lỗi xác nhận đã giao' });
  }
}

module.exports = { taoDonHang, layDonHangCuaToi, layChiTietDonHang, capNhatVanChuyen, layDonHangDangXuLy, xacNhanHoanThanhDonHang, khachHangXacNhanDaGiao };