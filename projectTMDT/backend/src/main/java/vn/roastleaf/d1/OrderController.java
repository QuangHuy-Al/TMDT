package vn.roastleaf.d1;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.WriterException;
import com.google.zxing.qrcode.QRCodeWriter;
import java.awt.Color;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType0Font;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.apache.pdfbox.pdmodel.graphics.image.LosslessFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
class OrderController {
    record OrderRow(UUID id, String orderNo, UUID periodId, UUID subscriptionId, String addressSnapshot, String planName,
                    String cycle, String status, String txnRef, long boxVnd, long addonsVnd, long shippingVnd,
                    long discountVnd, long totalVnd, LocalDate promisedDeliveryOn, OffsetDateTime appliedAt,
                    String documentNo, UUID verificationCode, OffsetDateTime issuedAt) {}
    record OrderItem(String name, int quantity, String kind, Integer weightGrams) {}
    record OrderAddress(String recipientName, String phone, String addressLine, String shippingZoneCode) {}
    record OrderDetail(UUID orderId, String orderNo, UUID subscriptionId, String planName, String cycle, String status,
                       OrderAddress address, List<OrderItem> items, String txnRef, long boxVnd, long addonsVnd, long shippingVnd,
                       long discountVnd, long totalVnd, LocalDate promisedDeliveryOn, OffsetDateTime paidAt,
                       String documentNo, UUID verificationCode, LocalDate issuedOn) {}
    record InvoiceStatus(String documentNo, LocalDate issuedAt, String status) {}

    private final JdbcClient db;
    private final CheckoutService checkout;
    private final D1Settings settings;
    private final String fontPath;

    OrderController(JdbcClient db, CheckoutService checkout, D1Settings settings, @Value("${D1_INVOICE_FONT:}") String fontPath) {
        this.db = db;
        this.checkout = checkout;
        this.settings = settings;
        this.fontPath = fontPath;
    }

    @GetMapping("/orders/{orderId}")
    OrderDetail detail(Authentication authentication, @PathVariable UUID orderId) {
        var order = db.sql("""
            SELECT o.id, o.order_no, sp.id AS period_id, sp.subscription_id, sp.address_snapshot::text AS address_snapshot,
                   p.name AS plan_name, pv.cycle, o.status, a.txn_ref, sp.box_vnd, sp.addons_vnd, sp.shipping_vnd, sp.discount_vnd,
                   sp.total_vnd, o.promised_delivery_on, pp.applied_at, d.document_no, d.verification_code, d.issued_at
            FROM delivery_order o JOIN period_payment pp ON pp.period_id = o.period_id
            JOIN payment_attempt a ON a.id = pp.attempt_id JOIN subscription_period sp ON sp.id = o.period_id
            JOIN subscription s ON s.id = sp.subscription_id JOIN plan_version pv ON pv.id = sp.plan_version_id
            JOIN plan p ON p.id = pv.plan_id JOIN invoice_document d ON d.order_id = o.id
            WHERE o.id = ? AND s.customer_id = ?
            """).params(orderId, AuthController.customerId(authentication)).query(OrderRow.class).optional().orElseThrow(ApiException::notFound);
        var items = db.sql("""
            SELECT sku_name_snapshot AS name, quantity, kind, weight_grams FROM period_item WHERE period_id = ?
            ORDER BY kind DESC, sku_name_snapshot
            """).param(order.periodId()).query(OrderItem.class).list();
        var savedAddress = checkout.read(order.addressSnapshot(), AddressController.Address.class);
        var address = new OrderAddress(savedAddress.recipientName(), savedAddress.phone(),
            savedAddress.addressLine(), savedAddress.shippingZoneCode());
        return new OrderDetail(order.id(), order.orderNo(), order.subscriptionId(), order.planName(), order.cycle(), order.status(),
            address, items, order.txnRef(), order.boxVnd(), order.addonsVnd(), order.shippingVnd(), order.discountVnd(), order.totalVnd(),
            order.promisedDeliveryOn(), order.appliedAt(), order.documentNo(), order.verificationCode(),
            order.issuedAt().atZoneSameInstant(VnpayGateway.VIETNAM).toLocalDate());
    }

    @GetMapping("/invoices/verify/{verificationCode}")
    InvoiceStatus verify(@PathVariable String verificationCode) {
        UUID code;
        try {
            code = UUID.fromString(verificationCode);
        } catch (IllegalArgumentException error) {
            throw ApiException.notFound();
        }
        return db.sql("""
            SELECT document_no, (issued_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS issued_at, status
            FROM invoice_document WHERE verification_code = ?
            """).param(code).query(InvoiceStatus.class).optional().orElseThrow(ApiException::notFound);
    }

    @GetMapping(value = "/orders/{orderId}/invoice.pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    ResponseEntity<byte[]> invoice(Authentication authentication, @PathVariable UUID orderId) throws IOException, WriterException {
        var order = detail(authentication, orderId);
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_PDF)
            .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                .filename(order.documentNo() + ".pdf").build().toString())
            .body(renderInvoice(order));
    }

    private byte[] renderInvoice(OrderDetail order) throws IOException, WriterException {
        String verifyUrl = settings.storefrontUrl().resolve("/tra-cuu-qr?code=" + order.verificationCode()).toString();
        var lines = new ArrayList<>(List.of(
            "ROAST & LEAF — CHỨNG TỪ ĐIỆN TỬ",
            "Số chứng từ: " + order.documentNo(), "Mã đơn: " + order.orderNo(),
            "Ngày phát hành: " + order.issuedOn(), "Giao dịch: " + order.txnRef(),
            "Người nhận: " + order.address().recipientName() + " · " + order.address().phone(),
            "Địa chỉ: " + order.address().addressLine(), "Gói: " + order.planName()
        ));
        order.items().forEach(item -> lines.add(item.name() + " × " + item.quantity()));
        lines.addAll(List.of("Tiền hộp: " + money(order.boxVnd()), "Phụ kiện: " + money(order.addonsVnd()),
            "Phí giao: " + money(order.shippingVnd()), "Giảm giá: " + money(order.discountVnd()),
            "Tổng đã thanh toán: " + money(order.totalVnd()), "Mã xác thực: " + order.verificationCode()));

        boolean unicode = !fontPath.isBlank();
        try (var document = new PDDocument(); var output = new ByteArrayOutputStream()) {
            var page = new PDPage(PDRectangle.A4);
            document.addPage(page);
            var font = unicode ? PDType0Font.load(document, Path.of(fontPath).toFile())
                : new PDType1Font(Standard14Fonts.FontName.HELVETICA);
            try (var content = new PDPageContentStream(document, page)) {
                content.beginText();
                content.setFont(font, 11);
                content.setLeading(17);
                content.newLineAtOffset(48, 790);
                for (var line : lines) {
                    String clean = line.replaceAll("\\p{Cntrl}", " ");
                    String formatted = unicode ? clean : ascii(clean);
                    for (String part : formatted.split("(?<=\\G.{85})")) {
                        content.showText(part);
                        content.newLine();
                    }
                }
                content.endText();
                content.drawImage(LosslessFactory.createFromImage(document, qr(verifyUrl)), 48, 68, 113, 113);
                content.addComment("QR links to the public verification page");
            }
            document.save(output);
            return output.toByteArray();
        }
    }

    private static String money(long value) {
        return String.format(java.util.Locale.US, "%,d", value).replace(',', '.') + " VND";
    }

    private static String ascii(String value) {
        return Normalizer.normalize(value, Normalizer.Form.NFD).replaceAll("\\p{M}", "")
            .replace('đ', 'd').replace('Đ', 'D').replace('×', 'x').replace('—', '-').replace('·', '-')
            .replaceAll("[^\\x20-\\x7E]", "?");
    }

    private static BufferedImage qr(String url) throws WriterException {
        var bits = new QRCodeWriter().encode(url, BarcodeFormat.QR_CODE, 180, 180);
        var image = new BufferedImage(bits.getWidth(), bits.getHeight(), BufferedImage.TYPE_INT_RGB);
        for (int y = 0; y < bits.getHeight(); y++) {
            for (int x = 0; x < bits.getWidth(); x++) {
                image.setRGB(x, y, bits.get(x, y) ? Color.BLACK.getRGB() : Color.WHITE.getRGB());
            }
        }
        return image;
    }
}
