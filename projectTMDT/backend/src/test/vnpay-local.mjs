import { createHmac, timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";

const { VNPAY_TMN_CODE: merchant, VNPAY_HASH_SECRET: secret } = process.env;
const listenPort = Number(process.env.D1_TEST_GATEWAY_PORT || 8090);
const ipn = loopbackUrl(process.env.D1_TEST_IPN_URL || "http://127.0.0.1:8080/api/payments/vnpay/ipn");
if (!merchant || !secret) throw new Error("Set the same local test merchant code and signing key as the backend.");

function loopbackUrl(value) {
  const url = new URL(value);
  if (url.protocol !== "http:" || !["127.0.0.1", "localhost"].includes(url.hostname) || url.username || url.password) {
    throw new Error("The local test gateway only calls loopback HTTP endpoints.");
  }
  return url;
}

function signed(fields) {
  const query = new URLSearchParams(Object.entries(fields).sort(([a], [b]) => a < b ? -1 : Number(a > b)));
  query.set("vnp_SecureHash", createHmac("sha512", secret).update(query.toString()).digest("hex"));
  return query;
}

const orders = new Map();

async function sendIpn(order, success) {
  const providerTxn = order.providerTxn;
  const code = success ? "00" : "24";
  const query = signed({
    vnp_TmnCode: merchant, vnp_TxnRef: order.ref, vnp_Amount: order.amount,
    vnp_TransactionNo: providerTxn, vnp_ResponseCode: code, vnp_TransactionStatus: success ? "00" : "02",
  });
  const url = new URL(ipn);
  url.search = query.toString();
  const ack = await fetch(url, { signal: AbortSignal.timeout(10_000) }).then((response) => response.json());
  if (!["00", "02"].includes(ack.RspCode)) throw new Error(`Backend returned IPN code ${ack.RspCode}`);
}

function returnToStore(response, order) {
  const target = new URL(order.returnUrl);
  target.searchParams.set("vnp_TxnRef", order.ref);
  response.writeHead(303, { Location: target.toString() }).end();
}

createServer(async (request, response) => {
  try {
    const url = new URL(request.url, `http://127.0.0.1:${listenPort}`);
    if (request.method === "GET" && url.pathname === "/paymentv2/vpcpay.html") {
      const supplied = url.searchParams.get("vnp_SecureHash") || "";
      url.searchParams.delete("vnp_SecureHash");
      const entries = [...url.searchParams.entries()];
      const fields = Object.fromEntries(entries);
      const expected = signed(fields).get("vnp_SecureHash");
      if (entries.length !== Object.keys(fields).length || !/^[a-f0-9]{128}$/i.test(supplied)
        || !timingSafeEqual(Buffer.from(supplied, "hex"), Buffer.from(expected, "hex"))
        || fields.vnp_TmnCode !== merchant || fields.vnp_Version !== "2.1.0" || fields.vnp_Command !== "pay"
        || !/^[a-f0-9]{32}$/.test(fields.vnp_TxnRef) || !/^[1-9][0-9]{0,13}$/.test(fields.vnp_Amount)) {
        response.writeHead(400).end("Invalid signed local payment request");
        return;
      }
      loopbackUrl(fields.vnp_ReturnUrl);
      const ref = fields.vnp_TxnRef;
      if (!orders.has(ref)) {
        orders.set(ref, {
          ref, amount: fields.vnp_Amount, returnUrl: fields.vnp_ReturnUrl, providerTxn: String(Date.now()),
        });
      }
      response.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }).end(`<!doctype html>
        <html lang="vi"><meta name="viewport" content="width=device-width,initial-scale=1">
        <title>VNPAY thử nghiệm local</title><main>
        <h1>VNPAY thử nghiệm local</h1><p>Số tiền: ${Number(fields.vnp_Amount) / 100} VND</p>
        <form method="post" action="/confirm?ref=${ref}">
          <button name="mode" value="success">Gửi IPN thành công và quay về</button>
          <button name="mode" value="return-first">Quay về trước IPN thành công</button>
          <button name="mode" value="failure">Gửi IPN thất bại và quay về</button>
        </form></main></html>`);
    } else if (request.method === "POST" && url.pathname === "/confirm") {
      const order = orders.get(url.searchParams.get("ref"));
      if (!order) { response.writeHead(404).end("Unknown local payment"); return; }
      let body = "";
      for await (const chunk of request) {
        body += chunk;
        if (body.length > 512) throw new Error("Unexpected test gateway payload");
      }
      const mode = new URLSearchParams(body).get("mode");
      if (mode === "return-first") {
        returnToStore(response, order);
        setTimeout(() => void sendIpn(order, true).catch((error) => console.error(error.message)), 5000);
      } else if (mode === "success" || mode === "failure") {
        await sendIpn(order, mode === "success");
        returnToStore(response, order);
      } else {
        response.writeHead(400).end("Choose a local payment outcome");
      }
    } else {
      response.writeHead(404).end();
    }
  } catch (error) {
    if (!response.headersSent) response.writeHead(502).end("Local VNPAY test gateway could not complete the request.");
    console.error(error.message);
  }
}).listen(listenPort, "127.0.0.1", () => console.log(`Local VNPAY test gateway listening on port ${listenPort}`));
