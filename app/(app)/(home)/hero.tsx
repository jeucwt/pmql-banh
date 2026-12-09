import Link from "next/link";
import { Truck, Clock } from "lucide-react";

export function Hero() {
    return (
        <section
            style={{ backgroundColor: "var(--color-paper-2)" }}
            className="rounded-2xl mx-6 mt-6 px-8 py-14 md:py-20 flex items-end justify-between flex-wrap gap-10"
        >
            <div className="max-w-2xl">
                <p className="text-sm font-medium mb-2" style={{ color: "var(--color-ink-3)" }}>
                    Jeucwt&apos;s Bakery
                </p>
                <h1 className="text-5xl md:text-6xl mb-5 leading-[1.02]" style={{ color: "var(--color-ink-2)" }}>
                    Bánh tươi mỗi sáng, giao tận tay bạn
                </h1>
                <p className="text-lg mb-8 leading-relaxed max-w-md" style={{ color: "var(--color-ink-2)" }}>
                    Đặt bánh online chỉ trong vài bước, theo dõi đơn hàng theo thời gian thực.
                </p>
                <div className="flex flex-wrap gap-3">
                    <Link
                        href="#products"
                        style={{ backgroundColor: "var(--color-signal)", color: "var(--color-signal-ink)" }}
                        className="px-6 py-3 rounded-xl text-sm font-medium hover:bg-signal-deep transition-colors"
                    >
                        Đặt bánh ngay
                    </Link>
                    <Link
                        href="/products"
                        style={{ borderColor: "var(--color-ink)", color: "var(--color-ink-2)" }}
                        className="px-6 py-3 rounded-xl text-sm font-medium border hover:bg-paper-hi transition-colors"
                    >
                        Xem thực đơn
                    </Link>
                    <Link
                        href="/about"
                        style={{ borderColor: "var(--color-ink)", color: "var(--color-ink-2)" }}
                        className="px-6 py-3 rounded-xl text-sm font-medium border hover:bg-paper-hi transition-colors"
                    >
                        Hiểu về chúng tôi
                    </Link>
                </div>
            </div>

            <div style={{ backgroundColor: "var(--color-paper-hi)" }} className="rounded-2xl p-5 flex gap-6">
                <div className="flex items-center gap-2">
                    <Truck className="size-5" style={{ color: "var(--color-ink-2)" }} />
                    <span className="text-xs font-medium" style={{ color: "var(--color-ink-2)" }}>Giao trong ngày</span>
                </div>
                <div className="flex items-center gap-2">
                    <Clock className="size-5" style={{ color: "var(--color-ink-2)" }} />
                    <span className="text-xs font-medium" style={{ color: "var(--color-ink-2)" }}>Làm mới mỗi sáng</span>
                </div>
            </div>
        </section>
    );
}