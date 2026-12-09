"use client";

import { useState, useEffect } from "react";
import { Truck, CheckCircle } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

interface DonHang {
    MaDH: number;
    NgayDat: string;
    TongTien: number;
    TrangThai: string;
    TenKhachHang: string | null;
}

const TRANG_THAI_LABEL: Record<string, { label: string; color: string; bg: string; border: string }> = {
    DangXuLy: { label: "Đang xử lý", color: "text-orange-800", bg: "bg-orange-100", border: "border-orange-200" },
    DangGiao: { label: "Đang giao", color: "text-blue-800", bg: "bg-blue-100", border: "border-blue-200" },
    DaGiao: { label: "Đã giao", color: "text-green-800", bg: "bg-green-100", border: "border-green-200" },
};

export default function DashboardGiaoHangPage() {
    const [orders, setOrders] = useState<DonHang[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<"DangGiao" | "DaGiao">("DangGiao");

    const [selectedOrder, setSelectedOrder] = useState<number | null>(null);
    const [maVanDon, setMaVanDon] = useState("");
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        fetchData();
    }, []);

    async function fetchData() {
        setIsLoading(true);
        try {
            const token = localStorage.getItem("tiem_banh_token");
            const headers = { Authorization: `Bearer ${token}` };

            const resDh = await fetch(`${API_URL}/api/donhang/dangxuly`, { headers });
            if (resDh.ok) setOrders(await resDh.json());
        } catch (e) {
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    }

    async function handleAssignShipping(maDH: number) {
        if (!maVanDon) {
            alert("Vui lòng nhập mã vận đơn");
            return;
        }

        setSubmitting(true);
        try {
            const token = localStorage.getItem("tiem_banh_token");
            const res = await fetch(`${API_URL}/api/donhang/${maDH}/ship`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ maVanDon })
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.message || "Lỗi cập nhật");
            }

            alert("Gán vận chuyển Grab thành công!");
            setSelectedOrder(null);
            setMaVanDon("");
            fetchData();
        } catch (e: any) {
            alert(e.message);
        } finally {
            setSubmitting(false);
        }
    }

    async function handleCompleteOrder(maDH: number) {
        if (!confirm(`Bạn có chắc chắn muốn xác nhận hoàn tất đơn hàng #${maDH}? Hành động này không thể hoàn tác và hóa đơn sẽ được chốt.`)) {
            return;
        }

        try {
            const token = localStorage.getItem("tiem_banh_token");
            const res = await fetch(`${API_URL}/api/donhang/${maDH}/complete`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                }
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.message || "Lỗi cập nhật");
            }

            alert("Xác nhận hoàn tất đơn hàng thành công!");
            fetchData();
        } catch (e: any) {
            alert(e.message);
        }
    }

    const filteredOrders = orders.filter(o => 
        activeTab === "DangGiao" 
            ? (o.TrangThai === "DangXuLy" || o.TrangThai === "DangGiao")
            : o.TrangThai === "DaGiao"
    );

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-ink">Quản lý giao hàng</h1>
            </div>

            <div className="flex gap-4 mb-6 border-b border-rule">
                <button
                    onClick={() => setActiveTab("DangGiao")}
                    className={`pb-2 px-4 font-semibold text-sm transition-colors relative ${
                        activeTab === "DangGiao" ? "text-signal" : "text-ink-3 hover:text-ink"
                    }`}
                >
                    Chờ lấy / Đang giao
                    {activeTab === "DangGiao" && <div className="absolute bottom-[-1px] left-0 w-full h-0.5 bg-signal"></div>}
                </button>
                <button
                    onClick={() => setActiveTab("DaGiao")}
                    className={`pb-2 px-4 font-semibold text-sm transition-colors relative ${
                        activeTab === "DaGiao" ? "text-signal" : "text-ink-3 hover:text-ink"
                    }`}
                >
                    Đã giao
                    {activeTab === "DaGiao" && <div className="absolute bottom-[-1px] left-0 w-full h-0.5 bg-signal"></div>}
                </button>
            </div>

            <div className="bg-paper-hi rounded-xl shadow-sm border border-rule overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-paper-2 text-ink">
                        <tr>
                            <th className="p-4 border-b border-rule font-semibold w-24">Mã đơn</th>
                            <th className="p-4 border-b border-rule font-semibold">Khách hàng</th>
                            <th className="p-4 border-b border-rule font-semibold">Ngày đặt</th>
                            <th className="p-4 border-b border-rule font-semibold">Tổng tiền</th>
                            <th className="p-4 border-b border-rule font-semibold">Trạng thái</th>
                            <th className="p-4 border-b border-rule font-semibold text-center w-64">Thao tác</th>
                        </tr>
                    </thead>
                    <tbody>
                        {isLoading ? (
                            <tr>
                                <td colSpan={6} className="p-8 text-center text-ink-3">Đang tải...</td>
                            </tr>
                        ) : filteredOrders.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="p-8 text-center text-ink-3">
                                    <div className="flex flex-col items-center justify-center py-10">
                                        <Truck className="w-12 h-12 text-ink-3 mx-auto mb-4 opacity-50" />
                                        Không có đơn hàng nào trong danh sách này.
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            filteredOrders.map(order => {
                                const st = TRANG_THAI_LABEL[order.TrangThai] || { label: order.TrangThai, color: "text-gray-800", bg: "bg-gray-100", border: "border-gray-200" };
                                return (
                                <tr key={order.MaDH} className="hover:bg-paper-hi transition-colors border-b border-rule last:border-0">
                                    <td className="p-4 font-semibold text-ink">#{order.MaDH}</td>
                                    <td className="p-4 text-ink">{order.TenKhachHang || "Khách vãng lai"}</td>
                                    <td className="p-4 text-ink">{new Date(order.NgayDat).toLocaleString("vi-VN")}</td>
                                    <td className="p-4 font-bold text-ink">{order.TongTien.toLocaleString("vi-VN")} ₫</td>
                                    <td className="p-4">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-none text-xs font-medium ${st.bg} ${st.color} border ${st.border}`}>
                                            {st.label}
                                        </span>
                                    </td>
                                    <td className="p-4">
                                        {selectedOrder === order.MaDH ? (
                                            <div className="flex flex-col gap-2 bg-paper-2 p-3 rounded-lg border border-rule">
                                                <div className="text-xs text-ink">
                                                    Đơn vị: <strong>Grab</strong>
                                                </div>
                                                <input
                                                    type="text"
                                                    placeholder="Nhập mã vận đơn..."
                                                    value={maVanDon}
                                                    onChange={e => setMaVanDon(e.target.value)}
                                                    className="w-full p-2 rounded-md border border-signal text-sm focus:outline-none focus:ring-1 focus:ring-focus"
                                                />
                                                <div className="flex gap-2 mt-1">
                                                    <button
                                                        onClick={() => setSelectedOrder(null)}
                                                        className="flex-1 py-1.5 text-xs font-semibold rounded-md bg-paper-hi border border-signal text-ink hover:bg-paper-2"
                                                    >
                                                        Hủy
                                                    </button>
                                                    <button
                                                        onClick={() => handleAssignShipping(order.MaDH)}
                                                        disabled={submitting}
                                                        className="flex-1 py-1.5 text-xs font-semibold rounded-md text-white bg-signal hover:bg-signal disabled:opacity-50"
                                                    >
                                                        {submitting ? "Lưu..." : "Xác nhận"}
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="flex gap-2 justify-center">
                                                {activeTab === "DangGiao" && order.TrangThai === "DangXuLy" && (
                                                    <button
                                                        onClick={() => {
                                                            setSelectedOrder(order.MaDH);
                                                            setMaVanDon(`GRAB${Date.now()}`);
                                                        }}
                                                        className="flex items-center justify-center px-3 py-2 text-xs font-semibold text-ink bg-paper-3 rounded-lg hover:bg-paper-3 transition-colors whitespace-nowrap"
                                                    >
                                                        Đi đơn
                                                    </button>
                                                )}
                                                {activeTab === "DangGiao" && order.TrangThai === "DangGiao" && (
                                                    <span className="text-ink-3 text-xs font-medium">Chờ khách xác nhận</span>
                                                )}
                                                {activeTab === "DaGiao" && (
                                                    <button
                                                        onClick={() => handleCompleteOrder(order.MaDH)}
                                                        className="flex items-center justify-center px-3 py-2 text-xs font-semibold text-white bg-[#4CAF50] rounded-lg hover:bg-[#43A047] transition-colors whitespace-nowrap"
                                                    >
                                                        Hoàn tất
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            )})
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
