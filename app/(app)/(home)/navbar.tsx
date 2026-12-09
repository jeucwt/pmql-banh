"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/AuthContext";
import { useCart } from "@/lib/CartContext";

interface NavbarItemProps {
  href: string;
  children: React.ReactNode;
  isActive?: boolean;
}

const NavbarItem = ({ href, children, isActive }: NavbarItemProps) => {
  return (
    <Button
      variant="outline"
      nativeButton={false}
      render={<Link href={href} />}
      className={cn(
        "bg-transparent hover:bg-transparent shadow-none border-0 border-b-2 border-transparent rounded-none px-3 text-base text-ink-2 hover:text-ink hover:border-signal transition-colors",
        isActive && "text-ink border-ink"
      )}
    >
      {children}
    </Button>
  );
};

export default function Navbar() {
  const { user } = useAuth();
  const { itemCount } = useCart();
  const pathname = usePathname();

  return (
    <nav className="h-20 w-full flex items-center border-b-2 border-ink justify-between font-medium bg-paper px-6">

      {/* Logo */}
      <Link href="/" className="flex items-center">
        <span className="font-display text-3xl font-normal tracking-[-0.01em] cursor-pointer text-ink">
          Jeucwt&apos;s Bakery
        </span>
      </Link>

      {/* Nav links (Căn giữa) */}
      <div className="items-center gap-2 hidden lg:flex">
        <NavbarItem href="/" isActive={pathname === "/"}>Trang chủ</NavbarItem>
        <NavbarItem href="/products" isActive={pathname === "/products"}>Sản phẩm</NavbarItem>
        <NavbarItem href="/about" isActive={pathname === "/about"}>Về chúng tôi</NavbarItem>

        {user?.role === "admin" && (
          <NavbarItem href="/dashboard" isActive={pathname === "/dashboard"}>Dashboard</NavbarItem>
        )}
        {(user?.role === "cashier" || user?.role === "admin") && (
          <NavbarItem href="/cashier" isActive={pathname === "/cashier"}>Bán hàng</NavbarItem>
        )}
      </div>

      {/* Auth + Cart (Bên phải) */}
      <div className="flex items-center gap-4">
        {user ? (
          // Nút User khi đã đăng nhập
          <Link
            href={user.role === "admin" ? "/dashboard" : user.role === "cashier" ? "/cashier" : "/customer"}
            className="flex items-center gap-2 px-4 py-2 rounded-none font-medium bg-signal text-signal-ink hover:bg-signal-deep transition-colors"
          >
            <span>👤</span>
            <span className="max-w-[120px] truncate">{user.name}</span>
          </Link>
        ) : (
          // Nút Login / Signup khi chưa đăng nhập
          <div className="hidden lg:flex items-center gap-2">
            <Button variant="ghost" nativeButton={false} render={<Link href="/login" />} className="text-lg">
              Đăng nhập
            </Button>
            <Button variant="default" nativeButton={false} render={<Link href="/signup" />} className="text-lg bg-signal text-white hover:bg-signal-deep hover:text-white rounded-none px-6">
              Đăng ký
            </Button>
          </div>
        )}

        {/* Giỏ hàng */}
        <Link href="/cart" className="relative text-2xl cursor-pointer text-ink-2 hover:opacity-75 transition-opacity">
          🛒
          {itemCount > 0 && (
            <span className="absolute -top-2 -right-2 text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center bg-red-600 text-white">
              {itemCount}
            </span>
          )}
        </Link>
      </div>
    </nav>
  );
}
