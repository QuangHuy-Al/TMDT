"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { StoreHeader } from "@/components/StoreHeader";
import { StoreFooter } from "@/components/StoreFooter";
import { useCart } from "@/context/CartContext";
import { apiRequest, ApiClientError, clearCsrfCache, trackEvent } from "@/lib/api";
import {
  errorMessage, formatCalendarDay, formatVietnamDateTime, paymentStatusHref,
} from "@/lib/checkout-api";
import type { ApiAccount, ApiAddon, ApiAddress, ApiCheckoutView, ApiPlan } from "@/lib/checkout-api";
import { formatCycle, formatVnd, generateIdempotencyKey } from "@/lib/format";

const fields = "min-h-11 w-full rounded-xl border border-[#D1CBC4] bg-white px-3 text-sm";
const panel = "rounded-2xl border border-[#E5E0D8] bg-white p-5 sm:p-6";
const action = "inline-flex min-h-11 items-center justify-center rounded-xl bg-[#6F3B24] px-4 text-sm font-semibold text-white hover:bg-[#552B19] disabled:cursor-not-allowed disabled:opacity-50";
const secondary = "inline-flex min-h-11 items-center justify-center rounded-xl border border-[#6F3B24] px-4 text-sm font-semibold text-[#552B19] disabled:opacity-50";

interface CheckoutOptions {
  user: ApiAccount;
  addresses: ApiAddress[];
  plans: ApiPlan[];
  addons: ApiAddon[];
  checkout: ApiCheckoutView | null;
}

function pointerKey(userId: string) {
  return `d1_server_checkout_${userId}`;
}

async function loadCheckout(user: ApiAccount): Promise<CheckoutOptions> {
  const [addresses, plans, addons] = await Promise.all([
    apiRequest<{ items: ApiAddress[] }>("/api/v1/addresses"),
    apiRequest<ApiPlan[]>("/api/v1/plans"),
    apiRequest<ApiAddon[]>("/api/v1/addons"),
  ]);
  const saved = sessionStorage.getItem(pointerKey(user.id));
  let checkout = null;
  if (saved) {
    try {
      checkout = await apiRequest<ApiCheckoutView>(`/api/v1/checkouts/${encodeURIComponent(saved)}`);
    } catch (error) {
      if (!(error instanceof ApiClientError && error.status === 404)) throw error;
      sessionStorage.removeItem(pointerKey(user.id));
    }
  }
  return { user, addresses: addresses.items, plans, addons, checkout };
}

export function ApiCheckout() {
  const { cart } = useCart();
  const [ready, setReady] = useState(false);
  const [data, setData] = useState<CheckoutOptions | null>(null);
  const [reload, setReload] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [addressId, setAddressId] = useState("");
  const [addingAddress, setAddingAddress] = useState(false);
  const [consent, setConsent] = useState(false);
  const [newPurchase, setNewPurchase] = useState(false);
  const [now, setNow] = useState<number | null>(null);
  const checkoutRequest = useRef<{ payload: string; key: string } | null>(null);
  const paymentRequest = useRef<{ checkoutId: string; key: string } | null>(null);

  useEffect(() => {
    void trackEvent("begin_checkout", { planSlug: cart.planSlug });
  }, [cart.planSlug]);

  useEffect(() => {
    let current = true;
    apiRequest<ApiAccount>("/api/v1/auth/me").then(loadCheckout).then(
      (result) => { if (current) setData(result); },
      (failure: unknown) => {
        if (current && !(failure instanceof ApiClientError && failure.status === 401)) {
          setError(errorMessage(failure));
        }
      },
    ).finally(() => { if (current) setReady(true); });
    return () => { current = false; };
  }, [reload]);

  const checkout = data?.checkout;
  useEffect(() => {
    if (checkout?.status !== "OPEN") return;
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [checkout?.checkoutId, checkout?.status]);

  const selectedAddress = data?.addresses.find((entry) => entry.addressId === addressId) ?? data?.addresses[0];
  const plan = data?.plans.find((entry) => entry.slug === cart.planSlug && entry.cycle === cart.cycle);
  const cartAddons = cart.addons.map((item) => ({
    quantity: item.quantity,
    item: data?.addons.find((addon) => addon.skuId === item.skuId || `sku-${addon.code.toLowerCase()}` === item.skuId),
  }));
  const secondsLeft = checkout && now !== null ? Math.max(0, Math.ceil((Date.parse(checkout.expiresAt) - now) / 1000)) : null;
  const expired = checkout?.status === "EXPIRED" || (checkout?.status === "OPEN" && secondsLeft === 0);
  const open = checkout?.status === "OPEN" && !expired;
  const complete = checkout?.status === "COMPLETED";
  const locked = checkout?.payment?.reviewState === "PENDING" || checkout?.payment?.attemptStatus === "VERIFYING"
    || (expired && checkout?.payment?.attemptStatus === "PENDING");
  const editable = !checkout || (expired && !locked) || newPurchase;
  const mayCreate = Boolean(plan && selectedAddress && consent && cartAddons.every((addon) => addon.item) && !busy);

  async function run(operation: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await operation();
    } catch (failure) {
      if (failure instanceof ApiClientError && failure.status === 401 && failure.code === "AUTH_REQUIRED") {
        setData(null);
        clearCsrfCache();
      }
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const credentials = { email: String(form.get("email")), password: String(form.get("password")) };
    void run(async () => {
      if (registering) {
        await apiRequest("/api/v1/auth/register", {
          method: "POST", body: { ...credentials, displayName: form.get("displayName") },
        });
      }
      const user = await apiRequest<ApiAccount>("/api/v1/auth/login", { method: "POST", body: credentials });
      clearCsrfCache();
      setData(await loadCheckout(user));
    });
  }

  function saveAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = Object.fromEntries(form);
    void run(async () => {
      const address = await apiRequest<ApiAddress>("/api/v1/addresses", { method: "POST", body });
      setData((current) => current && { ...current, addresses: [address, ...current.addresses] });
      setAddressId(address.addressId);
      setAddingAddress(false);
    });
  }

  function create() {
    if (!data || !selectedAddress || !plan || !mayCreate) return;
    const input = {
      planVersionId: plan.planVersionId,
      addressId: selectedAddress.addressId,
      consentToSimulatedRenewal: consent,
      preferences: { roastLevel: cart.roastLevel, brewMethod: cart.brewMethod },
      addons: cartAddons.map(({ item, quantity }) => ({ skuId: item!.skuId, quantity })),
      replacesCheckoutId: expired ? checkout?.checkoutId : undefined,
    };
    const payload = JSON.stringify(input);
    if (checkoutRequest.current?.payload !== payload) {
      checkoutRequest.current = { payload, key: generateIdempotencyKey() };
    }
    const key = checkoutRequest.current.key;
    void run(async () => {
      const updated = await apiRequest<ApiCheckoutView>("/api/v1/checkouts", {
        method: "POST", body: input, idempotent: true, idempotencyKey: key,
      });
      sessionStorage.setItem(pointerKey(data.user.id), updated.checkoutId);
      setNow(null);
      setNewPurchase(false);
      setData((current) => current && { ...current, checkout: updated });
    });
  }

  function pay() {
    if (!checkout || !open || secondsLeft === null || locked) return;
    if (paymentRequest.current?.checkoutId !== checkout.checkoutId) {
      paymentRequest.current = { checkoutId: checkout.checkoutId, key: generateIdempotencyKey() };
    }
    const key = paymentRequest.current.key;
    void run(async () => {
      const payment = await apiRequest<{ redirectUrl: string }>(`/api/v1/checkouts/${checkout.checkoutId}/payments/vnpay`, {
        method: "POST", idempotent: true, idempotencyKey: key,
      });
      const url = new URL(payment.redirectUrl);
      const sandbox = url.protocol === "https:" && url.hostname === "sandbox.vnpayment.vn";
      const localGateway = url.protocol === "http:" && ["127.0.0.1", "localhost"].includes(url.hostname)
        && ["127.0.0.1", "localhost"].includes(window.location.hostname);
      if ((!sandbox && !localGateway) || url.username || url.password) throw new Error("Invalid payment redirect");
      window.location.assign(url);
    });
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      <StoreHeader />
      <main className="mx-auto max-w-4xl space-y-5 px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold">Thanh toán hộp đầu</h1>
        {error && <p role="alert" className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">{error}</p>}

        {!ready && <p role="status">Đang tải phiên checkout…</p>}
        {ready && !data && (
          <form onSubmit={authenticate} className={`${panel} max-w-md space-y-4`}>
            <h2 className="font-bold">{registering ? "Tạo tài khoản" : "Đăng nhập để mua hộp đầu"}</h2>
            {registering && <label className="block text-sm">Tên hiển thị<input className={fields} name="displayName" required maxLength={80} /></label>}
            <label className="block text-sm">Email<input className={fields} name="email" type="email" autoComplete="email" maxLength={254} required /></label>
            <label className="block text-sm">Mật khẩu<input className={fields} name="password" type="password"
              autoComplete={registering ? "new-password" : "current-password"} minLength={registering ? 8 : undefined} maxLength={72} required /></label>
            <div className="flex flex-wrap gap-3">
              <button className={action} type="submit" disabled={busy}>{registering ? "Tạo tài khoản và tiếp tục" : "Đăng nhập và tiếp tục"}</button>
              <button className={secondary} type="button" disabled={busy} onClick={() => setRegistering((value) => !value)}>
                {registering ? "Tôi đã có tài khoản" : "Đăng ký"}
              </button>
            </div>
            {error && <button type="button" className="text-sm font-semibold underline" onClick={() => {
              setError("");
              setReady(false);
              setReload((count) => count + 1);
            }}>Kiểm tra lại kết nối</button>}
          </form>
        )}

        {data && <>
          <p className="text-sm text-[#57504B]">{data.user.displayName} · {data.user.email}</p>
          {editable && <section className={`${panel} space-y-4`} aria-label="Thông tin checkout">
            <h2 className="font-bold">Địa chỉ và lựa chọn gói</h2>
            {expired && <p role="status" className="text-sm text-[#991B1B]">Phiên giữ hàng đã hết hạn. Tạo phiên mới để kiểm tra lại giá, tồn kho và ưu đãi.</p>}
            {plan ? <p className="text-sm">{plan.name} · {formatCycle(plan.cycle)} · {formatVnd(plan.recurringPriceVnd)} / kỳ</p>
              : <p className="text-sm text-[#991B1B]">Gói và chu kỳ này chưa mở bán. <Link href="/gio-hang" className="underline">Về giỏ hàng</Link></p>}
            {cartAddons.some(({ item }) => !item) && <p className="text-sm text-[#991B1B]">Có phụ kiện đã ngừng bán. <Link href="/gio-hang" className="underline">Sửa giỏ hàng</Link></p>}
            {data.addresses.length > 0 && <label className="block text-sm">Địa chỉ giao hàng
              <select className={fields} value={selectedAddress?.addressId} onChange={(event) => setAddressId(event.target.value)}>
                {data.addresses.map((address) => <option key={address.addressId} value={address.addressId}>
                  {address.addressLine} · {formatVnd(address.shippingVnd)}
                </option>)}
              </select>
            </label>}
            {!addingAddress && <button type="button" className={secondary} onClick={() => setAddingAddress(true)}>Thêm địa chỉ</button>}
            {addingAddress && <form onSubmit={saveAddress} className="space-y-3 rounded-xl bg-[#FAF7F2] p-4">
              <label className="block text-sm">Người nhận<input className={fields} name="recipientName" maxLength={80} required /></label>
              <label className="block text-sm">Số điện thoại<input className={fields} name="phone" type="tel" maxLength={24} required /></label>
              <label className="block text-sm">Địa chỉ đầy đủ<input className={fields} name="addressLine" maxLength={240} required /></label>
              <div className="flex flex-wrap gap-2">
                <button className={action} type="submit" disabled={busy}>Kiểm tra vùng và lưu địa chỉ</button>
                <button className={secondary} type="button" disabled={busy} onClick={() => setAddingAddress(false)}>Quay lại</button>
              </div>
            </form>}
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="h-5 w-5 accent-[#6F3B24]" />
              Tôi đồng ý liên kết phương thức thanh toán định kỳ mô phỏng.
            </label>
            <button type="button" className={action} disabled={!mayCreate || addingAddress} onClick={create}>
              {expired ? "Tạo phiên mới" : "Kiểm tra giá và giữ hàng"}
            </button>
          </section>}

          {checkout && !newPurchase && <section className={`${panel} space-y-4`} aria-label="Báo giá checkout">
            <h2 className="font-bold">Báo giá hộp đầu</h2>
            {open && <p className="text-sm tabular-nums">
              Giữ hàng đến {formatVietnamDateTime(checkout.expiresAt)}
              {secondsLeft !== null && ` · Còn lại ${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`}
            </p>}
            <dl className="space-y-2 text-sm tabular-nums">
              {([
                ["Tiền hộp", checkout.price.boxVnd], ["Phụ kiện", checkout.price.addonsVnd],
                ["Phí giao", checkout.price.shippingVnd], ["Giảm hộp đầu", -checkout.price.discountVnd],
                ["Tổng hôm nay", checkout.price.totalVnd],
              ] as const).map(([label, amount]) => <div className="flex justify-between gap-3" key={label}>
                <dt>{label}</dt><dd className="font-semibold">{formatVnd(amount)}</dd>
              </div>)}
            </dl>
            {checkout.price.promotionReason === "ALREADY_USED" && <p className="text-sm text-[#92400E]">Tài khoản đã dùng ưu đãi 50% hộp đầu.</p>}
            <p className="text-sm">Giao hộp đầu dự kiến {formatCalendarDay(checkout.schedule.firstDeliveryOn)}.
              Thu kỳ sau lúc {formatVietnamDateTime(checkout.schedule.nextCutoffAt)}, giao {formatCalendarDay(checkout.schedule.nextDeliveryOn)}.</p>
            <p className="text-sm">Từ kỳ sau {formatVnd(checkout.price.recurringBoxVnd + checkout.price.shippingVnd)} / kỳ ({formatCycle(checkout.cycle)}).</p>
            {locked && <p role="status" className="text-sm text-[#92400E]">Giao dịch trước đang xác minh hoặc chờ đối soát.</p>}
            {(locked || complete) && checkout.payment && <Link className={secondary} href={paymentStatusHref(checkout.payment.txnRef)}>Xem kết quả giao dịch</Link>}
            {complete && <button className={secondary} type="button" onClick={() => {
              checkoutRequest.current = null;
              setConsent(false);
              setNewPurchase(true);
            }}>Mua hộp khác</button>}
            {open && !locked && <button type="button" className={action} disabled={busy || secondsLeft === null} onClick={pay}>
              Thanh toán qua VNPAY Sandbox · {formatVnd(checkout.price.totalVnd)}
            </button>}
          </section>}
        </>}
      </main>
      <StoreFooter />
    </div>
  );
}
