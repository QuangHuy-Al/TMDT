import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam-pro",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Roast & Leaf — Hộp thuê bao cà phê rang xay & trà định kỳ",
    template: "%s | Roast & Leaf",
  },
  description:
    "Hộp cà phê rang xay đặc sản và trà thủ công giao định kỳ mỗi 2 tuần hoặc 1 tháng. Ưu đãi giảm 50% hộp đầu tiên, tùy chỉnh khẩu vị linh hoạt.",
  openGraph: {
    type: "website",
    locale: "vi_VN",
    siteName: "Roast & Leaf",
    title: "Roast & Leaf — Hộp thuê bao cà phê rang xay & trà định kỳ",
    description:
      "Tùy chỉnh mức rang, cách pha hoặc dòng trà yêu thích. Giao tự động mỗi 2 tuần hoặc 1 tháng — giảm 50% hộp đầu tiên.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={beVietnamPro.variable}>
      <body className="min-h-screen antialiased">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
