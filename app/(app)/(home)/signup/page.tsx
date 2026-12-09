"use client";

import { useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { useRouter } from "next/navigation";

export default function SignUpPage() {
  const { signup } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }
    setLoading(true);
    const res = await signup(name, email, password);
    setLoading(false);
    if (res.ok) router.push("/");
    else setError(res.error ?? "Đăng ký thất bại.");
  }

  return (
    <div className="min-h-screen flex flex-col bg-paper-2">
      {/* Navbar */}
      <div className="flex justify-start w-full py-4 px-6">
        <div className="gap-4 flex items-center">
          <a href="/" className="cursor-pointer" style={{ fontSize: 28, color: "var(--color-ink)", fontFamily: "var(--font-display)", fontWeight: 400, textDecoration: "none" }}>Jeucwt's Bakery</a>
        </div>
        <a
          href="/login"
          className="ml-auto"
          style={{ fontSize: 20, color: "var(--color-ink)", fontWeight: 700, textDecoration: "none" }}
        >
          Đăng nhập →
        </a>
      </div>

      {/* Form */}
      <div className="min-h-screen flex items-center justify-center bg-paper-2">
        <div className="bg-paper-hi p-8 rounded-md shadow-md w-full max-w-md max-h-fit flex flex-col">
          <h1 className="text-4xl text-center mb-6" style={{ color: "var(--color-ink)" }}>
            Đăng ký
          </h1>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {error && <p style={{ color: "#c0392b", fontSize: 14, textAlign: "center" }}>{error}</p>}
            <div className="bg-paper-hi rounded-md px-4 py-2 mb-4 flex flex-col gap-3">

              <div className="flex flex-col gap-1">
                <p className="text-bold text-md">Họ và tên</p>
                <input
                  className="border border-rule bg-paper-hi rounded-none px-3 py-2 outline-none focus:border-signal focus:ring-2 focus:ring-focus/30"
                  type="text"
                  placeholder="Điền tên của bạn vào đây"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="flex flex-col gap-1">
                <p className="text-bold text-md">Email</p>
                <input
                  className="border border-rule bg-paper-hi rounded-none px-3 py-2 outline-none focus:border-signal focus:ring-2 focus:ring-focus/30"
                  type="email"
                  placeholder="Example@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="flex flex-col gap-1">
                <p className="text-bold text-md">Mật khẩu</p>
                <input
                  className="border border-rule bg-paper-hi rounded-none px-3 py-2 outline-none focus:border-signal focus:ring-2 focus:ring-focus/30"
                  type="password"
                  placeholder="********"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <div className="flex flex-col gap-1">
                <p className="text-bold text-md">Xác nhận mật khẩu</p>
                <input
                  className="border border-rule bg-paper-hi rounded-none px-3 py-2 outline-none focus:border-signal focus:ring-2 focus:ring-focus/30"
                  type="password"
                  placeholder="********"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>

              <button
                className="text-md font-medium rounded-none px-4 py-3 bg-signal text-signal-ink w-full hover:bg-signal-deep transition-colors disabled:opacity-60"
                type="submit"
                disabled={loading}
              >
                {loading ? <span>Đang xử lý...</span> : "Đăng ký"}
              </button>

            </div>
          </form>

          {/* Redirect to login */}
          <p className="text-center text-sm mt-2" style={{ color: "#888" }}>
            Đã có tài khoản?{" "}
            <a href="/login" style={{ color: "var(--color-ink)", fontWeight: 700, textDecoration: "none" }}>
              Đăng nhập ngay !
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}