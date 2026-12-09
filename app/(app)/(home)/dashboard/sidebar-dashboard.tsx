"use client";

import { useAuth } from "@/lib/AuthContext";
import Link from "next/link";
import { usePathname } from "next/navigation";

const DashBoardItems = [
    {
        label: "Doanh Thu",
        href: "/dashboard",
    },
    {
        label: "Quản lý sản phẩm",
        href: "/dashboard/cakes",
    },
    {
        label: "Quản lý kho nguyên liệu",
        href: "/dashboard/materials",
    },
    {
        label: "Quản lý hóa đơn",
        href: "/dashboard/bills",
    },
    {
        label: "Quản lý sản xuất",
        href: "/dashboard/sanxuat",
    },
    {
        label: "Quản lý nhập kho",
        href: "/dashboard/nhapkho",
    },
    {
        label: "Đơn chờ sản xuất",
        href: "/dashboard/don-cho-sx",
    },
    {
        label: "Quản lý giao hàng",
        href: "/dashboard/giao-hang",
    }
];

export default function SideBarDashBoard() {
    const { user } = useAuth();
    const pathname = usePathname();

    return (
        <aside className="h-full bg-paper-2 flex flex-col">

            {/* Name */}
            <div className="h-14 flex items-center px-5 gap-3 border-b-2 border-ink">
                <div className="flex items-center gap-2 text-base font-bold text-ink no-underline">
                    <a href="/" className="cursor-pointer" style={{ fontSize: 26, color: "var(--color-ink)", fontFamily: "var(--font-display)", fontWeight: 400, textDecoration: "none" }}>Jeucwt's Bakery</a>
                </div>
            </div>
            {/* Nav Links */}
            <nav className="flex-1 flex md:block py-2 md:py-4 overflow-x-auto md:overflow-x-visible md:overflow-y-auto">
                {DashBoardItems.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={
                                `block shrink-0 whitespace-nowrap px-5 py-3 text-ink no-underline border-b-2 md:border-b-0 md:border-l-2 transition-colors ${isActive ? "border-signal bg-paper font-semibold text-signal" : "border-transparent hover:bg-paper hover:border-rule"
                                }`
                            }

                        >
                            <span>{item.label}</span>
                        </Link>
                    );
                })}
            </nav>


        </aside>
    );
};

