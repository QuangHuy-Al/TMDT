import React from "react";
import Link from "next/link";

export function StoreFooter() {
  return (
    <footer className="mt-16 border-t border-[#E5E0D8] bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3 lg:px-8">
        <div>
          <p className="text-base font-bold text-[#6F3B24]">ROAST &amp; LEAF</p>
          <p className="mt-2 text-sm text-[#57504B]">
            Hộp thuê bao cà phê rang xay đặc sản &amp; trà thủ công giao định kỳ mỗi 2 tuần (14 ngày)
            hoặc mỗi tháng theo ngày neo.
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold text-[#1F1B18]">Khám phá &amp; Tra cứu</p>
          <ul className="mt-2 space-y-2 text-sm text-[#57504B]">
            <li>
              <Link href="/trac-nghiem" className="hover:text-[#6F3B24]">
                Trắc nghiệm khẩu vị
              </Link>
            </li>
            <li>
              <Link href="/danh-muc" className="hover:text-[#6F3B24]">
                Danh mục 60 SKU (30 Cà phê · 18 Trà · 12 Phụ kiện)
              </Link>
            </li>
            <li>
              <Link href="/tra-cuu-qr" className="hover:text-[#6F3B24]">
                Tra cứu chứng từ QR công khai
              </Link>
            </li>
            <li>
              <Link href="/huy-nhan-thu#token=demo-farm-story-token" className="hover:text-[#6F3B24]">
                Hủy nhận thư nông trại (không cần đăng nhập)
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-[#1F1B18]">Chính sách giao &amp; chốt kỳ</p>
          <ul className="mt-2 space-y-1.5 text-sm text-[#57504B]">
            <li>Vùng A (0–5 km): 20.000 đ · Vùng B (&gt;5–10 km): 35.000 đ</li>
            <li>Chốt kỳ lúc 09:00 (UTC+7), trước ngày giao dự kiến 2 ngày</li>
            <li>Tạm dừng tối đa 60 ngày · Đổi gói cho kỳ chưa chốt</li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
