"use client";

import { useState, useEffect } from "react";
import { useRouteGuard } from "@/lib/useRouteGuard";
import Navbar from "../../navbar";
import { Footer } from "../../footer/footer";
import Link from "next/link";
import { Truck } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

interface DonHang {
    MaDH: number;
    NgayDat: string;
    TongTien: number;
    TrangThai: string;
    TenKhachHang: string | null;
}

interface DVVC {
    MaDVVC: number;
    TenDVVC: string;
}

export default function CashierOrdersPage() {
    const { loading } = useRouteGuard("cashier");
    const [orders, setOrders] = useState<DonHang[]>([]);
    const [dvvcs, setDvvcs] = useState<DVVC[]>([]);
    const [isLoading, setIsLoading] = useState(true);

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

    if (loading) return null;

    return (
        <div style={{ backgroundColor: "var(--color-paper-hi)" }} className="min-h-screen">
            <Navbar />
            <main className="max-w-5xl mx-auto px-6 py-8">
                <div className="flex items-center gap-3 mb-6">
                    <Link href="/cashier" className="text-sm hover:underline" style={{ color: "var(--color-ink-3)" }}>Thu ngân</Link>
                    <span style={{ color: "var(--color-ink-3)" }}>›</span>
                    <span className="text-sm font-semibold" style={{ color: "var(--color-ink-2)" }}>Giao hàng</span>
                </div>

                <h1 className="text-2xl font-bold mb-6" style={{ color: "var(--color-ink-2)" }}>Quản lý giao hàng</h1>

                {isLoading ? (
                    <p className="text-center text-ink-3 py-10">Đang tải...</p>
                ) : orders.length === 0 ? (
                    <div className="text-center py-20">
                        <Truck className="w-12 h-12 text-ink-3 mx-auto mb-4 opacity-50" />
                        <p className="text-ink-3">Không có đơn hàng nào cần giao lúc này.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {orders.map(order => (
                            <div key={order.MaDH} className="bg-paper-hi rounded-2xl p-5 shadow-sm border border-rule">
                                <div className="flex justify-between items-start mb-4">
                                    <div>
                                        <p className="font-bold text-lg" style={{ color: "var(--color-ink-2)" }}>Đơn #{order.MaDH}</p>
                                        <p className="text-sm mt-1" style={{ color: "var(--color-ink-3)" }}>Khách: {order.TenKhachHang || "Khách hàng"}</p>
                                        <p className="text-sm" style={{ color: "var(--color-ink-3)" }}>Tổng tiền: {order.TongTien.toLocaleString("vi-VN")} ₫</p>
                                        <p className="text-xs mt-1" style={{ color: "var(--color-ink-3)" }}>{new Date(order.NgayDat).toLocaleString("vi-VN")}</p>
                                    </div>
                                    <span className="px-3 py-1 bg-orange-100 text-orange-700 rounded-none text-xs font-semibold">
                                        Đang xử lý
                                    </span>
                                </div>

                                {selectedOrder === order.MaDH ? (
                                    <div className="mt-4 p-4 bg-paper-hi rounded-xl border border-rule">
                                        <p className="text-sm font-semibold mb-3" style={{ color: "var(--color-ink-2)" }}>Nhập thông tin giao hàng</p>
                                        <div className="w-full mb-3 p-2.5 rounded-lg border border-rule bg-gray-100 text-sm" style={{ color: "var(--color-ink-2)" }}>
                                            Đơn vị: <strong>Grab</strong>
                                        </div>
                                        <input
                                            type="text"
                                            placeholder="Mã vận đơn..."
                                            value={maVanDon}
                                            onChange={e => setMaVanDon(e.target.value)}
                                            className="w-full mb-4 p-2.5 rounded-lg border border-rule bg-paper-hi text-sm focus:outline-none focus:ring-1 focus:ring-focus"
                                            style={{ color: "var(--color-ink-2)" }}
                                        />
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => setSelectedOrder(null)}
                                                className="flex-1 py-2 text-sm font-semibold rounded-lg bg-gray-200 text-gray-700 hover:bg-gray-300"
                                            >
                                                Hủy
                                            </button>
                                            <button
                                                onClick={() => handleAssignShipping(order.MaDH)}
                                                disabled={submitting}
                                                className="flex-1 py-2 text-sm font-semibold rounded-lg text-white hover:opacity-90 disabled:opacity-50"
                                                style={{ backgroundColor: "var(--color-signal)" }}
                                            >
                                                {submitting ? "Đang lưu..." : "Xác nhận"}
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex gap-2 mt-2">
                                        <button
                                            onClick={() => {
                                                setSelectedOrder(order.MaDH);
                                                setMaVanDon(`GRAB${Date.now()}`);
                                            }}
                                            className="flex-1 py-2.5 rounded-xl font-semibold text-sm transition-all"
                                            style={{ backgroundColor: "var(--color-paper-2)", color: "var(--color-ink-2)" }}
                                        >
                                            Xác nhận đi đơn
                                        </button>
                                        <button
                                            onClick={() => handleCompleteOrder(order.MaDH)}
                                            className="flex-1 py-2.5 rounded-xl font-semibold text-sm transition-all bg-green-500 text-white hover:bg-green-600"
                                        >
                                            Hoàn tất
                                        </button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </main>
            <Footer />
        </div>
    );
}
