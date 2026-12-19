"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { useRouteGuard } from "@/lib/useRouteGuard";

// ─── Types ──────────────────────────────────────────────────────────────────
interface BanhDuBao {
    maBanh: number;
    tenBanh: string;
    duBaoBan: number;
    tonBanh: number;
    canLam: number;
    coCongThuc: boolean;
}

interface NguyenLieuGoiY {
    maNL: number;
    tenNL: string;
    donViTinh: string;
    canDung: number;
    soLuongTon: number;
    soLuongToiThieu: number;
    goiYNhap: number;
    giaNhap: number;
    chiPhiDuKien: number;
}

interface KetQua {
    tuNgay: string;
    denNgay: string;
    soNgay: number;
    banh: BanhDuBao[];
    nguyenLieu: NguyenLieuGoiY[];
    tongChiPhi: number;
    chuaGhep: string[];
}

// ─── Helpers ────────────────────────────────────────────────────────────────
const API = "http://localhost:3001/api/admin/dubao/nhap-hang";

const authHeader = () => ({
    Authorization: `Bearer ${typeof window !== "undefined" ? localStorage.getItem("tiem_banh_token") : ""}`,
});

const fmtVND = (n: number) =>
    new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(n);

const fmtSo = (n: number) => n.toLocaleString("vi-VN", { maximumFractionDigits: 2 });

const fmtNgay = (d: string) => new Date(d).toLocaleDateString("vi-VN");

const thCls = "px-3 py-2.5 text-left text-xs font-semibold text-[#8a6040] whitespace-nowrap";
const tdCls = "px-3 py-2.5";

// ─── Page ───────────────────────────────────────────────────────────────────
export default function DuBaoNhapHangPage() {
    const { loading } = useRouteGuard("warehouse");
    const [soNgay, setSoNgay] = useState(7);
    const [data, setData] = useState<KetQua | null>(null);
    const [dangTai, setDangTai] = useState(true);
    const [loi, setLoi] = useState("");

    const [lanTai, setLanTai] = useState(0); // tăng lên để bấm "Tính lại"

    useEffect(() => {
        if (loading) return;
        let huy = false;
        fetch(`${API}?soNgay=${soNgay}`, { headers: authHeader() })
            .then(async (res) => {
                const body = await res.json();
                if (!res.ok) throw new Error(body.message || "Không lấy được dự báo");
                if (!huy) {
                    setData(body);
                    setLoi("");
                }
            })
            .catch((e) => {
                if (!huy) {
                    setLoi(e instanceof Error ? e.message : "Không lấy được dự báo");
                    setData(null);
                }
            })
            .finally(() => {
                if (!huy) setDangTai(false);
            });
        return () => {
            huy = true;
        };
    }, [loading, soNgay, lanTai]);

    const canNhap = data?.nguyenLieu.filter((n) => n.goiYNhap > 0) ?? [];

    return (
        <div className="flex flex-col gap-5 text-[#3d1f0a]">
            {/* ── Header ── */}
            <div className="flex flex-wrap items-center gap-3">
                <div>
                    <h1 className="text-xl font-bold text-[#5A3E1B] flex items-center gap-2">
                        <Sparkles size={20} className="text-[#c8860a]" />
                        Gợi ý nhập hàng (AI)
                    </h1>
                    {data && (
                        <p className="text-sm text-[#8a6040] mt-1">
                            Dự báo từ {fmtNgay(data.tuNgay)} đến {fmtNgay(data.denNgay)}
                        </p>
                    )}
                </div>
                <div className="ml-auto flex items-center gap-2">
                    <label className="text-sm text-[#8a6040]" htmlFor="soNgay">Số ngày</label>
                    <select
                        id="soNgay"
                        value={soNgay}
                        onChange={(e) => {
                            setDangTai(true);
                            setSoNgay(Number(e.target.value));
                        }}
                        className="px-3 py-2 text-sm border border-[#e8d5b0] rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-[#c8860a]"
                    >
                        {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                            <option key={n} value={n}>{n} ngày</option>
                        ))}
                    </select>
                    <button
                        onClick={() => {
                            setDangTai(true);
                            setLanTai((n) => n + 1);
                        }}
                        disabled={dangTai}
                        className="flex items-center gap-1.5 px-4 py-2 bg-[#c8860a] text-white text-sm font-medium rounded-xl shadow-sm hover:bg-[#b5780a] transition-colors disabled:opacity-60"
                    >
                        {dangTai ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={15} />}
                        Tính lại
                    </button>
                </div>
            </div>

            {loi && (
                <div className="flex items-start gap-2 p-4 rounded-2xl bg-red-50 text-red-700 text-sm">
                    <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                    {loi}
                </div>
            )}

            {data && (
                <>
                    {/* ── Tổng quan ── */}
                    <div className="grid grid-cols-3 gap-4">
                        <TheSo nhan="Nguyên liệu cần nhập" giaTri={`${canNhap.length} / ${data.nguyenLieu.length}`} />
                        <TheSo nhan="Bánh cần làm thêm" giaTri={fmtSo(data.banh.reduce((s, b) => s + b.canLam, 0))} />
                        <TheSo nhan="Chi phí nhập dự kiến" giaTri={fmtVND(data.tongChiPhi)} noiBat />
                    </div>

                    {data.chuaGhep.length > 0 && (
                        <div className="flex items-start gap-2 p-4 rounded-2xl bg-amber-50 text-amber-800 text-sm">
                            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                            <span>
                                {data.chuaGhep.length} sản phẩm AI dự báo chưa được ghép với bánh của tiệm, nên chưa tính vào gợi ý:{" "}
                                <b>{data.chuaGhep.join(", ")}</b>. Ghép trong file <code>backend/src/config/ai-mapping.json</code>.
                            </span>
                        </div>
                    )}

                    {/* ── Nguyên liệu ── */}
                    <section className="bg-white rounded-2xl shadow-md overflow-hidden">
                        <div className="flex items-center px-4 py-3 border-b border-[#e8d5b0]">
                            <h2 className="font-semibold text-[#5A3E1B]">Nguyên liệu nên nhập</h2>
                            <Link
                                href="/dashboard/nhapkho"
                                className="ml-auto text-sm font-medium text-[#c8860a] hover:underline"
                            >
                                Tạo phiếu nhập →
                            </Link>
                        </div>
                        <table className="w-full border-collapse text-sm">
                            <thead>
                                <tr className="bg-[#fdf6e3] border-b border-[#e8d5b0]">
                                    <th className={thCls}>Nguyên liệu</th>
                                    <th className={thCls}>Cần dùng</th>
                                    <th className={thCls}>Tồn kho</th>
                                    <th className={thCls}>Tối thiểu</th>
                                    <th className={thCls}>Gợi ý nhập</th>
                                    <th className={thCls}>Chi phí dự kiến</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.nguyenLieu.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="text-center py-10 text-[#8a6040]">
                                            Chưa có nguyên liệu nào. Kiểm tra bánh đã ghép có công thức chưa.
                                        </td>
                                    </tr>
                                )}
                                {data.nguyenLieu.map((n) => (
                                    <tr key={n.maNL} className="border-b border-[#e8d5b0]/60">
                                        <td className={`${tdCls} font-medium`}>{n.tenNL}</td>
                                        <td className={tdCls}>{fmtSo(n.canDung)} {n.donViTinh}</td>
                                        <td className={tdCls}>{fmtSo(n.soLuongTon)} {n.donViTinh}</td>
                                        <td className={`${tdCls} text-[#8a6040]`}>{fmtSo(n.soLuongToiThieu)} {n.donViTinh}</td>
                                        <td className={tdCls}>
                                            {n.goiYNhap > 0 ? (
                                                <span className="font-bold text-[#b5420a]">{fmtSo(n.goiYNhap)} {n.donViTinh}</span>
                                            ) : (
                                                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-green-100 text-green-700">Đủ</span>
                                            )}
                                        </td>
                                        <td className={`${tdCls} font-semibold text-[#c8860a]`}>
                                            {n.chiPhiDuKien > 0 ? fmtVND(n.chiPhiDuKien) : "—"}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </section>

                    {/* ── Bánh ── */}
                    <section className="bg-white rounded-2xl shadow-md overflow-hidden">
                        <div className="px-4 py-3 border-b border-[#e8d5b0]">
                            <h2 className="font-semibold text-[#5A3E1B]">Dự báo bán theo bánh</h2>
                        </div>
                        <table className="w-full border-collapse text-sm">
                            <thead>
                                <tr className="bg-[#fdf6e3] border-b border-[#e8d5b0]">
                                    <th className={thCls}>Bánh</th>
                                    <th className={thCls}>Dự báo bán</th>
                                    <th className={thCls}>Tồn bánh</th>
                                    <th className={thCls}>Cần làm thêm</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.banh.map((b) => (
                                    <tr key={b.maBanh} className="border-b border-[#e8d5b0]/60">
                                        <td className={`${tdCls} font-medium`}>
                                            {b.tenBanh}
                                            {!b.coCongThuc && (
                                                <span className="ml-2 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                                    chưa có công thức
                                                </span>
                                            )}
                                        </td>
                                        <td className={tdCls}>{fmtSo(b.duBaoBan)}</td>
                                        <td className={tdCls}>{fmtSo(b.tonBanh)}</td>
                                        <td className={`${tdCls} font-semibold`}>{fmtSo(b.canLam)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </section>
                </>
            )}
        </div>
    );
}

function TheSo({ nhan, giaTri, noiBat }: { nhan: string; giaTri: string; noiBat?: boolean }) {
    return (
        <div className="bg-white rounded-2xl shadow-md p-4">
            <p className="text-xs text-[#8a6040]">{nhan}</p>
            <p className={`text-2xl font-bold mt-1 ${noiBat ? "text-[#c8860a]" : "text-[#3d1f0a]"}`}>{giaTri}</p>
        </div>
    );
}
