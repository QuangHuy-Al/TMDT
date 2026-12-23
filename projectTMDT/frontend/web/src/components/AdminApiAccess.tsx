"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { apiRequest, ApiClientError, clearCsrfCache } from "@/lib/api";
import { errorMessage } from "@/lib/checkout-api";
import type { ApiAccount } from "@/lib/checkout-api";
import { useAdminData } from "@/lib/admin-api";

type Account = ApiAccount & { role: "CUSTOMER" | "ADMIN" };
export const adminPanel = "min-w-0 rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:p-5";
export const adminLink = "font-semibold text-[#6F3B24] underline underline-offset-2";
export const adminControl = "min-h-10 rounded-lg border border-[#D1D5DB] bg-white px-3 text-sm";

export function AdminApiAccess({ children }: { children: ReactNode }) {
  const session = useAdminData<Account>("/api/v1/auth/me");
  const [account, setAccount] = useState<Account>();
  const [loginError, setLoginError] = useState("");
  const [busy, setBusy] = useState(false);
  const current = account ?? session?.data;
  if (current?.role === "ADMIN") return children;
  if (!session && !account) return <p className={adminPanel} role="status">Đang kiểm tra phiên quản trị…</p>;
  const sessionError = session?.error;
  if (!current && sessionError && !(sessionError instanceof ApiClientError && sessionError.status === 401)) {
    return <p className={adminPanel} role="alert">{errorMessage(sessionError)}</p>;
  }

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setLoginError("");
    try {
      const result = await apiRequest<Account>("/api/v1/auth/login", { method: "POST",
        body: { email: data.get("email"), password: data.get("password") } });
      clearCsrfCache();
      setAccount(result);
    } catch (failure) {
      setLoginError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={login} className={`${adminPanel} max-w-md space-y-3`}>
      <h2 className="font-bold">Đăng nhập quản trị</h2>
      {current?.role === "CUSTOMER" && <p className="text-sm">Tài khoản hiện tại thiếu quyền quản trị.</p>}
      <label className="grid gap-1 text-sm">Email quản trị<input className={adminControl} name="email" type="email" required autoComplete="username" /></label>
      <label className="grid gap-1 text-sm">Mật khẩu<input className={adminControl} name="password" type="password" required autoComplete="current-password" /></label>
      {loginError && <p role="alert" className="text-sm text-[#991B1B]">{loginError}</p>}
      <button type="submit" disabled={busy} className="min-h-11 rounded-lg bg-[#6F3B24] px-4 text-sm font-semibold text-white disabled:opacity-50">
        {busy ? "Đang đăng nhập…" : "Đăng nhập quản trị"}
      </button>
    </form>
  );
}

export function ReportStatus({ response }: { response?: { error?: unknown } }) {
  if (!response) return <p className="text-sm" role="status">Đang tải dữ liệu…</p>;
  if (response.error) return <p className="text-sm text-[#991B1B]" role="alert">{errorMessage(response.error)}</p>;
  return null;
}
