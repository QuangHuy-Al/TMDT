import type { MetadataRoute } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/danh-muc", "/goi/", "/san-pham/", "/trac-nghiem", "/tra-cuu-qr"],
        disallow: ["/admin/", "/checkout/", "/tai-khoan/", "/huy-nhan-thu"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
