"use client";

import { useAuth } from "@/lib/AuthContext";
import { usePathname, useRouter } from "next/navigation";

const ROLE_LABELS: Record<string, string> = {
    admin: "Quản trị viên",

    cashier: "Thu ngân",
};

const PAGE_TITLES: Record<string, string> = {
    "/dashboard": "Doanh Thu",
    "/dashboard/cakes": "Quản lí sản phẩm",
    "/dashboard/materials": "Quản lí kho nguyên liệu",
    "/dashboard/bills": "Quản lí hóa đơn",
    "/dashboard/sanxuat": "Quản lí sản xuất",
    "/dashboard/nhapkho": "Quản lí nhập kho",
    "/dashboard/don-cho-sx": "Đơn chờ sản xuất",
};

export const NavbarDashBoard = () => {
    const { user, logout } = useAuth();
    const pathname = usePathname();
    const title = PAGE_TITLES[pathname] ?? "Dashboard";

    return (
        <nav className="min-h-14 bg-paper flex flex-wrap items-center justify-between gap-2 px-6 py-2 border-b-2 border-ink" >

            <h1 className="text-ink font-semibold text-xl">{title}</h1>

            <div className="flex items-center gap-2">
                {user ? (
                    <>
                        <div className="flex items-center gap-2 bg-ink/10 border border-ink/20 rounded-none px-3 py-1">
                            <div className="w-7 h-7 rounded-full bg-paper-hi flex items-center justify-center text-md font-bold text-black">{user.name[0]}</div>
                            <div>
                                <div className="text-md font-bold text-black leading-tight">{user.name}</div>
                                <div className="text-xs font-bold text-black leading-tight">{ROLE_LABELS[user.role]}</div>
                            </div>
                        </div>
                        <button className="text-md font-bold text-ink bg-ink/10 border border-ink/20 rounded-none px-3 py-1.5 cursor-pointer hover:bg-ink/20 transition-colors " onClick={logout}>Đăng xuất</button>
                    </>
                ) : (
                    <>
                        <a href="/login" className="text-md font-bold text-ink bg-ink/10 border-[1.5px] border-ink/25 rounded-md px-4 py-1.5 no-underline hover:bg-ink/20 transition-colors">Đăng nhập</a>
                        <a href="/signup" className="text-md font-bold text-ink bg-ink/10 border border-ink/20 rounded-md px-4 py-1.5 no-underline hover:bg-ink/20 transition-colors">Đăng ký</a>
                    </>
                )}
            </div>

        </nav>
    );
};