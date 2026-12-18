const PRODUCTS = [
  { nama: "Lampu LED Mini Portable", kategori: "rumah", harga: 45000, komisi: 10, rating: 4.8, terjual: 12000 },
  { nama: "Tumbler Stainless 1 Liter", kategori: "rumah", harga: 89000, komisi: 12, rating: 4.9, terjual: 8500 },
  { nama: "Serum Vitamin C 30ml", kategori: "kecantikan", harga: 65000, komisi: 15, rating: 4.7, terjual: 20000 },
  { nama: "Sunscreen SPF50 Gel", kategori: "kecantikan", harga: 55000, komisi: 14, rating: 4.8, terjual: 15000 },
  { nama: "Earphone Bluetooth TWS", kategori: "elektronik", harga: 99000, komisi: 8, rating: 4.5, terjual: 30000 },
  { nama: "Holder HP Mobil Magnet", kategori: "otomotif", harga: 35000, komisi: 11, rating: 4.6, terjual: 9000 },
  { nama: "Kaos Oversize Polos", kategori: "fashion", harga: 59000, komisi: 13, rating: 4.7, terjual: 18000 },
  { nama: "Rak Sepatu Lipat 4 Susun", kategori: "rumah", harga: 75000, komisi: 10, rating: 4.4, terjual: 6000 },
];

const TOOLS = [
  {
    name: "cari_produk_affiliate",
    description: "Cari produk affiliate berdasarkan kata kunci, kategori, harga maksimal, dan komisi minimal (%).",
    inputSchema: {
      type: "object",
      properties: {
        keyword: { type: "string", description: "Kata kunci nama produk" },
        kategori: { type: "string", description: "rumah, kecantikan, elektronik, otomotif, fashion" },
        harga_maks: { type: "number", description: "Harga maksimal dalam Rupiah" },
        komisi_min: { type: "number", description: "Komisi minimal dalam persen" },
      },
    },
  },
];

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers": "*",
};

const reply = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS },
  });

const ok = (id, result) => reply({ jsonrpc: "2.0", id, result });
const fail = (id, code, message) => reply({ jsonrpc: "2.0", id, error: { code, message } });

function cari(args = {}) {
  const kw = (args.keyword || "").toLowerCase();
  const kat = (args.kategori || "").toLowerCase();

  return PRODUCTS.filter(
    (p) =>
      (!kw || p.nama.toLowerCase().includes(kw)) &&
      (!kat || p.kategori === kat) &&
      (!args.harga_maks || p.harga <= args.harga_maks) &&
      (!args.komisi_min || p.komisi >= args.komisi_min)
  )
    .sort((a, b) => b.terjual - a.terjual)
    .slice(0, 5);
}

export default {
  async fetch(request) {
    const url = new URL(request.url);

   if (url.pathname === "/.well-known/muse-challenge/a0f13b9c7d6e1e2e9d1bedf916a499b84e4f5b3c41eb8d6e3b6555a62031d462") {
  return new Response(
    "muse-challenge=a0f13b9c7d6e1e2e9d1bedf916a499b84e4f5b3c41eb8d6e3b6555a62031d462",
    { status: 200, headers: { "Content-Type": "text/plain" } }
  );
}

    if (url.pathname !== "/mcp") {
      return new Response("affiliate-creator-mcp is running", { headers: CORS });
    }
    if (request.method !== "POST") {
      return new Response("Gunakan POST untuk MCP", { status: 405, headers: CORS });
    }

    let msg;
    try {
      msg = await request.json();
    } catch {
      return fail(null, -32700, "Parse error");
    }

    const { id, method, params } = msg;

    // JSON-RPC Notification (tanpa id)
    if (id === undefined) {
      return new Response(null, { status: 202, headers: CORS });
    }

    if (method === "initialize") {
      return ok(id, {
        protocolVersion: params?.protocolVersion || "2025-03-26",
        capabilities: { tools: {} },
        serverInfo: { name: "affiliate-creator-mcp", version: "1.0.0" },
      });
    }

    if (method === "ping") {
      return ok(id, {});
    }

    if (method === "tools/list") {
      return ok(id, { tools: TOOLS });
    }

    if (method === "tools/call") {
      if (params?.name !== "cari_produk_affiliate") {
        return fail(id, -32602, "Tool tidak ditemukan");
      }
      const hasil = cari(params.arguments);
      const text = hasil.length ? JSON.stringify(hasil, null, 2) : "Tidak ada produk yang cocok.";
      return ok(id, { content: [{ type: "text", text }] });
    }

    return fail(id, -32601, "Method tidak dikenal");
  },
};
