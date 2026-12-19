const pool = require('../config/db');
const fs = require('fs');
const path = require('path');

const AI_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';
const MAPPING_PATH = path.join(__dirname, '../config/ai-mapping.json');

// Đọc lại file mỗi lần gọi để sửa ghép xong không cần khởi động lại server
const docBangGhep = () => JSON.parse(fs.readFileSync(MAPPING_PATH, 'utf8')).ghep || [];

/**
 * Tính gợi ý nhập từ dự báo. Hàm thuần, không đụng DB, để dễ kiểm tra.
 * duBao:     [{ article, qty }]            tổng số bánh AI dự báo trong kỳ
 * bangGhep:  [{ article, maBanh, heSo }]
 * banh:      [{ MaBanh, TenBanh, SoLuong }] SoLuong = bánh thành phẩm còn tồn
 * congThuc:  [{ MaBanh, MaNL, DinhLuong }]  định lượng cho 1 bánh (size M)
 * nguyenLieu:[{ MaNL, TenNL, DonViTinh, GiaNhap, SoLuongTon, SoLuongToiThieu }]
 */
function tinhGoiY({ duBao, bangGhep, banh, congThuc, nguyenLieu }) {
    const chuaGhep = [];
    const soBanhTheoMa = new Map();
    for (const d of duBao) {
        let g = bangGhep.find((x) => x.article === d.article);
        // Model train trên dữ liệu thật của shop: article chính là MaBanh, tự ghép
        if (!g && /^\d+$/.test(d.article)) g = { maBanh: Number(d.article), heSo: 1 };
        if (!g || g.maBanh == null) {
            chuaGhep.push(d.article);
            continue;
        }
        const heSo = Number(g.heSo ?? 1);
        soBanhTheoMa.set(g.maBanh, (soBanhTheoMa.get(g.maBanh) || 0) + d.qty * heSo);
    }

    const dsBanh = banh
        .filter((b) => soBanhTheoMa.has(b.MaBanh))
        .map((b) => {
            const duBaoBan = Math.ceil(soBanhTheoMa.get(b.MaBanh));
            const tonBanh = Number(b.SoLuong) || 0;
            const coCongThuc = congThuc.some((c) => c.MaBanh === b.MaBanh);
            return {
                maBanh: b.MaBanh,
                tenBanh: b.TenBanh,
                duBaoBan,
                tonBanh,
                canLam: Math.max(0, duBaoBan - tonBanh),
                coCongThuc,
            };
        });

    const canDungTheoNL = new Map();
    for (const b of dsBanh) {
        for (const c of congThuc.filter((x) => x.MaBanh === b.maBanh)) {
            const them = b.canLam * Number(c.DinhLuong);
            canDungTheoNL.set(c.MaNL, (canDungTheoNL.get(c.MaNL) || 0) + them);
        }
    }

    const lam = (n) => Math.round(n * 100) / 100;
    const dsNL = nguyenLieu
        .filter((n) => canDungTheoNL.has(n.MaNL))
        .map((n) => {
            const canDung = canDungTheoNL.get(n.MaNL);
            const ton = Number(n.SoLuongTon) || 0;
            const toiThieu = Number(n.SoLuongToiThieu) || 0;
            const goiYNhap = Math.max(0, canDung + toiThieu - ton);
            const giaNhap = Number(n.GiaNhap) || 0;
            return {
                maNL: n.MaNL,
                tenNL: n.TenNL,
                donViTinh: n.DonViTinh,
                canDung: lam(canDung),
                soLuongTon: ton,
                soLuongToiThieu: toiThieu,
                goiYNhap: lam(goiYNhap),
                giaNhap,
                chiPhiDuKien: Math.round(goiYNhap * giaNhap),
            };
        })
        .sort((a, b) => b.goiYNhap - a.goiYNhap);

    return {
        banh: dsBanh,
        nguyenLieu: dsNL,
        tongChiPhi: dsNL.reduce((s, n) => s + n.chiPhiDuKien, 0),
        chuaGhep,
    };
}

// GET /api/admin/dubao/nhap-hang?soNgay=7
async function goiYNhapHang(req, res) {
    const soNgay = Math.min(7, Math.max(1, parseInt(req.query.soNgay, 10) || 7));

    let fc;
    try {
        const r = await fetch(`${AI_URL}/forecast?days=${soNgay}`);
        if (!r.ok) throw new Error(`AI service trả về ${r.status}`);
        fc = await r.json();
    } catch (err) {
        console.error('Lỗi gọi AI service:', err);
        return res.status(503).json({
            message: 'Không kết nối được AI dự báo. Hãy chạy ai-service (uvicorn app:app --port 8000).',
        });
    }

    try {
        const bangGhep = docBangGhep();
        const maBanhs = [...new Set([
            ...bangGhep.filter((g) => g.maBanh != null).map((g) => g.maBanh),
            ...fc.totals.filter((t) => /^\d+$/.test(t.article)).map((t) => Number(t.article)),
        ])];

        let banh = [], congThuc = [], nguyenLieu = [];
        if (maBanhs.length) {
            [banh] = await pool.query(
                'SELECT MaBanh, TenBanh, SoLuong FROM Banh WHERE MaBanh IN (?)', [maBanhs]);
            [congThuc] = await pool.query(
                'SELECT MaBanh, MaNL, DinhLuong FROM CongThuc WHERE MaBanh IN (?)', [maBanhs]);
            const maNLs = [...new Set(congThuc.map((c) => c.MaNL))];
            if (maNLs.length) {
                [nguyenLieu] = await pool.query(`
                    SELECT nl.MaNL, nl.TenNL, nl.DonViTinh, nl.GiaNhap, k.SoLuongTon, k.SoLuongToiThieu
                    FROM NguyenLieu nl JOIN Kho k ON nl.MaNL = k.MaNL
                    WHERE nl.MaNL IN (?)`, [maNLs]);
            }
        }

        const kq = tinhGoiY({ duBao: fc.totals, bangGhep, banh, congThuc, nguyenLieu });
        res.json({ tuNgay: fc.start, denNgay: fc.end, soNgay, duBaoTheoNgay: fc.daily, ...kq });
    } catch (err) {
        console.error('Lỗi tính gợi ý nhập hàng:', err);
        res.status(500).json({ message: 'Lỗi server' });
    }
}

module.exports = { goiYNhapHang, tinhGoiY };
