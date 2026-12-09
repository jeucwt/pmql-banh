"use client";

import { use, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "../../navbar";
import { Footer } from "../../footer/footer";
import { getChiTietBanh, Banh } from "@/lib/api/banh";
import { useCart } from "@/lib/CartContext";


export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [product, setProduct] = useState<Banh | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState<number | null>(null);
  const [ordering, setOrdering] = useState(false);
  const router = useRouter();
  const { addToCart } = useCart();

  useEffect(() => {
    getChiTietBanh(id)
      .then((data) => setProduct(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div style={{ backgroundColor: "var(--color-paper-2)" }} className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 w-full flex items-center justify-center">
          <p className="text-center py-20" style={{ color: "var(--color-ink-3)" }}>
            Đang tải...
          </p>
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div style={{ backgroundColor: "var(--color-paper-hi)" }} className="min-h-screen flex flex-col">
        <Navbar />
        <main className="max-w-4xl mx-auto px-6 py-20 text-center flex-1 w-full">
          <p style={{ color: "var(--color-ink-2)" }} className="text-xl font-semibold">
            Không tìm thấy sản phẩm.
          </p>
          <Link href="/" style={{ color: "var(--color-ink-3)" }} className="mt-4 inline-block underline">
            ← Quay về trang chủ
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  function handleAddToCart() {
    if (!selectedSize) {
      alert("Vui lòng chọn size trước khi thêm vào giỏ hàng");
      return;
    }
    const size = product!.sizes.find((s) => s.MaSize === selectedSize)!;
    addToCart(
      { maBanh: product!.MaBanh, tenBanh: product!.TenBanh, maSize: size.MaSize, kichThuoc: size.KichThuoc, giaTien: size.GiaTien },
      quantity
    );
    alert("Đã thêm vào giỏ hàng");
  }

  const giaHienThi = product.sizes?.length > 0
    ? Math.min(...product.sizes.map((s) => s.GiaTien))
    : 0;

  async function handleOrder() {
    if (!selectedSize) {
      alert("Vui lòng chọn size trước khi đặt hàng");
      return;
    }
    const token = localStorage.getItem("tiem_banh_token");
    if (!token) {
      router.push("/login");
      return;
    }

    const size = product!.sizes.find((s) => s.MaSize === selectedSize)!;
    sessionStorage.setItem("checkout_items", JSON.stringify([{
      maBanh: product!.MaBanh,
      tenBanh: product!.TenBanh,
      maSize: size.MaSize,
      kichThuoc: size.KichThuoc,
      giaTien: size.GiaTien,
      soLuong: quantity
    }]));
    sessionStorage.setItem("is_cart_checkout", "false");
    router.push("/checkout");
  }
  return (
    <div style={{ backgroundColor: "var(--color-paper-hi)" }} className="min-h-screen flex flex-col">
      <Navbar />

      <main className="max-w-5xl mx-auto px-6 py-8 flex-1 w-full">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm mb-6" style={{ color: "var(--color-ink-3)" }}>
          <Link href="/" className="hover:underline">
            Trang chủ
          </Link>
          <span>›</span>
          <span style={{ color: "var(--color-ink-2)" }} className="font-semibold">
            {product.TenBanh}
          </span>
        </nav>

        {/* Product layout */}
        <div className="flex flex-col md:flex-row gap-10">
          {/* Image */}
          <div
            className="md:w-1/2 rounded-2xl overflow-hidden flex items-center justify-center relative"
            style={{ backgroundColor: "var(--color-paper-2)", minHeight: "360px" }}
          >
            {product.HinhAnh ? (
              <img
                src={`http://localhost:3001${product.HinhAnh}`}
                alt={product.TenBanh}
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center gap-3 opacity-40 z-10">
                <svg
                  width="80"
                  height="80"
                  viewBox="0 0 80 80"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <rect width="80" height="80" rx="16" fill="var(--color-paper-3)" />
                  <path
                    d="M20 55 L30 40 L40 48 L52 30 L60 55 Z"
                    fill="var(--color-ink-3)"
                  />
                  <circle cx="28" cy="30" r="6" fill="var(--color-ink-3)" />
                </svg>
                <span style={{ color: "var(--color-ink-2)", fontSize: 13 }}>
                  Hình ảnh sản phẩm
                </span>
              </div>
            )}
          </div>

          {/* Info */}
          <div className="md:w-1/2 flex flex-col justify-between">
            {/* Title */}
            <div>
              <h1
                className="text-4xl md:text-5xl mb-3"
                style={{ color: "var(--color-ink)" }}
              >
                {product.TenBanh}
              </h1>
              <span
                className="inline-block text-xs px-3 py-0.5 rounded-none mb-4"
                style={{ backgroundColor: "var(--color-paper-3)", color: "var(--color-ink-2)" }}
              >
                {product.TenLoai}
              </span>
              <span
                className="inline-block text-xs px-3 py-0.5 rounded-none mb-4 ml-2"
                style={{ backgroundColor: product.SoLuong > 0 ? "#e6f4ea" : "#fce8e6", color: product.SoLuong > 0 ? "#137333" : "#c5221f" }}
              >
                {product.SoLuong > 0 ? `Còn hàng (${product.SoLuong})` : "Hết hàng"}
              </span>

              {/* Size + Price */}
              <div className="mb-4">
                <p className="text-sm font-medium mb-2" style={{ color: "var(--color-ink-2)" }}>
                  Chọn size:
                </p>
                <div className="flex gap-2 flex-wrap">
                  {product.sizes?.map((s) => (
                    <button
                      key={s.MaSize}
                      onClick={() => setSelectedSize(s.MaSize)}
                      className="px-4 py-2 rounded-lg text-sm font-semibold border-2 transition-all"
                      style={{
                        borderColor: selectedSize === s.MaSize ? "var(--color-signal)" : "var(--color-rule)",
                        backgroundColor: selectedSize === s.MaSize ? "var(--color-signal)" : "transparent",
                        color: selectedSize === s.MaSize ? "var(--color-signal-ink)" : "var(--color-ink-2)",
                      }}
                    >
                      {s.KichThuoc} — {s.GiaTien.toLocaleString("vi-VN")} ₫
                    </button>
                  ))}
                </div>
              </div>

              {/* Description */}
              <p className="text-sm mb-4 leading-relaxed" style={{ color: "var(--color-ink-2)" }}>
                {product.MoTa}
              </p>

              {/* Quantity */}
              <div className="flex items-center gap-3 mb-6">
                <span className="text-sm font-medium" style={{ color: "var(--color-ink-2)" }}>
                  Số lượng:
                </span>
                <div className="flex items-center border rounded-lg overflow-hidden" style={{ borderColor: "var(--color-rule)" }}>
                  <button
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="px-3 py-1.5 text-lg font-bold"
                    style={{ backgroundColor: "var(--color-paper-3)", color: "var(--color-ink-2)" }}
                  >−</button>
                  <span className="px-5 py-1.5 text-sm font-semibold" style={{ color: "var(--color-ink-2)" }}>
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity((q) => q + 1)}
                    className="px-3 py-1.5 text-lg font-bold"
                    style={{ backgroundColor: "var(--color-paper-3)", color: "var(--color-ink-2)" }}
                  >+</button>
                </div>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleOrder}
                disabled={ordering}
                className="flex-1 py-3 rounded-xl font-semibold text-sm transition-opacity hover:opacity-85 active:scale-95 disabled:opacity-50"
                style={{ backgroundColor: "var(--color-signal)", color: "var(--color-signal-ink)" }}
              >
                {ordering ? "Đang đặt..." : "🛒 Mua ngay"}
              </button>
              <button
                onClick={handleAddToCart}
                className="flex-1 py-3 rounded-xl font-semibold text-sm border-2 transition-opacity hover:opacity-85 active:scale-95"
                style={{ borderColor: "var(--color-ink)", color: "var(--color-ink-2)", backgroundColor: "transparent" }}
              >
                Thêm vào giỏ hàng
              </button>
            </div>

          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
