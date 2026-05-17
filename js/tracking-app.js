// =====================================================
// tracking-app.js — Vue 3 untuk Halaman Tracking DO
// Data dari dataBahanAjar.js (struktur dosen)
// Tugas Praktik 2 STSI4209
// =====================================================

new Vue({
  el: '#app-tracking',
  data() {
    const tahun = new Date().getFullYear();

    // Konversi tracking object dari dosen (key-value) jadi array
    const daftarDO = Object.entries(tracking).map(([noDO, d]) => ({
      ...d,
      noDO,
      ekspedisiNama: pengirimanList.find(e => e.kode === d.ekspedisi)?.nama || d.ekspedisi,
      namaPaket:    paket.find(p => p.kode === d.paket)?.nama || d.paket,
      totalHarga:   paket.find(p => p.kode === d.paket)?.harga || d.total || 0,
    }));

    return {
      tahun,
      daftarDO,
      pengirimanList,
      paket,

      doAktif: null,
      cariDO: "",

      showModal: false,
      formBaru: {
        nim: "", nama: "", ekspedisi: "", paket: "",
        tanggalKirim: new Date().toISOString().split("T")[0],
      },
      formError: {},

      alertMsg: "",
      alertType: "success",
      watcherLog: "",

      langkahStatus: ["Dibuat", "Diproses", "Dikirim", "Tiba Tujuan", "Terkirim"],
    };
  },

  // ===== COMPUTED =====
  computed: {
    /**
     * Nomor DO baru — auto generate: DO[tahun]-[sequence 4 digit]
     */
    noDOBaru() {
      const seq = this.daftarDO.length + 1;
      return `DO${this.tahun}-${String(seq).padStart(4, "0")}`;
    },

    /**
     * Filter DO berdasarkan pencarian (v-model two-way binding)
     */
    doTerfilter() {
      const q = this.cariDO.toLowerCase();
      if (!q) return this.daftarDO;
      return this.daftarDO.filter(d =>
        d.noDO.toLowerCase().includes(q) ||
        d.nama.toLowerCase().includes(q) ||
        d.nim.includes(q)
      );
    },

    /**
     * Isi paket DO aktif
     */
    isiPaketAktif() {
      if (!this.doAktif) return [];
      return paket.find(p => p.kode === this.doAktif.paket)?.isi || [];
    },

    /**
     * Isi paket di form (untuk preview setelah pilih paket)
     */
    detailPaketForm() {
      if (!this.formBaru.paket) return [];
      return paket.find(p => p.kode === this.formBaru.paket)?.isi || [];
    },

    /**
     * Harga paket yang dipilih di form
     */
    hargaPaketForm() {
      return paket.find(p => p.kode === this.formBaru.paket)?.harga || 0;
    },
  },

  // ===== WATCHERS =====
  watch: {
    /**
     * Watcher 1: Pantau doAktif — log saat DO berubah.
     */
    doAktif(baru) {
      if (baru) {
        this.watcherLog = `Melihat: ${baru.noDO}`;
        setTimeout(() => { this.watcherLog = ""; }, 2500);
      }
    },

    /**
     * Watcher 2: Pantau pilihan paket di form.
     * Log ke console saat paket berubah (bisa dilihat di DevTools).
     */
    "formBaru.paket"(kode) {
      if (kode) {
        const p = paket.find(x => x.kode === kode);
        console.log(`[Watcher] Paket dipilih: ${p?.nama} | Harga: Rp ${p?.harga?.toLocaleString("id-ID")}`);
      }
    },

    /**
     * Watcher 3: Pantau hasil filter pencarian.
     */
    doTerfilter(hasil) {
      if (this.cariDO && hasil.length === 0) {
        this.watcherLog = `"${this.cariDO}" tidak ditemukan.`;
        setTimeout(() => { this.watcherLog = ""; }, 3000);
      }
    },
  },

  // ===== METHODS =====
  methods: {
    tampilAlert(pesan, tipe = "success") {
      this.alertMsg = pesan; this.alertType = tipe;
      setTimeout(() => { this.alertMsg = ""; }, 3500);
    },

    pilihDO(item) { this.doAktif = item; },

    stepKelas(status, i) {
      const map = {
        "Pesanan Dibuat": 0, "Diproses Gudang": 1,
        "Dalam Perjalanan": 2, "Dikirim": 2,
        "Tiba Kota Tujuan": 3, "Terkirim": 4,
      };
      const pos = map[status] ?? 0;
      if (i < pos)  return "done";
      if (i === pos) return "active";
      return "";
    },

    badgeStatus(status) {
      const map = {
        "Terkirim":         "badge badge-success",
        "Dalam Perjalanan": "badge badge-info",
        "Dikirim":          "badge badge-info",
        "Diproses Gudang":  "badge badge-warning",
        "Pesanan Dibuat":   "badge badge-warning",
      };
      return map[status] || "badge badge-warning";
    },

    // Cari nama MK dari array stok (dari dataBahanAjar.js)
    namaMK(kode) {
      return stok.find(b => b.kode === kode)?.judul || kode;
    },

    formatRupiah(n) {
      return Number(n).toLocaleString("id-ID");
    },

    // --- Modal ---
    bukaModalTambah() {
      this.formBaru = {
        nim: "", nama: "", ekspedisi: "", paket: "",
        tanggalKirim: new Date().toISOString().split("T")[0],
      };
      this.formError = {};
      this.showModal = true;
    },
    tutupModal() { this.showModal = false; },

    validasiBaru() {
      const e = {};
      if (!this.formBaru.nim)  e.nim  = "NIM wajib diisi.";
      else if (!/^\d{6,12}$/.test(this.formBaru.nim)) e.nim = "NIM harus 6-12 digit angka.";
      if (!this.formBaru.nama)         e.nama         = "Nama wajib diisi.";
      if (!this.formBaru.ekspedisi)    e.ekspedisi    = "Pilih ekspedisi.";
      if (!this.formBaru.paket)        e.paket        = "Pilih paket.";
      if (!this.formBaru.tanggalKirim) e.tanggalKirim = "Tanggal kirim wajib diisi.";
      this.formError = e;
      return Object.keys(e).length === 0;
    },

    simpanDO() {
      if (!this.validasiBaru()) return;
      const ekspObj  = pengirimanList.find(e => e.kode === this.formBaru.ekspedisi);
      const paketObj = paket.find(p => p.kode === this.formBaru.paket);
      const waktu    = new Date().toLocaleString("id-ID", { hour12: false }).replace(",", "");

      const doBaru = {
        noDO:          this.noDOBaru,
        nim:           this.formBaru.nim,
        nama:          this.formBaru.nama,
        ekspedisi:     this.formBaru.ekspedisi,
        ekspedisiNama: ekspObj?.nama || "",
        paket:         this.formBaru.paket,
        namaPaket:     paketObj?.nama || "",
        tanggalKirim:  this.formBaru.tanggalKirim,
        totalHarga:    paketObj?.harga || 0,
        status:        "Pesanan Dibuat",
        perjalanan:    [{ waktu, keterangan: "Pesanan dibuat oleh pengguna" }],
      };

      this.daftarDO.push(doBaru);
      this.doAktif = doBaru;
      this.tutupModal();
      this.tampilAlert(`✅ DO ${doBaru.noDO} untuk ${doBaru.nama} berhasil ditambahkan!`);
    },
  },

  mounted() {
    if (this.daftarDO.length > 0) this.doAktif = this.daftarDO[0];
  }
});
