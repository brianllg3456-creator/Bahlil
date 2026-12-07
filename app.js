// ============================================================
//  Aplikasi Stok BBM SPBU  -  data disimpan di browser (localStorage)
//  Nama kolom sama dengan tabel tb_stok di database "pertamina"
// ============================================================

// Daftar kolom untuk form: [nama_kolom, label, tipe_input]
const KELOMPOK = {
  "Produk": [
    ["product_code", "Kode Produk", "text"],
    ["product_name", "Nama Produk", "text"],
    ["category", "Kategori", "text"],
    ["product_id", "ID Produk", "number"],
    ["price_per_liter", "Harga per Liter", "number"]
  ],
  "Tangki": [
    ["tank_id", "ID Tangki", "number"],
    ["tank_number", "Nomor Tangki", "text"],
    ["max_capacity", "Kapasitas Maks (L)", "number"],
    ["dead_stock", "Dead Stock (L)", "number"],
    ["current_stock", "Stok Saat Ini (L)", "number"]
  ],
  "Penerimaan BBM": [
    ["delivery_id", "ID Pengiriman", "number"],
    ["lo_number", "No. LO", "text"],
    ["tank_id_tujuan", "ID Tangki Tujuan", "number"],
    ["volume_ordered", "Volume Dipesan (L)", "number"],
    ["volume_received", "Volume Diterima (L)", "number"],
    ["driver_name", "Nama Supir", "text"],
    ["truck_plate", "Plat Truk", "text"],
    ["received_at", "Waktu Diterima", "datetime-local"]
  ],
  "Penjualan": [
    ["sale_id", "ID Penjualan", "number"],
    ["tank_id_sumber", "ID Tangki Sumber", "number"],
    ["shift", "Shift", "number"],
    ["opening_meter", "Meter Awal", "number"],
    ["closing_meter", "Meter Akhir", "number"],
    ["volume_sold", "Volume Terjual (L)", "number"],
    ["total_revenue", "Total Pendapatan (Rp)", "number"],
    ["recorded_date", "Tanggal Catat", "date"]
  ]
};
const SEMUA_KOLOM = ["kode_bbm"].concat(Object.values(KELOMPOK).flat().map(f => f[0]));

// ---------- Data ----------
let data = JSON.parse(localStorage.getItem("tb_stok") || "null");
if (!data) {
  // contoh data awal supaya tabel tidak kosong
  data = [
    { kode_bbm: 1, product_code: "PRM-01", product_name: "Pertalite", category: "BBM", price_per_liter: 10000,
      tank_number: "T-01", max_capacity: 20000, dead_stock: 2000, current_stock: 14500,
      volume_sold: 3200, total_revenue: 32000000, recorded_date: "2026-12-07" },
    { kode_bbm: 2, product_code: "PRM-02", product_name: "Pertamax", category: "BBM", price_per_liter: 12500,
      tank_number: "T-02", max_capacity: 15000, dead_stock: 1500, current_stock: 1700,
      volume_sold: 1800, total_revenue: 22500000, recorded_date: "2026-12-07" }
  ];
  simpanData();
}
let idEdit = null;
let hanyaKritis = false;   // filter stok kritis (dari sidebar radial)

function simpanData() { localStorage.setItem("tb_stok", JSON.stringify(data)); }

// ---------- Fungsi bantu ----------
const $ = id => document.getElementById(id);
const angka = n => Number(n || 0);
const rp = n => "Rp " + angka(n).toLocaleString("id-ID");
const liter = n => angka(n).toLocaleString("id-ID") + " L";
const aman = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const stokKritis = d => d.current_stock !== "" && d.current_stock != null && angka(d.current_stock) <= angka(d.dead_stock) * 1.2;

// Pilih ikon sesuai nama produk
function ikonBBM(nama) {
  const n = String(nama || "").toLowerCase();
  if (n.includes("turbo")) return "bbm-turbo.svg";
  if (n.includes("pertalite")) return "bbm-pertalite.svg";
  if (n.includes("pertamax")) return "bbm-pertamax.svg";
  if (n.includes("dexlite")) return "bbm-dexlite.svg";
  if (n.includes("solar") || n.includes("dex")) return "bbm-solar.svg";
  return "bbm-default.svg";
}

// ---------- Login ----------
function cekLogin() {
  const masuk = sessionStorage.getItem("login") === "ya";
  $("halamanLogin").hidden = masuk;
  $("halamanUtama").hidden = !masuk;
  if (masuk) tampilkan();
}
$("formLogin").addEventListener("submit", e => {
  e.preventDefault();
  if ($("username").value === "admin" && $("password").value === "admin123") {
    sessionStorage.setItem("login", "ya");
    cekLogin();
  } else {
    $("pesanLogin").textContent = "Username atau password salah.";
    $("pesanLogin").hidden = false;
  }
});
$("btnKeluar").addEventListener("click", () => { sessionStorage.removeItem("login"); cekLogin(); });

// ---------- Tampilkan kartu & tabel ----------
function tampilkan() {
  const kata = $("cari").value.toLowerCase();
  const hasil = data.filter(d =>
    (!hanyaKritis || stokKritis(d)) &&
    ["product_name","tank_number","category","lo_number","driver_name","truck_plate"]
      .some(k => String(d[k] ?? "").toLowerCase().includes(kata))
  );

  // kartu ringkasan
  const totalStok  = data.reduce((a, d) => a + angka(d.current_stock), 0);
  const totalJual  = data.reduce((a, d) => a + angka(d.volume_sold), 0);
  const totalOmzet = data.reduce((a, d) => a + angka(d.total_revenue), 0);
  const jmlKritis  = data.filter(stokKritis).length;
  $("kartu").innerHTML = `
    <div class="card"><img src="icon-data.svg" alt=""><div><span>Data Tangki/Produk</span><b>${data.length}</b></div></div>
    <div class="card biru"><img src="icon-tangki.svg" alt=""><div><span>Total Stok Saat Ini</span><b>${liter(totalStok)}</b></div></div>
    <div class="card hijau"><img src="icon-jual.svg" alt=""><div><span>Total Terjual</span><b>${liter(totalJual)}</b></div></div>
    <div class="card"><img src="icon-uang.svg" alt=""><div><span>Total Pendapatan</span><b>${rp(totalOmzet)}</b></div></div>
    <div class="card merah"><img src="icon-warning.svg" alt=""><div><span>Stok Kritis</span><b>${jmlKritis}</b></div></div>`;

  // tabel
  if (hasil.length === 0) {
    $("isiTabel").innerHTML = `<tr><td colspan="11" class="kosong">Belum ada data.</td></tr>`;
    return;
  }
  $("isiTabel").innerHTML = hasil.slice().reverse().map(d => {
    const persen = angka(d.max_capacity) > 0 ? Math.min(100, Math.round(angka(d.current_stock) / angka(d.max_capacity) * 100)) : 0;
    return `<tr>
      <td>${d.kode_bbm}</td>
      <td><div class="produk"><img src="${ikonBBM(d.product_name)}" alt=""><div><b>${aman(d.product_name)}</b><br><small>${aman(d.product_code)}</small></div></div></td>
      <td>${aman(d.category)}</td>
      <td>${aman(d.tank_number)}</td>
      <td><div class="meter"><i class="${stokKritis(d) ? "rendah" : ""}" style="width:${persen}%"></i></div>
          <small>${liter(d.current_stock)} / ${liter(d.max_capacity)} (${persen}%)</small></td>
      <td>${liter(d.dead_stock)}</td>
      <td>${rp(d.price_per_liter)}</td>
      <td>${liter(d.volume_sold)}</td>
      <td>${rp(d.total_revenue)}</td>
      <td>${aman(d.recorded_date)}</td>
      <td class="aksi">
        <button class="edit" onclick="bukaForm(${d.kode_bbm})">Edit</button>
        <button class="hapus" onclick="hapusData(${d.kode_bbm})">Hapus</button>
      </td></tr>`;
  }).join("");
}
$("cari").addEventListener("input", tampilkan);

// ---------- Form tambah / edit ----------
function bukaForm(id) {
  idEdit = id || null;
  const d = data.find(x => x.kode_bbm === id) || {};
  $("judulForm").textContent = id ? "Edit Data #" + id : "Tambah Data Baru";
  $("isiForm").innerHTML = Object.entries(KELOMPOK).map(([judul, kolom]) => `
    <fieldset><legend>${judul}</legend><div class="grid">
      ${kolom.map(([nama, label, tipe]) => `
        <label>${label}
          <input name="${nama}" type="${tipe}" ${tipe === "number" ? 'step="0.01"' : ""} value="${aman(d[nama])}">
        </label>`).join("")}
    </div></fieldset>`).join("");
  $("dialogForm").showModal();
}
$("btnTambah").addEventListener("click", () => bukaForm(null));
$("btnBatal").addEventListener("click", () => $("dialogForm").close());

$("formData").addEventListener("submit", e => {
  e.preventDefault();
  const isian = Object.fromEntries(new FormData($("formData")));
  if (idEdit) {
    Object.assign(data.find(x => x.kode_bbm === idEdit), isian);
  } else {
    const baru = Math.max(0, ...data.map(x => x.kode_bbm)) + 1;   // seperti AUTO_INCREMENT
    data.push({ kode_bbm: baru, ...isian });
  }
  simpanData();
  $("dialogForm").close();
  tampilkan();
});

function hapusData(id) {
  if (confirm("Hapus data ini?")) {
    data = data.filter(x => x.kode_bbm !== id);
    simpanData();
    tampilkan();
  }
}

// ---------- Export & Import CSV ----------
$("btnExport").addEventListener("click", () => {
  const baris = [SEMUA_KOLOM.join(",")].concat(
    data.map(d => SEMUA_KOLOM.map(k => `"${String(d[k] ?? "").replace(/"/g, '""')}"`).join(","))
  );
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([baris.join("\n")], { type: "text/csv" }));
  link.download = "tb_stok.csv";
  link.click();
});

$("fileImport").addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;
  const pembaca = new FileReader();
  pembaca.onload = () => {
    const baris = pembaca.result.split(/\r?\n/).filter(b => b.trim());
    const kolom = baris[0].split(",").map(k => k.replace(/"/g, "").trim());
    baris.slice(1).forEach(b => {
      const nilai = b.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map(v => v.replace(/,$/, "").replace(/^"|"$/g, "").replace(/""/g, '"'));
      const item = {};
      kolom.forEach((k, i) => item[k] = nilai[i] ?? "");
      item.kode_bbm = Math.max(0, ...data.map(x => x.kode_bbm)) + 1;
      data.push(item);
    });
    simpanData();
    tampilkan();
    e.target.value = "";
  };
  pembaca.readAsText(file);
});

// ---------- Sidebar radial ----------
const radial = $("radial");
const itemRadial = radial.querySelectorAll(".radial-item");
const SUDUT_AWAL = -75, SUDUT_AKHIR = 75, JARI = 125;       // menu melengkung ke kanan
itemRadial.forEach((el, i) => {
  const a = (SUDUT_AWAL + (SUDUT_AKHIR - SUDUT_AWAL) * i / (itemRadial.length - 1)) * Math.PI / 180;
  el.style.setProperty("--x", Math.round(Math.cos(a) * JARI) + "px");
  el.style.setProperty("--y", Math.round(Math.sin(a) * JARI) + "px");
  el.style.setProperty("--i", i);
});
$("radialBtn").addEventListener("click", () => radial.classList.toggle("buka"));

itemRadial.forEach(el => el.addEventListener("click", () => {
  const aksi = el.dataset.aksi;
  if (aksi === "home")   window.scrollTo({ top: 0, behavior: "smooth" });
  if (aksi === "tabel")  $("panelData").scrollIntoView({ behavior: "smooth" });
  if (aksi === "tambah") bukaForm(null);
  if (aksi === "export") $("btnExport").click();
  if (aksi === "import") $("fileImport").click();
  if (aksi === "kritis") {
    hanyaKritis = !hanyaKritis;
    el.classList.toggle("nyala", hanyaKritis);
    tampilkan();
    $("panelData").scrollIntoView({ behavior: "smooth" });
  }
  if (aksi !== "kritis") radial.classList.remove("buka");
}));

// ---------- Navbar pill: tandai menu aktif ----------
document.querySelectorAll(".pill-link a").forEach(a => a.addEventListener("click", () => {
  document.querySelectorAll(".pill-link a").forEach(x => x.classList.remove("aktif"));
  a.classList.add("aktif");
}));

cekLogin();
