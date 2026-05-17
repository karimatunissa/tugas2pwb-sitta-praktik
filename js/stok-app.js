// =====================================================
// stok-app.js — Vue 3 untuk Halaman Stok Bahan Ajar
// Data dari dataBahanAjar.js (struktur dosen)
// Tugas Praktik 2 STSI4209
// =====================================================

new Vue({
  el: '#app',
  // ===== DATA =====
  // Semua data diambil dari konstanta di dataBahanAjar.js
  data() {
    return {
      // Data dari dosen (nama variabel sama persis)
      upbjjList,
      kategoriList,
      pengirimanList,
      paket,
      stok: stok.map((item, i) => ({ ...item, _id: i })),

      // Filter & Sort
      filterUpbjj: "",
      filterKategori: "",
      filterReorder: false,
      filterKosong: false,
      sortBy: "",

      // Modal Tambah
      showModalTambah: false,
      formBaru: {
        kode: "", judul: "", kategori: "", upbjj: "",
        lokasiRak: "", harga: "", qty: "", safety: "", catatanHTML: ""
      },
      formError: {},

      // Modal Edit
      showModalEdit: false,
      formEdit: {},
      editIndex: null,

      // Alert & Watcher log
      alertMsg: "",
      alertType: "success",
      watcherLog: "",
    };
  },

  // ===== COMPUTED =====
  computed: {
    /**
     * stokTerfilter — computed dengan cache otomatis Vue.
     * Semua filter & sort tidak perlu recompute manual.
     */
    stokTerfilter() {
      let hasil = [...this.stok];

      if (this.filterUpbjj) {
        hasil = hasil.filter(i => i.upbjj === this.filterUpbjj);
      }
      // Dependent option: kategori hanya aktif kalau upbjj dipilih
      if (this.filterUpbjj && this.filterKategori) {
        hasil = hasil.filter(i => i.kategori === this.filterKategori);
      }
      if (this.filterReorder) {
        hasil = hasil.filter(i => i.qty < i.safety || i.qty === 0);
      }
      if (this.filterKosong) {
        hasil = hasil.filter(i => i.qty === 0);
      }
      if (this.sortBy) {
        hasil = [...hasil].sort((a, b) => {
          if (this.sortBy === "judul")     return a.judul.localeCompare(b.judul);
          if (this.sortBy === "judulDesc") return b.judul.localeCompare(a.judul);
          if (this.sortBy === "qty")       return a.qty - b.qty;
          if (this.sortBy === "qtyDesc")   return b.qty - a.qty;
          if (this.sortBy === "harga")     return a.harga - b.harga;
          if (this.sortBy === "hargaDesc") return b.harga - a.harga;
        });
      }
      return hasil;
    },

    jumlahAman()    { return this.stok.filter(i => i.qty > 0 && i.qty >= i.safety).length; },
    jumlahMenipis() { return this.stok.filter(i => i.qty > 0 && i.qty < i.safety).length; },
    jumlahKosong()  { return this.stok.filter(i => i.qty === 0).length; },
  },

  // ===== WATCHERS =====
  watch: {
    /**
     * Watcher 1: Pantau filterUpbjj.
     * Reset filterKategori otomatis kalau UT-Daerah direset (dependent options).
     */
    filterUpbjj(baru) {
      if (!baru) this.filterKategori = "";
      this.watcherLog = baru ? `Filter UT-Daerah: ${baru}` : "Filter UT-Daerah direset.";
      setTimeout(() => { this.watcherLog = ""; }, 3000);
    },

    /**
     * Watcher 2: Pantau jumlahKosong.
     * Tampilkan peringatan otomatis kalau ada stok kosong.
     */
    jumlahKosong(baru) {
      if (baru > 0) {
        this.watcherLog = `⚠️ ${baru} item stok kosong, perlu re-order!`;
        setTimeout(() => { this.watcherLog = ""; }, 4000);
      }
    },

    /**
     * Watcher 3: Pantau filterReorder.
     */
    filterReorder(aktif) {
      this.watcherLog = aktif ? "Menampilkan stok perlu re-order." : "Filter re-order nonaktif.";
      setTimeout(() => { this.watcherLog = ""; }, 3000);
    },
  },

  // ===== METHODS =====
  methods: {
    tampilAlert(pesan, tipe = "success") {
      this.alertMsg = pesan; this.alertType = tipe;
      setTimeout(() => { this.alertMsg = ""; }, 3500);
    },

    resetFilter() {
      this.filterUpbjj = ""; this.filterKategori = "";
      this.filterReorder = false; this.filterKosong = false; this.sortBy = "";
    },

    // --- Modal Tambah ---
    bukaModalTambah() {
      this.formBaru = { kode:"", judul:"", kategori:"", upbjj:"", lokasiRak:"", harga:"", qty:"", safety:"", catatanHTML:"" };
      this.formError = {};
      this.showModalTambah = true;
    },
    tutupModal() { this.showModalTambah = false; this.showModalEdit = false; },

    validasiBaru() {
      const e = {};
      if (!this.formBaru.kode)      e.kode      = "Kode MK wajib diisi.";
      else if (this.stok.find(i => i.kode === this.formBaru.kode)) e.kode = "Kode sudah ada!";
      if (!this.formBaru.judul)     e.judul     = "Judul wajib diisi.";
      if (!this.formBaru.kategori)  e.kategori  = "Pilih kategori.";
      if (!this.formBaru.upbjj)     e.upbjj     = "Pilih UT-Daerah.";
      if (!this.formBaru.lokasiRak) e.lokasiRak = "Lokasi rak wajib diisi.";
      if (this.formBaru.harga === "" || this.formBaru.harga < 0) e.harga  = "Harga harus ≥ 0.";
      if (this.formBaru.qty === ""   || this.formBaru.qty < 0)   e.qty    = "Stok harus ≥ 0.";
      if (this.formBaru.safety === ""|| this.formBaru.safety < 0) e.safety = "Safety harus ≥ 0.";
      this.formError = e;
      return Object.keys(e).length === 0;
    },

    simpanBaru() {
      if (!this.validasiBaru()) return;
      this.stok.push({ ...this.formBaru, _id: this.stok.length });
      this.tutupModal();
      this.tampilAlert(`✅ "${this.formBaru.judul}" berhasil ditambahkan!`);
    },

    // --- Modal Edit ---
    bukaModalEdit(item) {
      this.formEdit = { ...item };
      this.editIndex = this.stok.findIndex(i => i.kode === item.kode);
      this.showModalEdit = true;
    },
    simpanEdit() {
      if (this.editIndex !== null && this.editIndex >= 0) {
        this.stok[this.editIndex] = { ...this.formEdit };
        this.tutupModal();
        this.tampilAlert(`✅ "${this.formEdit.judul}" berhasil diperbarui!`);
      }
    },
  },

  mounted() {
    if (this.jumlahKosong > 0) {
      this.watcherLog = `⚠️ ${this.jumlahKosong} item stok kosong!`;
      setTimeout(() => { this.watcherLog = ""; }, 4000);
    }
  }
});
