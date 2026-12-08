"use strict";

// asumsi kapasitas satu armada tangki

/* ============================================================================
   2) PENCATAT OPERASI (waktu, aktor, struktur, method, Big-O, detail)
   Disimpan terpisah dari data operasional agar aktivitas semua role terekam.
   ============================================================================ */
const OpLog = {
  entries: [],
  actor: () => "Sistem",
  sink: null,          // diisi lapisan database
  record(struct, op, bigO, detail = "") {
    const entry = { struct, op, bigO, detail, actor: this.actor(), at: new Date().toISOString() };
    this.entries.unshift(entry);
    if (this.entries.length > 150) this.entries.pop();
    if (this.sink) this.sink(entry);
  }
};

/* ============================================================================
   3) STRUKTUR DATA: QUEUE (FIFO)
   Disimpan dengan penunjuk head & tail, sehingga dequeue O(1)
   (tidak memakai Array.shift() yang O(n)).
   ============================================================================ */
class Queue {
  constructor(name = "Queue") { this.name = name; this.items = {}; this.head = 0; this.tail = 0; }

  /** Menambah elemen di BELAKANG antrean. O(1) */
  enqueue(value) {
    this.items[this.tail] = value;
    this.tail++;
    OpLog.record(this.name, "enqueue", "O(1)", label(value));
    return value;
  }
  /** Mengambil & menghapus elemen terDEPAN (yang masuk paling awal). O(1) */
  dequeue() {
    if (this.isEmpty()) { OpLog.record(this.name, "dequeue", "O(1)", "antrean kosong"); return null; }
    const value = this.items[this.head];
    delete this.items[this.head];
    this.head++;
    if (this.head === this.tail) { this.head = 0; this.tail = 0; }
    OpLog.record(this.name, "dequeue", "O(1)", label(value));
    return value;
  }
  /** Melihat elemen terdepan tanpa menghapus. O(1) */
  peek() {
    const value = this.isEmpty() ? null : this.items[this.head];
    OpLog.record(this.name, "peek", "O(1)", value ? label(value) : "antrean kosong");
    return value;
  }
  /** Representasi teks dari depan ke belakang. O(n) */
  display() {
    OpLog.record(this.name, "display", "O(n)", this.size() + " elemen");
    return "FRONT → " + (this.toArray().map(label).join(" → ") || "(kosong)") + " → REAR";
  }
  isEmpty() { return this.tail === this.head; }
  size() { return this.tail - this.head; }
  /** Salinan isi untuk dirender/disimpan. O(n) */
  toArray() { const out = []; for (let i = this.head; i < this.tail; i++) out.push(this.items[i]); return out; }
  /** Memuat ulang dari database (tidak dicatat di log). O(n) */
  load(arr = []) { this.items = {}; this.head = 0; this.tail = 0; for (const v of arr) this.items[this.tail++] = v; return this; }
}

/* ============================================================================
   4) STRUKTUR DATA: SINGLY LINKED LIST
   Setiap node menunjuk node berikutnya; ada head dan tail.
   ============================================================================ */
class ListNode { constructor(data) { this.data = data; this.next = null; } }

class SinglyLinkedList {
  constructor(name = "LinkedList") { this.name = name; this.head = null; this.tail = null; this.length = 0; }

  /** Menyambung node baru di ekor. O(1) karena menyimpan tail */
  append(data) {
    this._link(data);
    OpLog.record(this.name, "append", "O(1)", label(data));
    return data;
  }
  _link(data) {
    const node = new ListNode(data);
    if (!this.head) this.head = this.tail = node;
    else { this.tail.next = node; this.tail = node; }
    this.length++;
  }
  /** Pencarian linear dari head; mengembalikan {data, index, steps}. O(n) */
  _search(id) {
    let cur = this.head, prev = null, index = 0;
    while (cur) {
      if (cur.data.id === id) return { node: cur, prev, index, steps: index + 1 };
      prev = cur; cur = cur.next; index++;
    }
    return { node: null, prev: null, index: -1, steps: index };
  }
  /** Mencari data berdasarkan id. O(n) */
  find(id) {
    const r = this._search(id);
    OpLog.record(this.name, "find", "O(n)", `${id}: ${r.node ? "ditemukan" : "tidak ada"} (${r.steps} node diperiksa)`);
    return r.node ? r.node.data : null;
  }
  /** Mengubah sebagian isi node (mis. tekanan & estimasi). O(n) */
  update(id, changes) {
    const r = this._search(id);
    if (r.node) Object.assign(r.node.data, changes);
    OpLog.record(this.name, "update", "O(n)", `${id}: ${r.node ? "diperbarui" : "tidak ada"} (${r.steps} node diperiksa)`);
    return r.node ? r.node.data : null;
  }
  /** Memutus node dari rantai dengan menyambung prev ke next. O(n) */
  remove(id) {
    const r = this._search(id);
    if (r.node) {
      if (r.prev) r.prev.next = r.node.next; else this.head = r.node.next;
      if (r.node === this.tail) this.tail = r.prev;
      this.length--;
    }
    OpLog.record(this.name, "remove", "O(n)", `${id}: ${r.node ? "dihapus" : "tidak ada"} (${r.steps} node diperiksa)`);
    return r.node ? r.node.data : null;
  }
  /** Representasi teks rantai node. O(n) */
  display() {
    OpLog.record(this.name, "display", "O(n)", this.length + " node");
    return "HEAD → " + (this.toArray().map(d => `[${label(d)}]`).join(" → ") || "(kosong)") + " → NULL";
  }
  toArray() { const out = []; for (let c = this.head; c; c = c.next) out.push(c.data); return out; }
  load(arr = []) { this.head = this.tail = null; this.length = 0; for (const v of arr) this._link(v); return this; }
}

/* ============================================================================
   5) STRUKTUR DATA: STACK (LIFO)
   ============================================================================ */
class Stack {
  constructor(name = "Stack") { this.name = name; this.items = {}; this.count = 0; }

  /** Menaruh elemen di puncak tumpukan. O(1) */
  push(value) {
    this.items[this.count] = value;
    this.count++;
    OpLog.record(this.name, "push", "O(1)", label(value));
    return value;
  }
  /** Mengambil & menghapus elemen puncak (yang terakhir masuk). O(1) */
  pop() {
    if (this.isEmpty()) { OpLog.record(this.name, "pop", "O(1)", "stack kosong"); return null; }
    this.count--;
    const value = this.items[this.count];
    delete this.items[this.count];
    OpLog.record(this.name, "pop", "O(1)", label(value));
    return value;
  }
  /** Melihat puncak tanpa menghapus. O(1) */
  peek() {
    const value = this.isEmpty() ? null : this.items[this.count - 1];
    OpLog.record(this.name, "peek", "O(1)", value ? label(value) : "stack kosong");
    return value;
  }
  /** Representasi teks dari puncak ke dasar. O(n) */
  display() {
    OpLog.record(this.name, "display", "O(n)", this.count + " elemen");
    return "TOP → " + (this.toArray().reverse().map(label).join(" | ") || "(kosong)") + " | BOTTOM";
  }
  isEmpty() { return this.count === 0; }
  size() { return this.count; }
  toArray() { const out = []; for (let i = 0; i < this.count; i++) out.push(this.items[i]); return out; } // dasar → puncak
  load(arr = []) { this.items = {}; this.count = 0; for (const v of arr) this.items[this.count++] = v; return this; }
}

/* ============================================================================
   6) STRUKTUR DATA: TREE HIERARKI PIPA + REKURSI
   IPA → Pipa Induk → Zona Distrik → Sub-Blok Pelanggan
   ============================================================================ */
class PipeTreeNode {
  constructor(id, name, type, kk = 0, warga = 0) {
    Object.assign(this, { id, name, type, kk, warga, damaged: false });
    this.children = [];
  }
  addChild(node) { this.children.push(node); return node; }
}

class PipeTree {
  constructor(root) { this.root = root; this.name = "PipeTree"; }

  /** REKURSIF: pencarian depth-first berdasarkan id. O(n) */
  find(id, node = this.root) {
    if (node.id === id) return node;                 // basis: ketemu
    for (const child of node.children) {
      const found = this.find(id, child);            // rekursi ke tiap anak
      if (found) return found;
    }
    return null;                                     // basis: tidak ada di cabang ini
  }

  /**
   * REKURSIF: menghitung warga terdampak bila sebuah node rusak.
   * Basis    : node daun (sub-blok) → kembalikan datanya sendiri.
   * Rekursif : node lain → jumlahkan hasil semua anaknya. O(k), k = node di subtree
   */
  calculateImpact(node, depth = 0, trace = []) {
    trace.push(`${"  ".repeat(depth)}→ calculateImpact("${node.name}")`);
    const result = { kk: 0, warga: 0, areas: [] };
    if (node.children.length === 0) {
      result.kk = node.kk; result.warga = node.warga; result.areas.push(node.name);
    } else {
      for (const child of node.children) {
        const sub = this.calculateImpact(child, depth + 1, trace);
        result.kk += sub.kk; result.warga += sub.warga; result.areas.push(...sub.areas);
      }
    }
    trace.push(`${"  ".repeat(depth)}← return ${result.warga} warga`);
    result.trace = trace;
    return result;
  }

  /** Dijalankan dari UI: cari node lalu hitung dampaknya (dicatat di log). */
  impactOf(id) {
    const node = this.find(id);
    if (!node) return null;
    const result = this.calculateImpact(node);
    OpLog.record(this.name, "find + calculateImpact (rekursif)", "O(n) + O(k)", `${node.name}: ${result.warga} warga, ${result.areas.length} sub-blok`);
    return result;
  }

  /** REKURSIF: total dampak semua node rusak tanpa hitung ganda. O(n) */
  totalAffected(node = this.root, parentDamaged = false) {
    const down = parentDamaged || node.damaged;      // status rusak diwariskan ke bawah
    if (node.children.length === 0)
      return down ? { kk: node.kk, warga: node.warga, areas: [node.name] } : { kk: 0, warga: 0, areas: [] };
    return node.children.reduce((acc, c) => {
      const r = this.totalAffected(c, down);
      return { kk: acc.kk + r.kk, warga: acc.warga + r.warga, areas: acc.areas.concat(r.areas) };
    }, { kk: 0, warga: 0, areas: [] });
  }

  /** Menandai / memulihkan node. O(n) untuk pencarian */
  setDamaged(id, value) {
    const node = this.find(id);
    if (node) { node.damaged = value; OpLog.record(this.name, value ? "tandai rusak" : "pulihkan", "O(n)", node.name); }
    return node;
  }

  /** REKURSIF: kumpulkan semua node (preorder). O(n) */
  traverse(node = this.root, depth = 0, out = []) {
    out.push({ node, depth });
    node.children.forEach(c => this.traverse(c, depth + 1, out));
    return out;
  }
  /** Representasi teks pohon. O(n) */
  display() {
    OpLog.record(this.name, "display (traversal preorder)", "O(n)");
    return this.traverse().map(({ node, depth }) => `${"   ".repeat(depth)}${depth ? "└─ " : ""}${node.name}${node.damaged ? "  [RUSAK]" : ""}`).join("\n");
  }
}

/* ============================================================================
   7) MIN-HEAP (priority queue pendukung Dijkstra)
   ============================================================================ */
class MinHeap {
  constructor() { this.data = []; }
  /** Sisipkan lalu naikkan (sift-up). O(log n) */
  push(item) {
    const a = this.data; a.push(item);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p].dist <= a[i].dist) break;
      [a[p], a[i]] = [a[i], a[p]]; i = p;
    }
  }
  /** Ambil jarak terkecil lalu turunkan (sift-down). O(log n) */
  pop() {
    const a = this.data, top = a[0], last = a.pop();
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        let m = i; const l = 2 * i + 1, r = l + 1;
        if (l < a.length && a[l].dist < a[m].dist) m = l;
        if (r < a.length && a[r].dist < a[m].dist) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]]; i = m;
      }
    }
    return top;
  }
  get size() { return this.data.length; }
}

/* ============================================================================
   8) STRUKTUR DATA: GRAPH (Adjacency List) + DIJKSTRA
   Graf tak berarah berbobot; bobot = jarak jalan dalam km.
   ============================================================================ */
/** Kondisi ruas jalan: pengali bobot (penalti jarak/waktu) untuk Dijkstra. "tutup" = ruas dinonaktifkan. */
const TRAFFIC = {
  normal: { label: "Normal", factor: 1 },
  macet: { label: "Macet / Perlintasan KA", factor: 2.5 },
  tutup: { label: "Ditutup / Banjir", factor: Infinity }
};

class WaterGraph {
  constructor() { this.name = "WaterGraph"; this.vertices = new Map(); this.adj = new Map(); this.base = new Map(); this.cond = new Map(); }

  /** O(1) */
  addVertex(id, info) {
    this.vertices.set(id, { id, ...info });
    if (!this.adj.has(id)) this.adj.set(id, []);
  }
  /** Tambah atau ubah bobot jalan dua arah. O(deg) */
  addEdge(a, b, km, log = false) {
    this._set(a, b, km); this._set(b, a, km);
    if (log) OpLog.record(this.name, "addEdge", "O(deg)", `${a} ↔ ${b} = ${km} km`);
  }
  _set(from, to, km) {
    const e = this.adj.get(from).find(x => x.to === to);
    if (e) e.km = km; else this.adj.get(from).push({ to, km });
  }
  /** Menutup/menghapus jalan. O(deg) */
  removeEdge(a, b) {
    this.adj.set(a, this.adj.get(a).filter(e => e.to !== b));
    this.adj.set(b, this.adj.get(b).filter(e => e.to !== a));
    OpLog.record(this.name, "removeEdge", "O(deg)", `${a} ↔ ${b}`);
  }
  hasEdge(a, b) { return this.adj.get(a).some(e => e.to === b); }

  /* ---- Perluasan: ruas jalan dengan kondisi lalu lintas dinamis ---- */
  key(a, b) { return a < b ? a + "|" + b : b + "|" + a; }
  /** Mendaftarkan ruas dengan jarak asli (kondisi normal). O(deg) */
  addRoad(a, b, km) { this.base.set(this.key(a, b), km); this.addEdge(a, b, km); }
  /** Mengubah kondisi ruas: bobot = jarak × penalti; "tutup" melepas ruas dari adjacency list. O(deg) */
  setCondition(a, b, cond, log = true) {
    const k = this.key(a, b), km = this.base.get(k);
    if (km === undefined || !TRAFFIC[cond]) return false;
    if (cond === "normal") this.cond.delete(k); else this.cond.set(k, cond);
    if (cond === "tutup") {
      this.adj.set(a, this.adj.get(a).filter(e => e.to !== b));
      this.adj.set(b, this.adj.get(b).filter(e => e.to !== a));
    } else this.addEdge(a, b, Math.round(km * TRAFFIC[cond].factor * 100) / 100);
    if (log) OpLog.record(this.name, "setCondition", "O(deg)", `${a} ↔ ${b} = ${TRAFFIC[cond].label}`);
    return true;
  }
  conditionOf(a, b) { return this.cond.get(this.key(a, b)) || "normal"; }
  /** Semua ruas (termasuk yang ditutup) untuk digambar. O(E) */
  roads() { return [...this.base].map(([k, km]) => { const [a, b] = k.split("|"); return { a, b, km, cond: this.cond.get(k) || "normal" }; }); }
  /** Daftar jalan unik. O(V+E) */
  edges() {
    const out = [];
    for (const [from, list] of this.adj) for (const e of list) if (from < e.to) out.push({ a: from, b: e.to, km: e.km });
    return out;
  }
  /**
   * DIJKSTRA — rute terpendek (bobot tidak boleh negatif).
   * 1. jarak asal = 0, lainnya = tak hingga
   * 2. ambil simpul berjarak terkecil dari min-heap
   * 3. "relaksasi": perbarui jarak tetangga bila lewat simpul ini lebih dekat
   * 4. ulangi sampai tujuan diambil, lalu telusuri balik lewat prev[]
   * Kompleksitas O((V + E) log V)
   */
  dijkstra(start, end) {
    const dist = {}, prev = {}, visited = new Set(), steps = [], heap = new MinHeap();
    for (const id of this.vertices.keys()) dist[id] = Infinity;
    dist[start] = 0; heap.push({ id: start, dist: 0 });

    while (heap.size) {
      const { id } = heap.pop();
      if (visited.has(id)) continue;                 // entri usang di heap
      visited.add(id);
      const updates = [];
      steps.push({ visit: id, dist: dist[id], updates });
      if (id === end) break;
      for (const { to, km } of this.adj.get(id)) {
        const alt = Math.round((dist[id] + km) * 100) / 100;
        if (!visited.has(to) && alt < dist[to]) {
          dist[to] = alt; prev[to] = id;
          heap.push({ id: to, dist: alt });
          updates.push(`${to}=${alt}`);
        }
      }
    }
    const path = [];
    if (dist[end] !== Infinity) for (let v = end; v !== undefined; v = prev[v]) path.unshift(v);
    OpLog.record(this.name, "dijkstra", "O((V+E) log V)", path.length ? `${path.join(" → ")} (${dist[end]} km)` : "tidak ada rute");
    return { path, distance: dist[end], steps };
  }
  /** Representasi teks adjacency list. O(V+E) */
  display() {
    OpLog.record(this.name, "display", "O(V+E)");
    return [...this.adj].map(([id, l]) => `${id} → ${l.map(e => `${e.to}(${e.km})`).join(", ") || "-"}`).join("\n");
  }
}

/* ============================================================================
   9) DATA MASTER — Surabaya Selatan (sekitar Jl. Ketintang)
   CATATAN: nama wilayah/jalan nyata, tetapi jumlah KK, jarak, dan koordinat peta
   adalah PERKIRAAN ILUSTRATIF untuk demo, bukan data resmi PDAM Surya Sembada.
   Estimasi warga = KK × 3,6 jiwa/KK.
   ============================================================================ */
function buildTree() {
  const N = (...a) => new PipeTreeNode(...a);
  const root = N("IPAM", "IPAM Karangpilang & IPAM Ngagel", "IPA");
  // [id pipa induk, nama, [ [id zona, nama zona, [[sub-blok, KK], ...]], ... ]]
  const sectors = [
    ["PI-KTG", "Pipa Induk Jl. Ketintang", [
      ["ZD-KTB", "Ketintang Barat", [["Jl. Ketintang Barat – Blok Utara", 410], ["Jl. Ketintang Barat – Blok Selatan", 365]]],
      ["ZD-KBR", "Ketintang Baru / Area Kampus", [["Jl. Ketintang Baru – Hunian & Kos", 520], ["Area Kampus Ketintang (asrama, kantin)", 240]]],
      ["ZD-KMD", "Ketintang Madya", [["Jl. Ketintang Madya – Blok A", 330], ["Jl. Ketintang Madya – Blok B", 295]]]]],
    ["PI-WNK", "Pipa Induk Wonokromo & Jetis", [
      ["ZD-JTK", "Jetis Kulon", [["Jl. Jetis Kulon – Blok Utara", 380], ["Jl. Jetis Kulon – Blok Selatan", 345]]],
      ["ZD-RYL", "Royal Plaza / Wonokromo", [["Kawasan Royal Plaza & pertokoan", 160], ["Pemukiman Wonokromo", 610]]]]],
    ["PI-AYN", "Pipa Induk Koridor A. Yani & Timur", [
      ["ZD-AYN", "Jl. Ahmad Yani", [["Jl. Ahmad Yani – Segmen Utara", 290], ["Jl. Ahmad Yani – Segmen Selatan", 310]]],
      ["ZD-MRG", "Margorejo", [["Margorejo – Blok A", 350], ["Margorejo – Blok B", 320]]],
      ["ZD-JMS", "Jemursari", [["Jemursari – Blok A", 405], ["Jemursari – Blok B", 380]]],
      ["ZD-SWK", "Siwalankerto", [["Siwalankerto – Blok A", 440], ["Siwalankerto – Blok B", 395]]]]],
    ["PI-BRT", "Pipa Induk Barat & Selatan", [
      ["ZD-KRH", "Karah", [["Jl. Karah – Blok A", 360], ["Jl. Karah – Blok B", 330]]],
      ["ZD-JBG", "Jambangan", [["Jambangan – Blok A", 450], ["Jambangan – Blok B", 385]]],
      ["ZD-GYS", "Gayungsari / Gayungan", [["Gayungsari – Blok A", 340], ["Gayungan – Blok B", 300]]],
      ["ZD-GNS", "Gunungsari", [["Gunungsari – Blok A", 310], ["Gunungsari – Blok B", 280]]],
      ["ZD-MNL", "Menanggal", [["Menanggal – Blok A", 370], ["Menanggal – Blok B", 335]]]]]
  ];
  for (const [pid, pname, zones] of sectors) {
    const p = root.addChild(N(pid, pname, "Pipa Induk"));
    for (const [zid, zname, blocks] of zones) {
      const z = p.addChild(N(zid, zname, "Zona Distrik"));
      blocks.forEach(([name, kk], i) => z.addChild(N(`${zid}-${i + 1}`, name, "Sub-Blok", kk, Math.round(kk * 3.6))));
    }
  }
  return new PipeTree(root);
}

/* Simpul peta: [id, nama, jenis, x, y]. Koordinat SVG (800×540): Utara di atas, Timur di kanan. */
const VERTICES = [
  ["P1", "IPAM Ngagel", "posko", 680, 55],
  ["P2", "IPAM Karangpilang", "posko", 110, 430],
  ["P3", "Posko Siaga Ketintang", "posko", 420, 235],
  ["Z-KT", "Ketintang", "zona", 465, 165],
  ["Z-WK", "Wonokromo / Jetis", "zona", 575, 105],
  ["Z-AY", "Ahmad Yani", "zona", 545, 225],
  ["Z-MR", "Margorejo", "zona", 660, 205],
  ["Z-JM", "Jemursari", "zona", 690, 285],
  ["Z-SW", "Siwalankerto", "zona", 710, 375],
  ["Z-MN", "Menanggal", "zona", 500, 305],
  ["Z-GY", "Gayungsari", "zona", 400, 370],
  ["Z-JB", "Jambangan", "zona", 300, 290],
  ["Z-KR", "Karah", "zona", 330, 185],
  ["Z-GS", "Gunungsari", "zona", 195, 215],
  ["S-JY", "Simpang Joyoboyo", "simpang", 490, 70],
  ["S-JG", "Jembatan Jagir", "simpang", 640, 130]
];
/* Ruas jalan: [simpul A, simpul B, jarak km, melintasi rel KA?] */
const ROADS = [
  ["P3", "Z-KT", 0.6], ["Z-KT", "Z-AY", 1.2], ["Z-KT", "Z-KR", 1.5], ["Z-KT", "Z-WK", 2.2], ["Z-KT", "S-JY", 2.3], ["S-JY", "Z-WK", 1.3],
  ["P3", "Z-MN", 1.3], ["P3", "Z-KR", 1.4], ["P3", "Z-GY", 2.1], ["Z-AY", "Z-MN", 1.5],
  ["Z-AY", "Z-MR", 1.1, 1], ["Z-AY", "Z-JM", 2.0, 1], ["Z-AY", "P1", 2.6, 1], ["P1", "Z-WK", 1.8], ["P1", "S-JG", 1.2],
  ["S-JG", "Z-MR", 2.0], ["Z-MR", "Z-JM", 1.4], ["Z-JM", "Z-SW", 1.6], ["Z-MN", "Z-JM", 2.6, 1], ["Z-MN", "Z-GY", 2.2],
  ["Z-GY", "Z-JB", 2.0], ["Z-JB", "Z-KR", 1.7], ["Z-KR", "Z-GS", 2.4], ["Z-GS", "Z-JB", 2.6], ["Z-GS", "P2", 4.4], ["Z-JB", "P2", 4.8]
];
/* Zona peta → zona distrik pada PipeTree (dipakai menghitung warga terdampak per zona peta) */
const ZONE_TREE = {
  "Z-KT": ["ZD-KTB", "ZD-KBR", "ZD-KMD"], "Z-WK": ["ZD-JTK", "ZD-RYL"], "Z-AY": ["ZD-AYN"], "Z-MR": ["ZD-MRG"], "Z-JM": ["ZD-JMS"],
  "Z-SW": ["ZD-SWK"], "Z-KR": ["ZD-KRH"], "Z-JB": ["ZD-JBG"], "Z-GY": ["ZD-GYS"], "Z-GS": ["ZD-GNS"], "Z-MN": ["ZD-MNL"]
};
/* ============================================================================
   10) STATE APLIKASI — struktur data adalah sumber data utama
   ============================================================================ */
const reportQueue = new Queue("Queue Laporan");
const waterQueue  = new Queue("Queue Air");
const repairList  = new SinglyLinkedList("LinkedList Perbaikan");
const historyStack = new Stack("Stack Riwayat");
const closedStack  = new Stack("Stack Penutupan");
const statusStack  = new Stack("Stack Status Tiket");
const STATUS_FLOW = ["Ditugaskan", "Survey Lokasi", "Penggantian Pipa", "Selesai"];
const tree = buildTree();
const graph = new WaterGraph();
const baseline = new WaterGraph();          // jaringan normal (pembanding rute)
baseline.name = "WaterGraph (rute normal)";
let users = {}, reports = {}, requests = {}, seq = { R: 0, A: 0, G: 0 }, rev = 0;

/** Label singkat elemen untuk log dan display() */
function label(v) { return v && typeof v === "object" ? (v.id || v.ticket || v.text || "item") : String(v); }
const nowISO = (offsetMin = 0) => new Date(Date.now() + offsetMin * 60000).toISOString();

/* ---------- SHA-256 (JavaScript murni agar jalan di file:// maupun http) ---------- */
function sha256(text) {
  const rot = (x, n) => (x >>> n) | (x << (32 - n));
  const primes = []; for (let n = 2; primes.length < 64; n++) if (primes.every(p => n % p)) primes.push(n);
  const frac = x => ((x - Math.floor(x)) * 4294967296) >>> 0;
  const K = primes.map(p => frac(Math.cbrt(p))), H = primes.slice(0, 8).map(p => frac(Math.sqrt(p)));
  const bytes = [...new TextEncoder().encode(text)], bits = bytes.length * 8;
  bytes.push(128); while (bytes.length % 64 !== 56) bytes.push(0);
  for (let i = 7; i >= 0; i--) bytes.push(Math.floor(bits / 2 ** (i * 8)) & 255);
  for (let o = 0; o < bytes.length; o += 64) {
    const w = [];
    for (let i = 0; i < 64; i++) {
      if (i < 16) w[i] = (bytes[o + 4 * i] << 24) | (bytes[o + 4 * i + 1] << 16) | (bytes[o + 4 * i + 2] << 8) | bytes[o + 4 * i + 3];
      else {
        const s0 = rot(w[i - 15], 7) ^ rot(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = rot(w[i - 2], 17) ^ rot(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    [a, b, c, d, e, f, g, h].forEach((v, i) => H[i] = (H[i] + v) >>> 0);
  }
  return H.map(v => v.toString(16).padStart(8, "0")).join("");
}
const randomHex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, "0")).join("");
/** Hash bersalt dengan pengulangan. Catatan: tetap bukan pengganti autentikasi server. */
function hashSecret(secret, salt) { let h = salt + ":" + secret; for (let i = 0; i < 500; i++) h = sha256(salt + h); return h; }

const ROLES = {
  warga:   { label: "Warga Pelapor",     home: "portal" },
  teknisi: { label: "Teknisi Lapangan", home: "perbaikan" },
  sopir:   { label: "Sopir Tangki Air",  home: "tugas" },
  admin:   { label: "Admin Operator",    home: "dashboard" }
};
const DEMO_USERS = [
  ["u-warga", "warga", "warga@demo.id", "Warga Demo", "warga"],
  ["u-teknisi", "teknisi", "teknisi@demo.id", "Andi Pratama", "teknisi"],
  ["u-sopir", "sopir", "sopir@demo.id", "Joko Susilo", "sopir"],
  ["u-admin", "admin", "admin@demo.id", "Rina Wulandari", "admin"]
];
function demoUsers() {
  return Object.fromEntries(DEMO_USERS.map(([id, username, email, name, role]) => {
    const salt = "demo-" + id;
    return [id, { id, username, email, name, role, salt, hash: hashSecret(DEMO_PASSWORD, salt), rcHash: "", active: true, demo: true, createdAt: nowISO(-10000) }];
  }));
}

/* ---------- Graf: membangun dari data master + kondisi jalan tersimpan ---------- */
function buildGraph(g, cond = {}) {
  g.vertices.clear(); g.adj.clear(); g.base.clear(); g.cond.clear();
  VERTICES.forEach(([id, name, type, x, y]) => g.addVertex(id, { name, type, x, y }));
  ROADS.forEach(([a, b, km]) => g.addRoad(a, b, km));
  Object.entries(cond).forEach(([k, c]) => { const [a, b] = k.split("|"); g.setCondition(a, b, c, false); });
}
/** Statistik lintasan: jarak asli (km) dan ETA (menit) = bobot terpenalti ÷ kecepatan normal. */
function pathStats(path, g = graph) {
  let km = 0, eff = 0; const segs = [];
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], base = g.base.get(g.key(a, b)), cond = g.conditionOf(a, b);
    km += base; eff += base * TRAFFIC[cond].factor; segs.push({ a, b, km: base, cond });
  }
  return { km: Math.round(km * 10) / 10, eta: path.length > 1 ? Math.max(1, Math.ceil(eff / NORMAL_KMH * 60)) : 0, segs };
}
/** Menjalankan Dijkstra pada kondisi jalan saat ini DAN pada jaringan normal (pembanding). */
function computeRoute(from, to) {
  const cur = graph.dijkstra(from, to), nor = baseline.dijkstra(from, to);
  return { from, to, ...cur, stats: pathStats(cur.path), normal: { ...nor, stats: pathStats(nor.path, baseline) }, same: cur.path.join() === nor.path.join() };
}
const affectedSet = () => new Set(tree.totalAffected().areas);
/** Warga terdampak per zona peta. Total zona dihitung REKURSIF oleh PipeTree.calculateImpact(). */
function zoneImpact(vid, affected = affectedSet()) {
  let total = 0, hit = 0, kk = 0;
  for (const zid of ZONE_TREE[vid] || []) {
    const zone = tree.find(zid);
    total += tree.calculateImpact(zone).warga;
    for (const { node } of tree.traverse(zone)) if (!node.children.length && affected.has(node.name)) { hit += node.warga; kk += node.kk; }
  }
  return { total, hit, kk };
}
function tankerNeed(warga) { const liters = warga * LITER_PER_ORANG; return { liters, trucks: Math.ceil(liters / TANKI_LITER) }; }

/* ---------- Urgensi otomatis: Normal / Siaga / Kritis ---------- */
const SEV_WEIGHT = { Rendah: 0.5, Sedang: 1, Tinggi: 1.5 };
/** Skor = warga di sub-blok (rekursi PipeTree) × bobot keparahan. Pipa yang sudah ditandai rusak = Kritis. */
function reportUrgency(r, affected = affectedSet()) {
  const node = tree.find(r.node);
  if (!node) return { level: "Normal", warga: 0 };
  const warga = tree.calculateImpact(node).warga, score = warga * (SEV_WEIGHT[r.severity] ?? 1);
  return { warga, level: affected.has(node.name) || score >= 1500 ? "Kritis" : score >= 700 ? "Siaga" : "Normal" };
}
function requestUrgency(q, affected = affectedSet()) {
  const z = zoneImpact(q.zone, affected);
  return { warga: z.hit, level: z.hit >= 1500 ? "Kritis" : z.hit > 0 ? "Siaga" : "Normal" };
}

/* ---------- Skenario demo 1-klik ---------- */
const SCENARIOS = {
  ketintang: {
    title: "Pipa Induk Jl. Ketintang Pecah & Jl. A. Yani Macet",
    desc: "5 laporan warga masuk Queue, Pipa Induk Jl. Ketintang ditandai rusak di Tree, seluruh ruas Jl. A. Yani macet di Graph. Rute demo: IPAM Ngagel → Ketintang.",
    reports: [
      ["Pak Hendra", "ZD-KTB-1", "Tinggi", "Pipa induk Jl. Ketintang Barat pecah, air menyembur setinggi 2 meter."],
      ["Bu Lastri", "ZD-KTB-2", "Tinggi", "Air mati total sejak subuh, warga antre air di musala."],
      ["Rizky (mahasiswa)", "ZD-KBR-1", "Sedang", "Air kos keruh dan sangat kecil."],
      ["Satpam Kampus", "ZD-KBR-2", "Tinggi", "Asrama dan kantin kampus tanpa air."],
      ["Bu Retno", "ZD-KMD-1", "Sedang", "Tekanan air sangat lemah sejak malam."]
    ],
    water: [["Ketua RW Ketintang Barat", "Z-KT", 10000, "Posko warga RW 01"], ["Pengelola Asrama Kampus", "Z-KT", 8000, "Asrama putra dan putri"]],
    repairs: [["ZD-KTB-1", 0.3, 360, "Pipa induk pecah — katup diisolasi"]],
    damaged: ["PI-KTG"],
    roads: [["Z-KT", "Z-AY", "macet"], ["Z-AY", "Z-MN", "macet"], ["Z-AY", "Z-MR", "macet"], ["Z-AY", "Z-JM", "macet"], ["Z-AY", "P1", "macet"]],
    from: "P1", to: "Z-KT", impact: "PI-KTG"
  },
  banjir: {
    title: "Banjir Karah–Jambangan & Pipa Jambangan Retak",
    desc: "3 laporan masuk Queue, zona Jambangan ditandai rusak, ruas Karah–Jambangan ditutup banjir. Rute demo: Posko Siaga Ketintang → Jambangan.",
    reports: [
      ["Pak Yusuf", "ZD-JBG-1", "Tinggi", "Genangan banjir dan pipa retak, air keruh."],
      ["Bu Sari", "ZD-JBG-2", "Sedang", "Air hanya mengalir tengah malam."],
      ["Pak Darmo", "ZD-KRH-2", "Sedang", "Rembesan di bawah jalan yang tergenang."]
    ],
    water: [["Puskesmas Jambangan", "Z-JB", 12000, "Layanan kesehatan, prioritas"]],
    repairs: [],
    damaged: ["ZD-JBG"],
    roads: [["Z-KR", "Z-JB", "tutup"], ["P3", "Z-KR", "macet"]],
    from: "P3", to: "Z-JB", impact: "ZD-JBG"
  }
};

function seedState() {
  const rp = (id, ownerId, name, node, desc, severity, status, ago) => ({ id, ownerId, name, node, desc, severity, status, createdAt: nowISO(-ago) });
  const r = [
    rp("R-001", "", "Siti Rahma", "ZD-KRH-1", "Pipa pecah di depan gang Jl. Karah, jalan tergenang.", "Tinggi", "Diperbaiki", 300),
    rp("R-002", "", "Budi Santoso", "ZD-JTK-2", "Rembesan di sambungan dekat musala Jetis Kulon.", "Sedang", "Menunggu", 140),
    rp("R-003", "u-warga", "Warga Demo", "ZD-KBR-1", "Air kos di Jl. Ketintang Baru mati sejak pagi, ada semburan di gang.", "Tinggi", "Menunggu", 75),
    rp("R-004", "", "Dewi Lestari", "ZD-MNL-1", "Meteran bocor kecil di Menanggal.", "Rendah", "Menunggu", 20)
  ];
  const wr = (id, ownerId, name, zone, liters, note, ago) => ({ id, ownerId, name, zone, liters, note, status: "Menunggu", createdAt: nowISO(-ago) });
  const w = [
    wr("A-001", "", "Ketua RW Karah", "Z-KR", 5000, "Blok A tanpa air", 180),
    wr("A-002", "u-warga", "Warga Demo", "Z-KT", 8000, "Kos dan asrama butuh pasokan", 60),
    wr("A-003", "", "Puskesmas Jambangan", "Z-JB", 4000, "Layanan kesehatan", 15)
  ];
  return {
    rev: 1, seq: { R: 4, A: 3, G: 1 },
    users: demoUsers(),
    reports: Object.fromEntries(r.map(x => [x.id, x])),
    requests: Object.fromEntries(w.map(x => [x.id, x])),
    reportQueue: ["R-002", "R-003", "R-004"].map(id => ({ id })),
    waterQueue: w.map(x => ({ id: x.id })),
    repairs: [{ id: "G-001", reportId: "R-001", node: "ZD-KRH-1", location: "Jl. Karah – Blok A", pressure: 0.8, eta: nowISO(150), note: "Penggantian sambungan" }],
    history: [{ id: "R-001", text: "R-001: Menunggu → Diperbaiki", by: "Andi Pratama", at: nowISO(-250) }],
    closed: [],
    damaged: ["ZD-KRH-1"],
    cond: {}
  };
}

function hydrate(s) {
  rev = s.rev || 0;
  seq = { R: 0, A: 0, G: 0, ...(s.seq || {}) };
  users = s.users || demoUsers(); reports = s.reports || {}; requests = s.requests || {};
  reportQueue.load(s.reportQueue); waterQueue.load(s.waterQueue);
  repairList.load(s.repairs); historyStack.load(s.history); closedStack.load(s.closed); statusStack.load(s.statusLog);
  const damaged = new Set(s.damaged || []);
  tree.traverse().forEach(({ node }) => node.damaged = damaged.has(node.id));
  buildGraph(graph, s.cond || {}); buildGraph(baseline, {});
}
function serialize() {
  return {
    rev, seq, users, reports, requests,
    reportQueue: reportQueue.toArray(), waterQueue: waterQueue.toArray(),
    repairs: repairList.toArray(), history: historyStack.toArray(), closed: closedStack.toArray(), statusLog: statusStack.toArray(),
    damaged: tree.traverse().filter(x => x.node.damaged).map(x => x.node.id),
    cond: Object.fromEntries(graph.cond)
  };
}

/* ============================================================================
   11) PENYIMPANAN: Firebase RTDB atau fallback LocalStorage
   ============================================================================ */
const store = {
  mem: {},
  get(k) { try { return localStorage.getItem(k); } catch (e) { return this.mem[k] ?? null; } },
  set(k, v) { this.mem[k] = v; try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
  del(k) { delete this.mem[k]; try { localStorage.removeItem(k); } catch (e) { /* diblokir */ } }
};
const parse = raw => { try { return JSON.parse(raw); } catch (e) { return null; } };

const DB = {
  mode: "local", ref: null, logRef: null, online: true,

  async init() {
    const c = DB_CONFIG.firebase;
    if (c.apiKey && c.databaseURL && window.firebase) {
      try {
        firebase.initializeApp(c);
        const root = firebase.database();
        this.ref = root.ref(DB_CONFIG.path);
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error("timeout koneksi")), 8000);
          let first = true;
          this.ref.on("value", snap => {
            const raw = snap.val();
            if (raw) { const s = JSON.parse(raw); if (first || s.rev !== rev) { hydrate(s); if (!first) render(); } }
            else { const s = seedState(); hydrate(s); this.ref.set(JSON.stringify(s)).catch(reject); }
            if (first) { first = false; clearTimeout(timer); resolve(); }
          }, err => { clearTimeout(timer); reject(err); });
        });
        this.mode = "firebase";
        root.ref(".info/connected").on("value", s => { this.online = !!s.val(); updateStatus(); });
        this.logRef = root.ref(DB_CONFIG.logPath);
        OpLog.entries = [];
        this.logRef.limitToLast(150).on("child_added", s => {
          OpLog.entries.unshift(s.val());
          OpLog.entries.sort((a, b) => b.at.localeCompare(a.at));
          OpLog.entries.length = Math.min(OpLog.entries.length, 150);
          scheduleLiveRefresh();
        });
        OpLog.sink = e => this.logRef.push(e);
        // push() memicu child_added secara lokal, jadi buang salinan memori agar tidak ganda
        OpLog.record = function (struct, op, bigO, detail = "") { this.sink({ struct, op, bigO, detail, actor: this.actor(), at: new Date().toISOString() }); };
        return;
      } catch (e) {
        if (this.ref) this.ref.off();
        console.warn("Firebase gagal, memakai LocalStorage:", e);
        toast("Firebase gagal terhubung. Beralih ke mode Demo.", false);
      }
    }
    this.mode = "local";
    this.loadLocal();
    this.loadLog();
    OpLog.sink = () => store.set(DB_CONFIG.logKey, JSON.stringify(OpLog.entries));
  },
  loadLocal() {
    const s = parse(store.get(DB_CONFIG.localKey));
    if (s && s.users && s.reports) hydrate(s);
    else { const seed = seedState(); hydrate(seed); store.set(DB_CONFIG.localKey, JSON.stringify(seed)); }
  },
  loadLog() { const l = parse(store.get(DB_CONFIG.logKey)); OpLog.entries = Array.isArray(l) ? l : []; },

  /** Menyimpan state. Mengembalikan Promise<boolean> (true bila tersimpan). */
  save() {
    const base = rev;
    rev = base + 1;
    const json = JSON.stringify(serialize());
    if (this.mode === "local") {
      if (!store.set(DB_CONFIG.localKey, json)) toast("Penyimpanan browser tidak tersedia; data hanya sementara.", false);
      return Promise.resolve(true);
    }
    return new Promise(resolve => {
      this.ref.transaction(cur => {
        if (cur && JSON.parse(cur).rev !== base) return;   // batal: sudah diubah pengguna lain
        return json;
      }, (err, committed, snap) => {
        const ok = !err && committed;
        if (!ok && snap && snap.val()) hydrate(JSON.parse(snap.val()));
        resolve(ok);
      }, false);
    });
  }
};
window.addEventListener("storage", e => {
  if (e.key === DB_CONFIG.sessionKey) { Auth.restore(); render(); return; }
  if (DB.mode !== "local") return;
  if (e.key === DB_CONFIG.localKey) { DB.loadLocal(); render(); }
  if (e.key === DB_CONFIG.logKey) { DB.loadLog(); scheduleLiveRefresh(); }
});

/* ============================================================================
   12) AUTENTIKASI & SESI
   Sesi menyimpan id pengguna + sidik password, sehingga sesi gugur bila
   password diganti, akun dinonaktifkan, atau akun dihapus.
   ============================================================================ */
const Auth = {
  session: null,
  user() {
    const s = this.session, u = s && users[s.uid];
    return u && u.active && u.hash.slice(0, 16) === s.stamp ? u : null;
  },
  start(u) { this.session = { uid: u.id, stamp: u.hash.slice(0, 16) }; store.set(DB_CONFIG.sessionKey, JSON.stringify(this.session)); },
  restore() { this.session = parse(store.get(DB_CONFIG.sessionKey)); },
  logout() { this.session = null; store.del(DB_CONFIG.sessionKey); },
  findByLogin(login) {
    const k = login.trim().toLowerCase();
    return Object.values(users).find(u => u.username === k || u.email === k) || null;
  }
};
OpLog.actor = () => { const u = Auth.user(); return u ? `${u.name} (${u.role})` : "Pengunjung"; };

/* ============================================================================
   13) AKSI BISNIS (hak akses diperiksa di setiap aksi)
   ============================================================================ */
const me = () => Auth.user();
function need(...roles) {
  const u = me();
  if (!u) throw new Error("Sesi berakhir. Silakan masuk kembali.");
  if (u.role !== "admin" && !roles.includes(u.role)) throw new Error("Akun Anda tidak memiliki akses untuk tindakan ini.");
  return u;
}
const nextId = p => `${p}-${String(++seq[p]).padStart(3, "0")}`;
const nodeName = id => (tree.find(id) || {}).name || id;
const addHistory = (id, text) => historyStack.push({ id, text: `${id}: ${text}`, by: me().name, at: nowISO() });
function checkPressure(v) {
  const n = Number(v);
  if (v === "" || !Number.isFinite(n) || n < 0 || n > 10) throw new Error("Tekanan harus 0–10 Bar.");
  return n;
}
function checkEta(v) { const d = new Date(v); if (!v || isNaN(d)) throw new Error("Isi estimasi selesai."); return d.toISOString(); }
function checkPassword(p, confirm) {
  if (!p || p.length < 6) throw new Error("Kata sandi minimal 6 karakter.");
  if (p !== confirm) throw new Error("Konfirmasi kata sandi tidak sama.");
}
const activeAdmins = () => Object.values(users).filter(u => u.role === "admin" && u.active);
function editableUser(id) {
  const admin = need(), u = users[id];
  if (!u) throw new Error("Pengguna tidak ditemukan.");
  if (u.demo) throw new Error("Akun demo dikunci agar presentasi tetap aman.");
  if (u.id === admin.id) throw new Error("Anda tidak dapat mengubah akses akun sendiri.");
  return u;
}

const Actions = {
  /* ---------- Akun ---------- */
  register(f) {
    const username = (f.username || "").toLowerCase(), email = (f.email || "").toLowerCase();
    if (!f.name) throw new Error("Nama lengkap wajib diisi.");
    if (!/^[a-z0-9_.]{3,20}$/.test(username)) throw new Error("Username 3–20 karakter: huruf, angka, titik, atau garis bawah.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Format email tidak valid.");
    if (!/^(\+62|0)[0-9]{8,13}$/.test((f.phone || "").trim())) throw new Error("No. telepon tidak valid.");
    f.role = "warga";
    checkPassword(f.password, f.confirm);
    if (Auth.findByLogin(username) || Auth.findByLogin(email)) throw new Error("Username atau email sudah terdaftar.");
    const id = "u-" + randomHex(6), salt = randomHex(12), code = randomHex(5).toUpperCase();
    users[id] = { id, username, email, name: f.name, phone: f.phone.trim(), role: f.role, salt, hash: hashSecret(f.password, salt), rcHash: hashSecret(code, salt), active: true, demo: false, createdAt: nowISO() };
    return { msg: "Akun berhasil dibuat.", after: () => { Auth.start(users[id]); ui.page = ROLES[users[id].role].home; showCode("Simpan kode pemulihan Anda", "Kode ini hanya ditampilkan sekali dan dipakai bila Anda lupa kata sandi.", code); } };
  },
  resetByCode(f) {
    const u = Auth.findByLogin(f.login || "");
    checkPassword(f.password, f.confirm);
    if (!u || !u.rcHash || hashSecret((f.code || "").toUpperCase(), u.salt) !== u.rcHash)
      throw new Error("Akun atau kode pemulihan tidak cocok. Hubungi Admin bila kode hilang.");
    u.hash = hashSecret(f.password, u.salt);
    return { msg: "Kata sandi diperbarui. Silakan masuk.", after: () => { ui.auth = "login"; } };
  },
  changePassword(f) {
    const u = me();
    if (!u) throw new Error("Sesi berakhir.");
    if (u.demo) throw new Error("Kata sandi akun demo dikunci.");
    if (hashSecret(f.old || "", u.salt) !== u.hash) throw new Error("Kata sandi lama salah.");
    checkPassword(f.password, f.confirm);
    u.hash = hashSecret(f.password, u.salt);
    return { msg: "Kata sandi diganti.", after: () => Auth.start(u) };
  },
  setRole(f, id) {
    const u = editableUser(id);
    if (!ROLES[f.role]) throw new Error("Peran tidak dikenal.");
    u.role = f.role;
    return `Peran ${u.name} diubah.`;
  },
  toggleUser(_, id) { const u = editableUser(id); u.active = !u.active; return `Akun ${u.name} ${u.active ? "diaktifkan" : "dinonaktifkan"}.`; },
  deleteUser(_, id) { const u = editableUser(id); delete users[id]; return `Akun ${u.name} dihapus.`; },
  resetUserPassword(_, id) {
    const u = editableUser(id), temp = randomHex(4);
    u.hash = hashSecret(temp, u.salt);
    return { msg: "Kata sandi sementara dibuat.", after: () => showCode("Kata sandi sementara", `Berikan kepada ${u.name}. Hanya ditampilkan sekali.`, temp) };
  },
  /* ---------- Warga ---------- */
  submitReport(f) {
    const u = need("warga");
    if (!f.desc) throw new Error("Ceritakan singkat kondisi kebocorannya.");
    if (!subBlocks().some(b => b[0] === f.node)) throw new Error("Pilih lokasi.");
    const id = nextId("R");
    const lat = parseFloat(f.lat), lng = parseFloat(f.lng);
    if (f.lat && !(lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180)) throw new Error("Koordinat tidak valid.");
    reports[id] = { id, ownerId: u.id, name: u.name, phone: u.phone || "", node: f.node, desc: f.desc, severity: f.severity, status: "Menunggu", lat: isNaN(lat) ? null : lat, lng: isNaN(lng) ? null : lng, photo: window.__foto || "", createdAt: nowISO() };
    window.__foto = "";
    reportQueue.enqueue({ id });
    addHistory(id, "Dibuat → Menunggu");
    return `Laporan ${id} terkirim. Posisi antrean: ${reportQueue.size()}.`;
  },
  submitWater(f) {
    const u = need("warga"), liters = Number(f.liters);
    if (!(liters >= 500 && liters <= 20000)) throw new Error("Volume harus 500–20.000 liter.");
    if (!ZONE_TREE[f.zone]) throw new Error("Pilih zona.");
    const id = nextId("A");
    requests[id] = { id, ownerId: u.id, name: u.name, zone: f.zone, liters, note: f.note, status: "Menunggu", createdAt: nowISO() };
    waterQueue.enqueue({ id });
    addHistory(id, "Dibuat → Menunggu");
    return `Permintaan air ${id} terkirim.`;
  },
  /* ---------- Teknisi ---------- */
  processReport(f) {
    need("admin");
    const tek = users[f.teknisi];
    if (!tek || tek.role !== "teknisi" || !tek.active) throw new Error("Pilih teknisi lapangan.");
    const pressure = checkPressure(f.pressure), eta = checkEta(f.eta);
    const item = reportQueue.dequeue();
    if (!item) throw new Error("Tidak ada laporan yang menunggu.");
    const r = reports[item.id];
    r.status = "Diperbaiki";
    const gid = nextId("G");
    const imp = tree.impactOf(r.node), liters = imp.warga * LITER_PER_ORANG;
    repairList.append({ id: gid, reportId: r.id, node: r.node, location: nodeName(r.node), pressure, eta, note: r.desc, status: "Ditugaskan", progress: 0, teknisiId: tek.id, teknisi: tek.name, kk: imp.kk, liters });
    ui.impact = { id: r.node, ...imp };
    addHistory(r.id, `Menunggu → Diperbaiki (${gid}, ditugaskan ke ${tek.name})`);
    return `Laporan ${r.id} diverifikasi → tiket ${gid} untuk ${tek.name}. Dampak: ${num(imp.kk)} KK, ±${num(liters)} liter/hari.`;
  },
  addPoint(f) {
    need("teknisi");
    const pressure = checkPressure(f.pressure), eta = checkEta(f.eta), gid = nextId("G");
    repairList.append({ id: gid, reportId: null, node: f.node, location: nodeName(f.node), pressure, eta, note: f.note || "Temuan lapangan" });
    addHistory(gid, "Titik ditambahkan teknisi");
    return `Titik gangguan ${gid} ditambahkan.`;
  },
  updatePoint(f, id) {
    need("teknisi");
    const pressure = checkPressure(f.pressure), eta = checkEta(f.eta);
    const cur = repairList.find(id);
    if (!cur) throw new Error("Titik tidak ditemukan.");
    const cd = cur.data || cur, st = f.status || cd.status || "Ditugaskan", pr = Math.max(0, Math.min(100, Number(f.progress) || 0));
    if (!STATUS_FLOW.includes(st)) throw new Error("Status tidak dikenal.");
    if (st !== (cd.status || "Ditugaskan") || pr !== (cd.progress || 0)) statusStack.push({ id, from: cd.status || "Ditugaskan", to: st, progressFrom: cd.progress || 0, at: nowISO(), by: me().name });
    repairList.update(id, { pressure, eta, status: st, progress: st === "Selesai" ? 100 : pr });
    addHistory(id, `Status ${cd.status || "Ditugaskan"} → ${st}, progres ${pr}%`);
    if (st === "Selesai") { Actions.closePoint(null, id); return `Perbaikan ${id} selesai.`; }
    return `Data ${id} diperbarui.`;
  },
  closePoint(_, id) {
    need("teknisi");
    const removed = repairList.remove(id);
    if (!removed) throw new Error("Titik tidak ditemukan.");
    const report = removed.reportId ? reports[removed.reportId] : null;
    const wasDamaged = !!(tree.find(removed.node) || {}).damaged;
    const restored = wasDamaged && !repairList.toArray().some(p => p.node === removed.node);
    if (restored) tree.setDamaged(removed.node, false);
    if (report) report.status = "Selesai";
    closedStack.push({ id: removed.id, point: removed, restored, at: nowISO(), by: me().name });
    addHistory(report ? report.id : id, "Diperbaiki → Selesai (tiket ditutup)");
    return `Perbaikan ${id} selesai.`;
  },
  toggleDamage(_, id) {
    need("teknisi");
    const node = tree.find(id);
    tree.setDamaged(id, !node.damaged);
    addHistory(id, node.damaged ? "Ditandai RUSAK" : "Dipulihkan");
    ui.impact = node.damaged ? { id, ...tree.impactOf(id) } : null;
    return node.damaged ? `${node.name} ditandai rusak: ${ui.impact.warga} warga terdampak.` : `${node.name} dipulihkan.`;
  },
  /* ---------- Admin ---------- */
  undoClose() {
    need();
    const last = closedStack.pop();
    if (!last) throw new Error("Tidak ada tiket tertutup.");
    repairList.append(last.point);
    const report = last.point.reportId ? reports[last.point.reportId] : null;
    if (report) report.status = "Diperbaiki";
    if (last.restored) tree.setDamaged(last.point.node, true);
    addHistory(report ? report.id : last.id, "UNDO: Selesai → Diperbaiki (kebocoran susulan)");
    return `Tiket ${last.id} dibuka kembali.`;
  },
  undoStatus() {
    need("teknisi");
    const last = statusStack.pop();
    if (!last) throw new Error("Tidak ada perubahan status untuk dibatalkan.");
    if (last.to === "Selesai") {
      const c = closedStack.pop();
      if (c) { repairList.append(c.point); const rp = c.point.reportId ? reports[c.point.reportId] : null; if (rp) rp.status = "Diperbaiki"; if (c.restored) tree.setDamaged(c.point.node, true); }
    }
    repairList.update(last.id, { status: last.from, progress: last.progressFrom });
    addHistory(last.id, `UNDO: ${last.to} → ${last.from}`);
    return `Status ${last.id} dikembalikan ke "${last.from}".`;
  },
  resetData() {
    need();
    const keep = users, r = rev;
    hydrate({ ...seedState(), users: keep, rev: r });
    ui.route = ui.impact = ui.find = ui.play = ui.dfs = null;
    return "Data operasional dikembalikan ke data contoh. Akun tetap tersimpan.";
  },
  /* ---------- Sopir ---------- */
  takeWater() {
    const u = need("sopir"), item = waterQueue.dequeue();
    if (!item) throw new Error("Tidak ada permintaan yang menunggu.");
    const q = requests[item.id];
    q.status = "Dikirim"; q.driverId = u.id; q.driver = u.name;
    ui.to = q.zone; ui.route = null;
    addHistory(q.id, "Menunggu → Dikirim");
    return `Tugas ${q.id} Anda ambil.`;
  },
  finishWater(_, id) {
    const u = need("sopir"), q = requests[id];
    if (!q || q.status !== "Dikirim" || (u.role !== "admin" && q.driverId !== u.id)) throw new Error("Tugas ini bukan milik Anda.");
    q.status = "Selesai";
    addHistory(id, "Dikirim → Selesai");
    return `Pengiriman ${id} selesai. Terima kasih!`;
  },
  setCondition(f) {
    need("sopir");
    if (!TRAFFIC[f.cond]) throw new Error("Kondisi jalan tidak dikenal.");
    if (!graph.setCondition(f.a, f.b, f.cond)) throw new Error("Ruas jalan tidak ditemukan.");
    const A = graph.vertices.get(f.a).name, B = graph.vertices.get(f.b).name;
    addHistory("JALAN", `${A} ↔ ${B}: ${TRAFFIC[f.cond].label}`);
    ui.play = null;
    if (ui.route) ui.route = computeRoute(ui.from, ui.to);       // Dijkstra dihitung ulang otomatis
    return `${A} ↔ ${B}: ${TRAFFIC[f.cond].label}.${ui.route ? " Rute dihitung ulang." : ""}`;
  },
  resetRoads() {
    need("sopir");
    [...graph.cond.keys()].forEach(k => { const [a, b] = k.split("|"); graph.setCondition(a, b, "normal"); });
    addHistory("JALAN", "Semua ruas dinormalkan");
    ui.play = null;
    if (ui.route) ui.route = computeRoute(ui.from, ui.to);
    return "Semua jalan kembali normal.";
  },
  /** Memuat skenario demo: mengisi Queue, menandai Tree, dan mengubah kondisi jalan di Graph. */
  loadScenario(_, id) {
    need();
    const sc = SCENARIOS[id];
    if (!sc) throw new Error("Skenario tidak dikenal.");
    hydrate({ ...seedState(), users, rev });                    // mulai dari data awal bersih (akun tetap)
    sc.reports.forEach(([name, node, severity, desc], i) => {
      const rid = nextId("R");
      reports[rid] = { id: rid, ownerId: "", name, node, desc, severity, status: "Menunggu", createdAt: nowISO(-(sc.reports.length - i) * 4) };
      reportQueue.enqueue({ id: rid }); addHistory(rid, "Dibuat → Menunggu");
    });
    sc.water.forEach(([name, zone, liters, note], i) => {
      const wid = nextId("A");
      requests[wid] = { id: wid, ownerId: "", name, zone, liters, note, status: "Menunggu", createdAt: nowISO(-(sc.water.length - i) * 3) };
      waterQueue.enqueue({ id: wid }); addHistory(wid, "Dibuat → Menunggu");
    });
    (sc.repairs || []).forEach(([node, pressure, etaMin, note]) => {
      const gid = nextId("G");
      repairList.append({ id: gid, reportId: null, node, location: nodeName(node), pressure, eta: nowISO(etaMin), note });
      addHistory(gid, "Titik ditambahkan teknisi");
    });
    sc.damaged.forEach(d => { tree.setDamaged(d, true); addHistory(d, "Ditandai RUSAK"); });
    sc.roads.forEach(([a, b, c]) => graph.setCondition(a, b, c));
    Object.assign(ui, { from: sc.from, to: sc.to, play: null, dfs: null, find: null, live: {} });
    ui.route = computeRoute(sc.from, sc.to);
    ui.impact = { id: sc.impact, ...tree.impactOf(sc.impact) };
    return { msg: `Skenario dimuat: ${sc.title}.`, after: () => { ui.page = "rute"; } };
  }

};

/* ============================================================================
   14) LAB UJI — salinan terpisah, tidak mengubah data aplikasi
   ============================================================================ */
const lab = { q: new Queue("LAB Queue"), l: new SinglyLinkedList("LAB LinkedList"), s: new Stack("LAB Stack"), out: {}, n: 0 };
function runLab(kind, op) {
  const input = (document.getElementById("lab-" + kind) || {}).value?.trim() || "";
  const s = lab[kind];
  let res;
  if (op === "enqueue" || op === "push" || op === "append") {
    const id = input || "X" + (++lab.n);
    if (kind === "l" && s.toArray().some(d => d.id === id)) res = `id "${id}" sudah ada`;
    else { s[op]({ id }); res = `${op}("${id}")`; }
  } else if (op === "find" || op === "remove" || op === "update") {
    if (!input) res = "Isi id pada kotak input.";
    else {
      const r = op === "update" ? s.update(input, { diubah: new Date().toLocaleTimeString("id-ID") }) : s[op](input);
      res = `${op}("${input}") → ${r ? JSON.stringify(r) : "null"}`;
    }
  } else if (op === "display") res = s.display();
  else { const r = s[op](); res = `${op}() → ${r ? label(r) : "null"}`; }
  lab.out[kind] = res;
}

/* ============================================================================
   15) KOMPONEN TAMPILAN
   ============================================================================ */
const ui = {
  play: null, dfs: null, dfsRoot: "IPAM",   // animasi Dijkstra & DFS
  auth: "login", page: null, engine: "queue", route: null, from: "P1", to: "Z-KT", impact: null, find: null, findId: "", live: {}, bell: false,
  collapsed: new Set(),                       // id node pohon yang sedang diciutkan
  ticket: { status: "Semua", q: "" },         // filter Status Tiket
  log: { struct: "Semua", q: "" }             // filter Log Operasi
};
const $ = id => document.getElementById(id);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = iso => new Date(iso).toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
const num = n => Number(n).toLocaleString("id-ID");
const toLocalInput = iso => { const d = new Date(iso); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
function remaining(iso) {
  const m = Math.round((new Date(iso) - Date.now()) / 60000);
  return m < 0 ? `terlambat ${Math.floor(-m / 60)}j ${-m % 60}m` : `sisa ${Math.floor(m / 60)}j ${m % 60}m`;
}
/* Ikon garis (SVG inline, gaya Lucide) */
const ICONS = {
  drop: "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11z", home: "M3 11l9-8 9 8M5 10v10h14V10", ticket: "M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4z",
  truck: "M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-.1M17 19a2 2 0 1 0 0-.1", inbox: "M4 13h4l2 3h4l2-3h4M4 13l3-8h10l3 8v6H4z",
  wrench: "M15 6a4 4 0 0 0-5 5l-6 6 3 3 6-6a4 4 0 0 0 5-5l-3 3-3-3z", tree: "M12 3v6M6 15v-3h12v3M12 9v3M4 15h4v5H4zM16 15h4v5h-4zM9 3h6v3H9z",
  route: "M6 19a2 2 0 1 0 0-.1M18 5a2 2 0 1 0 0-.1M8 19h8a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h8", chart: "M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6",
  users: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 4a4 4 0 0 1 0 7M19 15c2 1 3 3 3 6", undo: "M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6",
  cpu: "M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4", gear: "M4 6h10M18 6h2M4 12h2M10 12h10M4 18h12M16 4v4M8 10v4M18 16v4",
  bell: "M6 10a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 21h4", menu: "M4 6h16M4 12h16M4 18h16", logout: "M10 4H4v16h6M14 8l5 4-5 4M19 12H9", check: "M5 13l4 4L19 7", key: "M8 15a4 4 0 1 1 3-1.500L20 4M16 8l3 3",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", eyeoff: "M3 3l18 18M10 6a9 9 0 0 1 2-1c6 0 10 7 10 7a17 17 0 0 1-3 4M6 7a17 17 0 0 0-4 5s4 7 10 7a9 9 0 0 0 4-1",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4", download: "M12 4v11M7 11l5 5 5-5M5 20h14", chevron: "M9 6l6 6-6 6",
  alert: "M12 4l10 17H2zM12 10v5M12 18v.1", info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7v.1"
};
const icon = (n, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[n]}"/></svg>`;
const STATUS_CLASS = { Menunggu: "b-amber", Diperbaiki: "b-blue", Dikirim: "b-blue", Selesai: "b-green", Tinggi: "b-red", Sedang: "b-amber", Rendah: "b-green", Normal: "b-green", Siaga: "b-amber", Kritis: "b-red" };
const badge = t => `<span class="badge ${STATUS_CLASS[t] || "b-slate"}">${esc(t)}</span>`;
const opts = (list, sel) => list.map(([v, t]) => `<option value="${esc(v)}" ${v === sel ? "selected" : ""}>${esc(t)}</option>`).join("");
const subBlocks = () => tree.traverse().filter(x => x.node.type === "Sub-Blok").map(x => [x.node.id, x.node.name]);
const scenarioCard = () => card("Skenario Darurat 1-Klik", `<p class="muted mb-3">Memuat data demo instan: mengisi Queue, menandai pipa rusak di Tree, dan mengubah kondisi jalan di Graph. Data operasional saat ini diganti; akun tetap.</p>
  <div class="cols">${Object.entries(SCENARIOS).map(([k, s]) => `<div><b class="small">${esc(s.title)}</b><p class="muted mb-2">${esc(s.desc)}</p><button class="btn amber sm" data-act="loadScenario" data-id="${k}">Muat skenario</button></div>`).join("")}</div>`);
const subBlockOptions = sel => tree.root.children.flatMap(p => p.children).map(z => `<optgroup label="${esc(z.name)}">${z.children.map(b => `<option value="${esc(b.id)}" ${b.id === sel ? "selected" : ""}>${esc(b.name)}</option>`).join("")}</optgroup>`).join("");

const vertexOpts = (type, sel) => opts(VERTICES.filter(v => !type || v[2] === type).map(v => [v[0], type ? v[1] : `${v[0]} · ${v[1]}`]), sel);
const zoneName = id => (graph.vertices.get(id) || {}).name || id;
const card = (title, body, cls = "") => `<section class="card ${cls}">${title ? `<h2 class="title">${title}</h2>` : ""}${body}</section>`;
const emptyState = (ic, title, hint = "") => `<div class="empty"><div class="bubble">${icon(ic, "lg")}</div><b>${title}</b><span>${hint}</span></div>`;
/** Tabel yang berubah menjadi kartu bertumpuk di layar HP (data-label = judul kolom). */
const table = (heads, rows, none = emptyState("inbox", "Belum ada data")) => rows.length
  ? `<div class="scroll"><table class="tbl stackable"><thead><tr>${heads.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td data-label="${heads[i]}"><div>${c}</div></td>`).join("")}</tr>`).join("")}</tbody></table></div>`
  : none;
const flow = (items, sep, start, end) => `<div class="flow"><b>${start}</b>${items.length ? items.map(h => `<div class="chip">${h}</div>`).join(`<span>${sep}</span>`) : `<span class="muted">(kosong)</span>`}<b>${end}</b></div>`;
const input = (id, name, extra = "") => `<input class="inp" id="${id}" name="${name}" ${extra}>`;
const password = (id, name, auto) => `<div class="pw">${input(id, name, `type="password" autocomplete="${auto}" required`)}<button type="button" data-eye="${id}" aria-label="Tampilkan kata sandi" aria-pressed="false">${icon("eye")}</button></div>`;
const field = (lbl, html) => `<label class="lbl">${lbl}</label>${html}`;
const stat = (value, text, tone = "") => `<div class="card stat hoverable ${tone}"><b>${value}</b><div class="muted">${text}</div></div>`;
const meter = (percent, tone = "blue", mini = "") => `<span class="meter ${mini}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(percent)}"><span class="fill-${tone}" style="width:${Math.min(100, percent)}%"></span></span>`;
function stepper(status, middle) {
  const names = ["Menunggu", middle, "Selesai"], at = names.indexOf(status);
  return `<div class="steps">${names.map((n, i) => `<div class="step ${i <= at ? "done" : ""}"><i>${i < at || status === "Selesai" ? icon("check") : i + 1}</i>${n}</div>`).join("")}</div>`;
}
const queuePos = (q, id) => q.toArray().findIndex(x => x.id === id) + 1;
const mine = list => Object.values(list).filter(o => me().role === "admin" || o.ownerId === me().id).reverse();
function pressureBar(p) {
  const [tone, text, badgeClass] = p < 1.5 ? ["red", "Kritis", "b-red"] : p < 3 ? ["amber", "Rendah", "b-amber"] : ["green", "Normal", "b-green"];
  return `<div class="meter-label"><span>Tekanan air</span><span class="badge ${badgeClass}">${Number(p)} Bar · ${text}</span></div>${meter(p / 5 * 100, tone)}`;
}

/* ---------- Latar peta Surabaya Selatan (non-interaktif): Kali Surabaya/Jagir & rel KA ---------- */
const RIVER_D = "M80,455 C105,360 160,300 205,240 C240,190 270,150 335,128 C420,100 500,92 560,88 C650,80 720,60 800,36";
const RAIL_D = "M592,0 C588,110 580,190 588,270 C596,350 625,440 650,540";
const KA = new Set(ROADS.filter(r => r[3]).map(r => [r[0], r[1]].sort().join("|")));
const mapBackdrop = () => `<g pointer-events="none" aria-hidden="true">
  <path d="${RIVER_D}" fill="none" stroke="#cfe9f7" stroke-width="18" stroke-linecap="round"/>
  <path d="${RIVER_D}" fill="none" stroke="#e6f4fb" stroke-width="8" stroke-linecap="round"/>
  <path d="${RAIL_D}" fill="none" stroke="#94a3b8" stroke-width="2.5" stroke-dasharray="10 6" opacity=".75"/>
  <path d="${RAIL_D}" fill="none" stroke="#94a3b8" stroke-width="8" stroke-dasharray="1.5 14" opacity=".45"/>
  <text x="120" y="345" font-size="11" font-style="italic" fill="#4f9cc2" transform="rotate(-64 120 345)">Kali Surabaya</text>
  <text x="690" y="73" font-size="11" font-style="italic" fill="#4f9cc2" transform="rotate(-14 690 73)">Kali Jagir</text>
  <text x="615" y="440" font-size="10.5" fill="#64748b" transform="rotate(72 615 440)">Rel Kereta Api</text>
  <g transform="translate(762 492)"><circle r="17" fill="#fff" stroke="#e2e8f0"/><path d="M0,-11 L5,5 L0,1 L-5,5Z" fill="#0b1f3a"/><text y="-21" font-size="10" font-weight="700" text-anchor="middle" fill="#0b1f3a">U</text></g></g>`;

/**
 * Peta SVG. Posko & zona dapat diklik (asal/tujuan); garis jalan dapat diklik (kondisi lalu lintas).
 * play = status animasi Dijkstra (atau null). technical=true menampilkan kode simpul.
 */
function graphSVG(path, technical = false, play = null) {
  const roads = graph.roads(), V = id => graph.vertices.get(id);
  const COLOR = { normal: "#cbd5e1", macet: "#ea580c", tutup: "#dc2626" };
  const lines = roads.map(r => {
    const A = V(r.a), B = V(r.b), hot = play && play.relaxed.has(graph.key(r.a, r.b));
    return `<line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke="${hot ? "#3b82f6" : COLOR[r.cond]}" stroke-width="${hot ? 6 : r.cond === "normal" ? 3 : 4.5}" stroke-linecap="round"${r.cond === "tutup" ? ' stroke-dasharray="1 9"' : ""}/>`;
  }).join("");
  const points = path.map(id => `${V(id).x},${V(id).y}`).join(" ");
  const routeLine = path.length > 1 ? `<polyline class="route-base" points="${points}"/><polyline class="route-flow" points="${points}"/>` : "";
  const labels = roads.map(r => {
    const A = V(r.a), B = V(r.b), x = A.x + (B.x - A.x) * 0.4, y = A.y + (B.y - A.y) * 0.4;
    const [fill, line, ink] = r.cond === "macet" ? ["#ffedd5", "#fdba74", "#c2410c"] : r.cond === "tutup" ? ["#fee2e2", "#fca5a5", "#b91c1c"] : ["#fff", "#e2e8f0", "#475569"];
    return `<rect x="${x - 14}" y="${y - 8}" width="28" height="16" rx="8" fill="${fill}" stroke="${line}"/><text x="${x}" y="${y + 4}" font-size="10" font-weight="${r.cond === "normal" ? 500 : 700}" text-anchor="middle" fill="${ink}">${r.cond === "tutup" ? "✕" : r.km}</text>`;
  }).join("");
  const hits = roads.map(r => `<line class="hit" data-edge="${r.a}|${r.b}" x1="${V(r.a).x}" y1="${V(r.a).y}" x2="${V(r.b).x}" y2="${V(r.b).y}" tabindex="0" role="button" aria-label="Ubah kondisi jalan ${esc(V(r.a).name)} ke ${esc(V(r.b).name)}, saat ini ${TRAFFIC[r.cond].label}"/>`).join("");
  const affected = affectedSet();
  const nodes = [...graph.vertices.values()].map(v => {
    const crisis = v.type === "zona" && zoneImpact(v.id, affected).hit > 0;
    const color = v.type === "posko" ? "#1d4ed8" : v.type === "zona" ? (crisis ? "#dc2626" : "#0d9488") : "#64748b";
    const pickable = v.type !== "simpang", r = pickable ? 19 : 12, mark = v.type === "posko" ? "P" : v.type === "zona" ? "Z" : "";
    const selected = play ? "" : (v.type === "posko" && ui.from === v.id) ? "ASAL" : (v.type === "zona" && ui.to === v.id) ? "TUJUAN" : "";
    const attrs = pickable ? `class="pick" data-node="${v.id}" tabindex="0" role="button" aria-pressed="${!!selected}" aria-label="Pilih ${esc(v.name)} sebagai ${v.type === "posko" ? "asal" : "tujuan"}"` : "";
    let extra = "";
    if (play) {
      if (play.current === v.id) extra = `<circle cx="${v.x}" cy="${v.y}" r="${r + 7}" fill="none" stroke="#f59e0b" stroke-width="4"><animate attributeName="r" values="${r + 5};${r + 12};${r + 5}" dur="1s" repeatCount="indefinite"/></circle>`;
      else if (play.visited.has(v.id)) extra = `<circle cx="${v.x}" cy="${v.y}" r="${r + 6}" fill="none" stroke="#059669" stroke-width="3"/>`;
      else if (play.tent[v.id] !== undefined) extra = `<circle cx="${v.x}" cy="${v.y}" r="${r + 6}" fill="none" stroke="#3b82f6" stroke-width="2.5" stroke-dasharray="4 4"/><text x="${v.x + r + 8}" y="${v.y + 4}" font-size="11" font-weight="700" fill="#2563eb" stroke="#fff" stroke-width="3" paint-order="stroke">≈${play.tent[v.id]}</text>`;
    }
    return `<g ${attrs}>${selected ? `<circle cx="${v.x}" cy="${v.y}" r="${r + 7}" fill="none" stroke="#0891b2" stroke-width="3"/>
      <rect x="${v.x - 29}" y="${v.y - 46}" width="58" height="16" rx="8" fill="#0b1f3a"/><text x="${v.x}" y="${v.y - 34.5}" font-size="9.5" font-weight="700" text-anchor="middle" fill="#fff">${selected}</text>` : ""}${extra}
      <circle class="dot" cx="${v.x}" cy="${v.y}" r="${r}" fill="${color}" stroke="${path.includes(v.id) ? "#f59e0b" : "#fff"}" stroke-width="4"/>
      <text pointer-events="none" x="${v.x}" y="${v.y + 4}" font-size="11" font-weight="700" text-anchor="middle" fill="#fff">${technical ? v.id.replace("Z-", "") : mark}</text>
      <text pointer-events="none" x="${v.x}" y="${v.y + r + 15}" font-size="11" font-weight="600" text-anchor="middle" fill="#0f172a" stroke="#fff" stroke-width="3" paint-order="stroke">${esc(v.name)}</text></g>`;
  }).join("");
  const key = (c, t) => `<span><i class="${c}"></i>${t}</span>`;
  return `<div class="scroll map-scroll"><svg class="map" viewBox="0 0 800 540" role="group" aria-label="Peta jalur distribusi air Surabaya Selatan">${mapBackdrop()}${lines}${routeLine}${labels}${hits}${nodes}</svg></div>
    <p class="muted swipe-hint">← Geser peta ke samping untuk melihat seluruh wilayah →</p>
    <div class="legend">${key("k-posko", "Posko / IPAM")}${key("k-simpang", "Persimpangan")}${key("k-zona", "Zona normal")}${key("k-crisis", "Zona terdampak")}${key("k-route", "Rute tercepat")}${key("k-macet", "Macet / perlintasan KA")}${key("k-tutup", "Ditutup / banjir")}<span>Angka = jarak (km) · garis biru muda = Kali Surabaya/Jagir · garis putus abu = rel KA</span></div>`;
}

/* ---------- Status animasi Dijkstra (dihitung ulang dari daftar langkah) ---------- */
function playView() {
  const r = ui.route, p = ui.play;
  if (!r || !p) return null;
  const visited = new Set(), tent = {}, relaxed = new Set();
  let current = null;
  r.steps.slice(0, p.i + 1).forEach((s, idx) => {
    visited.add(s.visit); delete tent[s.visit]; current = s.visit;
    s.updates.forEach(u => { const [id, val] = u.split("="); tent[id] = val; if (idx === p.i) relaxed.add(graph.key(s.visit, id)); });
  });
  return { visited, tent, relaxed, current, step: r.steps[p.i], i: p.i, total: r.steps.length, done: p.i >= r.steps.length - 1 };
}
const mapInner = tech => { const r = ui.route, pv = playView(); return graphSVG(r && (!pv || pv.done) ? r.path : [], tech, pv); };
const mapBox = tech => `<div id="map-box" data-tech="${tech ? 1 : 0}">${mapInner(tech)}</div>`;
const playLabel = () => ui.play?.playing ? "Jeda" : ui.play && ui.route && ui.play.i < ui.route.steps.length - 1 ? "Lanjutkan" : "Putar Langkah Dijkstra";
const playControls = () => `<div class="row"><button class="btn" id="play-toggle" data-ui="play:toggle">${icon("route")}<span>${playLabel()}</span></button><button class="btn ghost" data-ui="play:next">Langkah →</button><button class="btn ghost" data-ui="play:stop">Selesai</button></div>`;
function playPanel() {
  const pv = playView();
  if (!pv) return emptyState("cpu", "Belum diputar", 'Tekan "Putar Langkah Dijkstra" untuk melihat simpul diekstrak dari MinHeap satu per satu.');
  const nm = id => esc(graph.vertices.get(id).name), s = pv.step, r = ui.route;
  const heap = Object.entries(pv.tent).sort((a, b) => a[1] - b[1]).slice(0, 6);
  return `<p class="small"><b>Langkah ${pv.i + 1} dari ${pv.total}</b> — pop() dari MinHeap: <b>${nm(s.visit)}</b> (jarak terpendek ${s.dist} km-setara)</p>
    <p class="small mt-2">Relaksasi tetangga: ${s.updates.length ? s.updates.map(u => { const [id, val] = u.split("="); return `<span class="badge b-blue">${nm(id)} → ${val}</span>`; }).join(" ") : '<span class="muted">tidak ada jarak yang diperbarui</span>'}</p>
    <p class="small mt-2">Isi MinHeap (terdekat dulu): ${heap.length ? heap.map(([id, v]) => `<span class="badge b-slate">${nm(id)} ${v}</span>`).join(" ") : '<span class="muted">(kosong)</span>'}</p>
    ${pv.done ? `<p class="small mt-3"><b>${r.path.length ? "Tujuan diekstrak → rute final:" : "Heap habis, tujuan tidak terjangkau."}</b> ${esc(r.path.map(zoneName).join(" → "))}</p>` : ""}
    <p class="muted mt-2">km-setara = jarak × penalti kondisi jalan (macet ×2,5).</p>`;
}

/* ---------- Rute: perbandingan, hasil, kebutuhan armada, kondisi jalan ---------- */
function compareTable(r) {
  const names = p => p.length ? esc(p.map(zoneName).join(" → ")) : "—", n = r.normal, c = r;
  const dKm = Math.round((c.stats.km - n.stats.km) * 10) / 10, dEta = c.stats.eta - n.stats.eta, sg = v => (v >= 0 ? "+" : "") + v;
  const verdict = !c.path.length ? `<span class="badge b-red">Tidak ada rute — semua jalur terputus</span>`
    : r.same && dEta === 0 ? `<span class="badge b-green">Rute normal tidak terdampak</span>`
    : r.same ? `<span class="badge b-amber">Rute sama, waktu ${sg(dEta)} mnt akibat kondisi jalan</span>`
    : `<span class="badge b-amber">Rute alternatif: ${sg(dKm)} km, ${sg(dEta)} mnt</span>`;
  return table(["Rute", "Lintasan", "Jarak", "ETA"], [["<b>Normal</b>", names(n.path), `${n.stats.km} km`, `${n.stats.eta} mnt`], ["<b>Saat ini</b>", names(c.path), c.path.length ? `${c.stats.km} km` : "—", c.path.length ? `${c.stats.eta} mnt` : "—"]]) + `<p class="mt-3">${verdict}</p>`;
}
function routeResultHTML(r) {
  if (!r) return emptyState("route", "Belum ada rute", "Pilih asal dan tujuan, lalu cari rute.");
  if (!r.path.length) return emptyState("alert", "Tidak ada jalur yang terbuka", "Semua jalan menuju tujuan ditutup. Pulihkan salah satu ruas.");
  const st = r.stats;
  return `<div class="metrics"><div><div class="big c-blue">${st.km} km</div><div class="muted">Jarak total</div></div><div><div class="big">± ${st.eta} mnt</div><div class="muted">Estimasi tiba (ETA)</div></div></div>
    <ol class="route-list">${r.path.map((id, i) => { const s = st.segs[i - 1]; return `<li>${esc(zoneName(id))}${s ? ` <span class="muted">· ${s.km} km</span>${s.cond !== "normal" ? ` <span class="badge ${s.cond === "macet" ? "b-amber" : "b-red"}">${TRAFFIC[s.cond].label}</span>` : ""}` : ""}</li>`; }).join("")}</ol>
    <p class="muted">ETA dihitung pada ${NORMAL_KMH} km/jam; ruas macet/perlintasan KA memakan waktu ×2,5. Tanpa data lalu lintas langsung.</p>`;
}
function tankerHTML() {
  const z = zoneImpact(ui.to), name = esc(zoneName(ui.to)), k = tankerNeed(z.hit);
  const ask = Object.values(requests).filter(q => q.zone === ui.to && q.status !== "Selesai").reduce((a, q) => a + q.liters, 0);
  const body = z.hit
    ? `<div class="metrics"><div><div class="big c-red">${num(z.hit)}</div><div class="muted">Warga terdampak di ${name}</div></div><div><div class="big c-blue">${num(k.liters)} L</div><div class="muted">Kebutuhan air / hari</div></div><div><div class="big">${k.trucks}</div><div class="muted">Armada tangki</div></div></div>`
    : `<p class="small">Belum ada pipa rusak di <b>${name}</b>. Bila seluruh zona ini terganggu: ±${num(z.total)} warga → ${num(tankerNeed(z.total).liters)} L → ${tankerNeed(z.total).trucks} armada.</p>`;
  return `${body}<p class="muted mt-3">Warga terdampak dari rekursi PipeTree (calculateImpact) × ${LITER_PER_ORANG} L/orang/hari; 1 armada = ${num(TANKI_LITER)} L.${ask ? ` Permintaan warga yang menunggu ke zona ini: ${num(ask)} L.` : ""}</p>`;
}
function roadConditionHTML() {
  const bad = graph.roads().filter(r => r.cond !== "normal");
  return `${bad.length ? `<ul class="road-list">${bad.map(r => `<li class="small">${esc(zoneName(r.a))} ↔ ${esc(zoneName(r.b))} <span class="badge ${r.cond === "macet" ? "b-amber" : "b-red"}">${TRAFFIC[r.cond].label}</span></li>`).join("")}</ul>` : `<p class="muted">Semua ruas jalan normal. Klik garis jalan pada peta untuk mengubah kondisinya.</p>`}
    <button class="btn ghost sm mt-3" data-act="resetRoads" ${bad.length ? "" : "disabled"}>Pulihkan semua jalan</button>`;
}
/** Dialog pengubah kondisi satu ruas jalan. */
function openRoadModal(key) {
  const [a, b] = key.split("|"), cur = graph.conditionOf(a, b), km = graph.base.get(key);
  const hint = { normal: "Bobot = jarak asli.", macet: "Bobot ×2,5 (penalti jarak/waktu).", tutup: "Ruas dinonaktifkan sementara." };
  openModal("Kondisi jalan", `<p class="muted mb-3">${esc(zoneName(a))} ↔ ${esc(zoneName(b))} · ${km} km${KA.has(key) ? " · melintasi rel kereta api" : ""}</p>
    <div class="choice">${Object.entries(TRAFFIC).map(([c, t]) => `<button class="btn ${cur === c ? "" : "ghost"}" data-setcond="${a}|${b}|${c}">${t.label}${cur === c ? " (saat ini)" : ""}<small>${hint[c]}</small></button>`).join("")}</div>`,
    `<button class="btn ghost" data-modal="no">Tutup</button>`, "route");
}

/* ---------- Peta mini: lokasi tiket pada peta ---------- */
function vertexOfNode(nodeId) {
  for (const [vid, zids] of Object.entries(ZONE_TREE)) if (zids.some(z => tree.find(nodeId, tree.find(z)))) return vid;
  return null;
}
function miniMap(vid) {
  const V = id => graph.vertices.get(id);
  const lines = graph.roads().map(r => `<line x1="${V(r.a).x}" y1="${V(r.a).y}" x2="${V(r.b).x}" y2="${V(r.b).y}" stroke="${r.cond === "normal" ? "#d5dde8" : COLOR_COND[r.cond]}" stroke-width="3"/>`).join("");
  const dots = [...graph.vertices.values()].map(v => `<circle cx="${v.x}" cy="${v.y}" r="${v.id === vid ? 15 : 7}" fill="${v.id === vid ? "#dc2626" : v.type === "posko" ? "#1d4ed8" : "#94a3b8"}" stroke="#fff" stroke-width="3"/>`).join("");
  const t = vid ? V(vid) : null;
  return `<svg class="mini-map" viewBox="0 0 800 540" role="img" aria-label="Lokasi tiket pada peta${t ? ": " + esc(t.name) : ""}">${mapBackdrop()}${lines}${dots}${t ? `<text x="${t.x}" y="${t.y - 24}" font-size="26" font-weight="800" text-anchor="middle" fill="#0b1f3a" stroke="#fff" stroke-width="6" paint-order="stroke">${esc(t.name)}</text>` : ""}</svg>`;
}
const COLOR_COND = { macet: "#ea580c", tutup: "#dc2626" };

/* ---------- Pohon pipa: collapse/expand, persentase warga terdampak, animasi DFS ---------- */
const pct = (part, total) => total ? Math.round(part / total * 1000) / 10 : 0;

/** Memecah jejak calculateImpact() menjadi langkah masuk (→) dan kembali (←). */
function dfsSteps(rootId) {
  const result = tree.impactOf(rootId), steps = [], stack = [];   // impactOf mencatat operasi ke OpLog
  for (const line of result.trace) {
    let m = line.match(/→ calculateImpact\("(.+)"\)/);
    if (m) { stack.push(m[1]); steps.push({ type: "in", name: m[1], line }); continue; }
    m = line.match(/← return (\d+) warga/);
    if (m) steps.push({ type: "out", name: stack.pop(), warga: +m[1], line });
  }
  return { steps, result };
}
function dfsView() {
  const d = ui.dfs;
  if (!d) return null;
  const seen = new Set(), done = {}, stack = [];
  d.steps.slice(0, d.i + 1).forEach(s => { if (s.type === "in") { seen.add(s.name); stack.push(s.name); } else { done[s.name] = s.warga; stack.pop(); } });
  return { seen, done, now: stack.length ? stack[stack.length - 1] : null, finished: d.i >= d.steps.length - 1 };
}
const dfsLabel = () => ui.dfs?.playing ? "Jeda" : ui.dfs && ui.dfs.i < ui.dfs.steps.length - 1 ? "Lanjutkan" : "Animasi Telusur Rekursif (DFS)";
function dfsPanel() {
  const d = ui.dfs;
  if (!d) return `<p class="muted">Pilih node awal, lalu tekan "Animasi Telusur Rekursif (DFS)". Node menyala saat calculateImpact() masuk (→) dan menampilkan subtotal saat kembali (←).</p>`;
  const dv = dfsView(), byName = Object.fromEntries(tree.traverse().map(x => [x.node.name, x.node]));
  let sum = 0, leaves = 0;
  for (const [n, w] of Object.entries(dv.done)) if (!byName[n].children.length) { sum += w; leaves++; }
  return `<div class="grid grid-cols-3 gap-2 mb-2"><div class="card"><b>${d.i + 1}/${d.steps.length}</b><div class="muted">Langkah</div></div><div class="card"><b>${leaves}</b><div class="muted">Sub-blok dihitung</div></div><div class="card"><b>${num(sum)}</b><div class="muted">Σ warga sementara</div></div></div>
    <pre class="out">${esc(d.steps.slice(0, d.i + 1).map(s => s.line).slice(-12).join("\n"))}</pre>${dv.finished ? `<p class="small mt-2"><b>Selesai:</b> total ${num(sum)} warga di ${leaves} sub-blok di bawah ${esc(nodeName(d.root))}.</p>` : ""}`;
}
function treeHTML(node, inherited, technical, dv) {
  const down = inherited || node.damaged, branch = node.children.length > 0, open = !ui.collapsed.has(node.id);
  let info = `${node.kk} KK / ${node.warga} warga`;
  if (branch) {
    const hit = tree.totalAffected(node, inherited).warga, total = tree.calculateImpact(node).warga;
    info = `${meter(pct(hit, total), "red", "mini")} ${pct(hit, total)}% terdampak (${num(hit)} / ${num(total)} warga)`;
  }
  const cls = dv ? (dv.now === node.name ? "dfs-now" : dv.seen.has(node.name) ? "dfs-seen" : "dfs-dim") : "";
  return `<li class="${cls}"><div class="node">
    ${branch ? `<button class="toggle" data-toggle="${node.id}" aria-expanded="${open}" aria-label="${open ? "Ciutkan" : "Buka"} ${esc(node.name)}">${icon("chevron")}</button>` : `<span class="leaf-dot"></span>`}
    <span class="badge ${down ? "b-red" : "b-green"}">${down ? "Terganggu" : "Normal"}</span><b>${esc(node.name)}</b><span class="muted">${esc(node.type)} · ${info}</span>
    ${dv && dv.done[node.name] !== undefined ? `<span class="badge b-blue">Σ ${num(dv.done[node.name])} warga</span>` : ""}
    <button class="btn sm ${node.damaged ? "green" : "ghost"}" data-act="toggleDamage" data-id="${node.id}">${node.damaged ? "Pulihkan" : "Tandai rusak"}</button>
    ${technical ? `<button class="btn sm ghost" data-act="impact" data-id="${node.id}">Simulasi dampak</button>` : ""}</div>
    ${branch && open ? `<ul>${node.children.map(c => treeHTML(c, down, technical, dv)).join("")}</ul>` : ""}</li>`;
}
const treeList = technical => `<div class="tree scroll"><ul>${treeHTML(tree.root, false, technical, dfsView())}</ul></div>`;
function treeView(technical) {
  const hit = tree.totalAffected().warga, total = tree.calculateImpact(tree.root).warga;
  const branches = tree.traverse().filter(x => x.node.children.length).map(x => [x.node.id, "· ".repeat(x.depth) + x.node.name]);
  return `<div class="meter-label"><b>Warga terdampak terhadap total warga</b><span>${num(hit)} dari ${num(total)} (${pct(hit, total)}%)</span></div>${meter(pct(hit, total), "red")}
    <div class="row mt-3 mb-2"><button class="btn ghost sm" data-ui="expand">Buka semua</button><button class="btn ghost sm" data-ui="collapse">Ciutkan semua</button></div>
    <div class="dfs-bar"><select class="inp" id="dfs-root" data-dfsroot="1" aria-label="Node awal telusur">${opts(branches, ui.dfsRoot)}</select>
      <button class="btn" id="dfs-toggle" data-ui="dfs:toggle">${dfsLabel()}</button><button class="btn ghost" data-ui="dfs:next">Langkah →</button><button class="btn ghost" data-ui="dfs:stop">Selesai</button></div>
    <div id="dfs-box" class="mb-3">${dfsPanel()}</div>
    <div id="tree-list" data-tech="${technical ? 1 : 0}">${treeList(technical)}</div>`;
}

/* ---------- Kontrol animasi (Dijkstra & DFS) ---------- */
let animTimer = null;
function stopAnim() { clearInterval(animTimer); animTimer = null; if (ui.play) ui.play.playing = false; if (ui.dfs) ui.dfs.playing = false; }
const startTimer = () => { clearInterval(animTimer); animTimer = setInterval(tick, 1100); };
function playCtl(cmd) {
  if (cmd === "stop") { stopAnim(); ui.play = null; return render(); }
  if (!ui.route) ui.route = computeRoute(ui.from, ui.to);
  const last = ui.route.steps.length - 1;
  if (cmd === "toggle") {
    if (ui.play?.playing) { stopAnim(); return render(); }
    if (!ui.play || ui.play.i >= last) ui.play = { i: 0, playing: true }; else ui.play.playing = true;
    startTimer();
  } else {
    stopAnim();
    ui.play = ui.play && ui.play.i < last ? { i: ui.play.i + 1, playing: false } : { i: 0, playing: false };
  }
  render();
}
function dfsCtl(cmd) {
  if (cmd === "stop") { stopAnim(); ui.dfs = null; return render(); }
  const fresh = () => { ui.collapsed.clear(); return { root: ui.dfsRoot, steps: dfsSteps(ui.dfsRoot).steps, i: 0, playing: false }; };
  if (cmd === "toggle") {
    if (ui.dfs?.playing) { stopAnim(); return render(); }
    if (!ui.dfs || ui.dfs.i >= ui.dfs.steps.length - 1) ui.dfs = fresh();
    ui.dfs.playing = true; startTimer();
  } else {
    stopAnim();
    if (!ui.dfs || ui.dfs.i >= ui.dfs.steps.length - 1) ui.dfs = fresh(); else ui.dfs.i++;
  }
  render();
}
function refreshAnim() {
  const mb = $("map-box"); if (mb) mb.innerHTML = mapInner(mb.dataset.tech === "1");
  const pb = $("play-box"); if (pb) pb.innerHTML = playPanel();
  const tl = $("tree-list"); if (tl) { tl.innerHTML = treeList(tl.dataset.tech === "1"); document.querySelector(".dfs-now")?.scrollIntoView({ block: "nearest" }); }
  const db = $("dfs-box"); if (db) db.innerHTML = dfsPanel();
  const pt = $("play-toggle"); if (pt) pt.querySelector("span").textContent = playLabel();
  const dt = $("dfs-toggle"); if (dt) dt.textContent = dfsLabel();
}
function tick() {
  const a = ui.play?.playing ? ui.play : ui.dfs?.playing ? ui.dfs : null, len = a === ui.play ? ui.route?.steps.length : ui.dfs?.steps.length;
  if (!a || !len || !($("map-box") || $("tree-list"))) return stopAnim();
  if (a.i < len - 1) a.i++;
  if (a.i >= len - 1) { a.playing = false; clearInterval(animTimer); animTimer = null; }
  refreshAnim();
}

/* ============================================================================
   16) HALAMAN PER ROLE
   ============================================================================ */
const URG_CLASS = { Normal: "b-green", Siaga: "b-amber", Kritis: "b-red" };
const urgBadge = u => `<span class="badge ${URG_CLASS[u.level]}" title="Urgensi otomatis dari ±${num(u.warga)} warga berisiko (PipeTree) dan tingkat keparahan">● ${u.level}</span>`;
function ticketCard(r) {
  const pos = queuePos(reportQueue, r.id), repair = repairList.toArray().find(p => p.reportId === r.id), u = reportUrgency(r);
  const note = r.status === "Menunggu" ? `Urutan ke-${pos} dalam antrean penanganan.` : r.status === "Diperbaiki" && repair ? `Sedang dikerjakan · perkiraan selesai ${fmt(repair.eta)}.` : "Perbaikan telah diselesaikan.";
  return card("", `<div class="head-row"><b>${esc(r.id)} · ${esc(nodeName(r.node))}</b><span>${urgBadge(u)} ${badge(r.severity)} ${badge(r.status)}</span></div>
    <p class="small mt-2">${esc(r.desc)}</p><p class="muted">${fmt(r.createdAt)}${me().role === "admin" || me().role === "teknisi" ? " · " + esc(r.name) + (r.phone ? " · " + esc(r.phone) : "") : ""} · ±${num(u.warga)} warga berisiko</p>${stepper(r.status, "Diperbaiki")}${repair ? `<p class="small mt-2">Status: <b>${esc(repair.status || "Ditugaskan")}</b> · Progres ${repair.progress || 0}%</p>${meter(repair.progress || 0, "blue")}` : ""}<p class="muted mt-3">${note}</p>`, "hoverable");
}

const reportForm = () => `<form data-form="submitReport">
  ${field("Lokasi kebocoran", `<select class="inp" id="r-node" name="node">${subBlockOptions()}</select>`)}
  ${field("Seberapa parah?", `<select class="inp" id="r-sev" name="severity">${opts([["Rendah", "Rendah — rembesan"], ["Sedang", "Sedang — mengalir terus"], ["Tinggi", "Tinggi — menyembur / air mati"]], "Sedang")}</select>`)}
  ${field("Ceritakan kondisinya", `<textarea class="inp" id="r-desc" name="desc" rows="3" maxlength="300" placeholder="Contoh: air menyembur di dekat pos ronda"></textarea>`)}
  ${field("Foto bukti", `<input class="inp" type="file" id="r-foto" accept="image/*" data-photo="1">`)}
  <div class="grid grid-cols-2 gap-2">${field("Latitude", input("r-lat", "lat", 'inputmode="decimal" placeholder="-7.3"'))}${field("Longitude", input("r-lng", "lng", 'inputmode="decimal" placeholder="112.7"'))}</div>
  <button type="button" class="btn ghost sm mb-2" onclick="navigator.geolocation&&navigator.geolocation.getCurrentPosition(p=>{document.getElementById('r-lat').value=p.coords.latitude.toFixed(6);document.getElementById('r-lng').value=p.coords.longitude.toFixed(6)},()=>toast('Lokasi tidak dapat diakses.',false))">Gunakan lokasi saya</button>
  <button class="btn wide">Kirim Laporan</button></form>`;

/** Daftar tiket sesuai filter status + kata kunci. */
function ticketResults() {
  const all = mine(reports), { status } = ui.ticket, q = ui.ticket.q.trim().toLowerCase();
  const list = all.filter(r => (status === "Semua" || r.status === status) &&
    (!q || [r.id, nodeName(r.node), r.desc, r.name].join(" ").toLowerCase().includes(q)));
  if (!all.length) return card("", emptyState("ticket", "Belum ada laporan", "Laporan yang Anda kirim akan muncul di sini."));
  if (!list.length) return card("", emptyState("search", "Tidak ada tiket yang cocok", "Coba ubah status atau kata kunci."));
  return `<p class="muted mb-2">Menampilkan ${list.length} dari ${all.length} tiket</p><div class="grid md:grid-cols-2 gap-4">${list.map(ticketCard).join("")}</div>`;
}

const Pages = {
  portal: { title: "Lapor Kebocoran", icon: "home", render() {
    const open = mine(reports).filter(r => r.status !== "Selesai").slice(0, 3);
    return `<div class="grid lg:grid-cols-5 gap-4"><div class="lg:col-span-2 cols">${card("Laporan cepat", reportForm())}</div>
      <div class="lg:col-span-3 cols"><h2 class="title">${me().role === "admin" ? "Laporan terbaru" : "Laporan Anda yang masih berjalan"}</h2>
      ${open.map(ticketCard).join("") || card("", emptyState("drop", "Tidak ada laporan aktif", "Melihat kebocoran? Isi formulir laporan cepat."))}<div><button class="link" data-nav="tiket">Lihat semua tiket →</button></div></div></div>`;
  } },
  tiket: { title: "Status Tiket", icon: "ticket", render() {
    return `<div class="toolbar"><div class="chips" role="group" aria-label="Filter status">${["Semua", "Menunggu", "Diperbaiki", "Selesai"].map(s => `<button class="${ui.ticket.status === s ? "on" : ""}" data-status="${s}" aria-pressed="${ui.ticket.status === s}">${s}</button>`).join("")}</div>
      <div class="search">${icon("search")}<input class="inp" id="ticket-q" data-filter="ticket" placeholder="Cari nomor tiket, lokasi, atau deskripsi" aria-label="Cari tiket" value="${esc(ui.ticket.q)}"></div></div>
      <div id="ticket-results">${ticketResults()}</div>`;
  } },
  air: { title: "Minta Truk Tangki", icon: "truck", render() {
    const list = mine(requests);
    return `<div class="grid lg:grid-cols-5 gap-4"><div class="lg:col-span-2 cols">${card("Permintaan air bersih darurat", `<form data-form="submitWater">
      ${field("Zona tujuan", `<select class="inp" id="w-zone" name="zone">${vertexOpts("zona")}</select>`)}
      ${field("Volume (liter)", input("w-lit", "liters", 'type="number" min="500" max="20000" step="500" value="5000"'))}
      ${field("Catatan untuk sopir", input("w-note", "note", 'maxlength="200" placeholder="Patokan lokasi, kebutuhan khusus"'))}
      <button class="btn wide">Minta Truk Tangki</button></form>`)}</div>
      <div class="lg:col-span-3 cols">${list.map(w => card("", `<div class="head-row"><b>${esc(w.id)} · ${esc(zoneName(w.zone))}</b>${badge(w.status)}</div>
        <p class="muted mt-1">${num(w.liters)} liter · ${fmt(w.createdAt)}${w.driver ? " · Sopir: " + esc(w.driver) : ""}</p>${stepper(w.status, "Dikirim")}`, "hoverable")).join("") || card("", emptyState("truck", "Belum ada permintaan air", "Permintaan truk tangki Anda akan tampil di sini."))}</div></div>`;
  } },
  meja: { title: "Meja Kerja Laporan", icon: "inbox", render() {
    const items = reportQueue.toArray().map(x => reports[x.id]), first = items[0], aff = affectedSet(), urg = r => reportUrgency(r, aff);
    return `<div class="grid grid-cols-3 gap-3 mb-4">${stat(items.length, "Laporan menunggu", "tone-amber")}${stat(repairList.length, "Sedang diperbaiki", "tone-blue")}${stat(items.filter(r => urg(r).level === "Kritis").length, "Urgensi kritis menunggu", "tone-red")}</div>
      <div class="grid lg:grid-cols-5 gap-4"><div class="lg:col-span-2 cols">${card("Giliran berikutnya", first ? `<div class="head-row"><b>${esc(first.id)} · ${esc(nodeName(first.node))}</b><span>${urgBadge(urg(first))} ${badge(first.severity)}</span></div>
        <p class="small mt-2">${esc(first.desc)}</p><p class="muted mb-2">Pelapor: ${esc(first.name)} · ${fmt(first.createdAt)} · ±${num(urg(first).warga)} warga berisiko</p>${miniMap(vertexOfNode(first.node))}
        <form data-form="processReport">${field("Tugaskan ke teknisi", `<select class="inp" id="p-tek" name="teknisi">${opts(Object.values(users).filter(x => x.role === "teknisi" && x.active).map(x => [x.id, x.name]), "")}</select>`)}
        ${first.phone || first.lat != null ? `<p class="muted mb-2">Kontak: ${esc(first.phone || "-")}${first.lat != null ? ` · Koordinat: ${first.lat}, ${first.lng}` : ""}</p>` : ""}${first.photo ? `<img src="${first.photo}" alt="Foto bukti" style="max-width:100%;border-radius:8px;margin-bottom:8px">` : ""}${field("Tekanan air di lokasi (Bar)", input("p-bar", "pressure", 'type="number" step="0.1" min="0" max="10" value="1.0"'))}
        ${field("Perkiraan selesai", input("p-eta", "eta", `type="datetime-local" value="${toLocalInput(nowISO(240))}"`))}
        <button class="btn wide">Verifikasi & Tugaskan (dequeue)</button></form>` : emptyState("check", "Semua laporan sudah ditangani", "Kerja bagus! Laporan baru akan muncul di sini."))}</div>
      <div class="lg:col-span-3 cols">${card("Daftar tunggu (urut waktu masuk)", table(["Urutan", "Tiket", "Lokasi", "Urgensi", "Tingkat", "Masuk"], items.map((r, i) => [i + 1, `<b>${esc(r.id)}</b>`, esc(nodeName(r.node)), urgBadge(urg(r)), badge(r.severity), fmt(r.createdAt)]), emptyState("inbox", "Antrean kosong")) +
        `<p class="muted mt-3">Urutan tetap berdasarkan waktu masuk (Queue FIFO). Badge urgensi membantu menyiapkan prioritas lapangan.</p>`)}</div></div>`;
  } },
  perbaikan: { title: "Perbaikan Aktif", icon: "wrench", render() {
    const pts = repairList.toArray().filter(x => me().role === "admin" || x.teknisiId === me().id || !x.teknisiId);
    return `<div class="grid md:grid-cols-2 gap-4">${pts.map(p => card("", `<div class="head-row"><b>${esc(p.location)}</b><span class="badge b-blue">${esc(p.id)}${p.reportId ? " · " + esc(p.reportId) : ""}</span></div>
      <p class="muted">${esc(p.note)}</p><p class="small">Status: <b>${esc(p.status || "Ditugaskan")}</b> · Teknisi: ${esc(p.teknisi || "-")}${p.kk ? ` · ${num(p.kk)} KK · ±${num(p.liters)} L/hari` : ""}</p>${meter(p.progress || 0, "blue")}${pressureBar(p.pressure)}<p class="muted mt-2 mb-3">Perkiraan selesai ${fmt(p.eta)} (<span data-eta="${esc(p.eta)}">${remaining(p.eta)}</span>)</p>
      <form data-form="updatePoint" data-id="${esc(p.id)}" class="grid sm:grid-cols-2 gap-2">
      ${input(`u-bar-${esc(p.id)}`, "pressure", `aria-label="Tekanan (Bar)" type="number" step="0.1" min="0" max="10" value="${Number(p.pressure)}"`)}
      ${input(`u-eta-${esc(p.id)}`, "eta", `aria-label="Perkiraan selesai" type="datetime-local" value="${toLocalInput(p.eta)}"`)}
      <select class="inp" name="status" aria-label="Status pengerjaan">${opts(STATUS_FLOW.map(x => [x, x]), p.status || "Ditugaskan")}</select>${input(`u-pr-${esc(p.id)}`, "progress", `aria-label="Progres (%)" type="number" min="0" max="100" value="${p.progress || 0}"`)}
      <button class="btn ghost sm">Simpan Perkembangan</button><button type="button" class="btn green sm" data-act="closePoint" data-id="${esc(p.id)}">Selesaikan Perbaikan</button></form>`, "hoverable")).join("") || card("", emptyState("wrench", "Tidak ada perbaikan aktif", "Ambil laporan dari Meja Kerja atau catat temuan lapangan."), "md:col-span-2")}</div>
      <div class="mt-4">${card("Catat gangguan temuan lapangan", `<form data-form="addPoint" class="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <div>${field("Lokasi", `<select class="inp" id="a-node" name="node">${subBlockOptions()}</select>`)}</div>
      <div>${field("Tekanan (Bar)", input("a-bar", "pressure", 'type="number" step="0.1" min="0" max="10" value="1.5"'))}</div>
      <div>${field("Perkiraan selesai", input("a-eta", "eta", `type="datetime-local" value="${toLocalInput(nowISO(180))}"`))}</div>
      <div>${field("Catatan", input("a-note", "note", 'maxlength="200"'))}</div>
      <div><button class="btn">Tambah Gangguan</button></div></form>`)}</div>`;
  } },
  jaringan: { title: "Peta Jaringan Pipa", icon: "tree", render() {
    const t = tree.totalAffected();
    return `<div class="grid grid-cols-3 gap-3 mb-4">${stat(num(t.warga), "Warga terdampak", "tone-red")}${stat(num(t.kk), "Kepala keluarga", "tone-amber")}${stat(t.areas.length, "Sub-blok terganggu")}</div>
      ${card("Wilayah terdampak", t.areas.length ? `<div class="tag-list">${t.areas.map(a => `<span class="badge b-red">${esc(a)}</span>`).join("")}</div>` : emptyState("check", "Seluruh wilayah normal"), "mb-4")}
      ${card("Hierarki jaringan perpipaan", treeView(false))}`;
  } },
  tugas: { title: "Tugas Pengiriman", icon: "truck", render() {
    const items = waterQueue.toArray().map(x => requests[x.id]), u = me(), aff = affectedSet(), urg = w => requestUrgency(w, aff);
    const all = Object.values(requests).filter(r => u.role === "admin" || r.driverId === u.id), active = all.filter(r => r.status === "Dikirim");
    return `<div class="grid grid-cols-3 gap-3 mb-4">${stat(items.length, "Permintaan menunggu", "tone-amber")}${stat(active.length, "Sedang diantar", "tone-blue")}${stat(all.filter(r => r.status === "Selesai").length, "Selesai diantar", "tone-green")}</div>
      <div class="grid lg:grid-cols-2 gap-4"><div class="cols"><h2 class="title">Pengiriman aktif</h2>
      ${active.map(w => card("", `<div class="head-row"><b>${esc(w.id)} · ${esc(zoneName(w.zone))}</b>${urgBadge(urg(w))}</div><p class="small mt-1">${num(w.liters)} liter untuk ${esc(w.name)} · ≈${tankerNeed(w.liters / LITER_PER_ORANG).trucks} armada</p><p class="muted mb-3">${esc(w.note || "Tanpa catatan")}</p>
        <div class="row"><button class="btn sm" data-act="goRoute" data-id="${esc(w.zone)}">${icon("route")} Cari Rute Tercepat</button><button class="btn green sm" data-act="finishWater" data-id="${esc(w.id)}">Tandai Sudah Terkirim</button></div>`, "hoverable")).join("") || card("", emptyState("truck", "Belum ada tugas", "Ambil permintaan berikutnya untuk mulai mengantar."))}</div>
      <div class="cols">${card("Permintaan menunggu", table(["Urutan", "Tujuan", "Urgensi", "Pemohon", "Liter"], items.map((w, i) => [i + 1, esc(zoneName(w.zone)), urgBadge(urg(w)), esc(w.name), num(w.liters)]), emptyState("check", "Tidak ada permintaan menunggu")) +
        `<button class="btn wide" data-act="takeWater" ${items.length ? "" : "disabled"}>Ambil Pengiriman Berikutnya</button><p class="muted mt-3">Urgensi dihitung dari warga terdampak di zona tujuan (hasil rekursi PipeTree).</p>`)}</div></div>`;
  } },
  rute: { title: "Navigasi Rute", icon: "route", render() {
    const r = ui.route;
    return `<div class="grid lg:grid-cols-3 gap-4"><div class="lg:col-span-2 cols">
      ${card("Peta Surabaya Selatan", mapBox(false) + `<p class="muted mt-2">Klik Posko/Zona untuk memilih asal-tujuan, atau klik <b>garis jalan</b> untuk mengubah kondisi lalu lintas.</p>`)}
      ${card("Putar langkah algoritma", playControls() + `<div id="play-box" class="mt-3">${playPanel()}</div>`)}
      ${r ? card("Rute normal vs rute saat ini", compareTable(r)) : ""}</div>
      <div class="cols">${card("Rencanakan perjalanan", `${field("Berangkat dari", `<select class="inp" id="route-from" data-route="from">${vertexOpts("posko", ui.from)}</select>`)}
        ${field("Menuju", `<select class="inp" id="route-to" data-route="to">${vertexOpts("zona", ui.to)}</select>`)}<button class="btn wide" data-act="route">${icon("route")} Cari Rute Tercepat</button>`)}
      ${card("Hasil", routeResultHTML(r))}${card("Kebutuhan air & armada", tankerHTML())}${card("Kondisi jalan", roadConditionHTML())}</div></div>`;
  } },
  dashboard: { title: "Dashboard Eksekutif", icon: "chart", render() {
    const rs = Object.values(reports), ws = Object.values(requests), pts = repairList.toArray(), aff = tree.totalAffected();
    const avg = pts.length ? (pts.reduce((a, p) => a + p.pressure, 0) / pts.length).toFixed(1) : "–";
    const bars = (list, names) => names.map(s => { const n = list.filter(x => x.status === s).length; return `<div class="meter-label"><span>${s}</span><b>${n}</b></div>${meter(list.length ? n / list.length * 100 : 0, s === "Menunggu" ? "amber" : s === "Selesai" ? "green" : "blue")}`; }).join("");
    return `<div class="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">${stat(reportQueue.size(), "Laporan menunggu", "tone-amber")}${stat(pts.length, "Perbaikan aktif", "tone-blue")}${stat(waterQueue.size(), "Permintaan air menunggu", "tone-amber")}${stat(num(aff.warga), "Warga terdampak", "tone-red")}
      ${stat(avg, "Rata-rata tekanan di lokasi gangguan (Bar)")}${stat(closedStack.size(), "Tiket ditutup", "tone-green")}${stat(ws.filter(w => w.status === "Selesai").length, "Pengiriman air selesai", "tone-green")}${stat(Object.keys(users).length, "Pengguna terdaftar")}</div>
      <div class="grid md:grid-cols-2 gap-4">${card("Distribusi status laporan", bars(rs, ["Menunggu", "Diperbaiki", "Selesai"]))}${card("Distribusi status pengiriman air", bars(ws, ["Menunggu", "Dikirim", "Selesai"]))}
      ${card("Wilayah terdampak", aff.areas.length ? `<div class="tag-list">${aff.areas.map(a => `<span class="badge b-red">${esc(a)}</span>`).join("")}</div>` : emptyState("check", "Seluruh wilayah normal"))}
      ${card("Aktivitas terbaru", table(["Waktu", "Perubahan", "Oleh"], historyStack.toArray().slice(-6).reverse().map(h => [fmt(h.at), esc(h.text), esc(h.by)])))}</div>`;
  } },
  users: { title: "Pengguna Terdaftar", icon: "users", render() {
    const self = me().id;
    return card(`${Object.keys(users).length} akun`, table(["Nama", "Akun", "Peran", "Status", "Tindakan"], Object.values(users).map(u => {
      const locked = u.demo || u.id === self;
      return [`<b>${esc(u.name)}</b>${u.demo ? ' <span class="badge b-slate">demo</span>' : ""}`, `${esc(u.username)}<br><span class="muted">${esc(u.email)}</span>`,
        locked ? esc(ROLES[u.role].label) : `<select class="inp" id="role-${esc(u.id)}" data-role-of="${esc(u.id)}" aria-label="Peran ${esc(u.name)}">${opts(Object.entries(ROLES).map(([k, v]) => [k, v.label]), u.role)}</select>`,
        `<span class="badge ${u.active ? "b-green" : "b-red"}">${u.active ? "Aktif" : "Nonaktif"}</span>`,
        locked ? `<span class="muted">Terkunci</span>` : `<div class="row"><button class="btn ghost sm" data-act="toggleUser" data-id="${esc(u.id)}">${u.active ? "Nonaktifkan" : "Aktifkan"}</button><button class="btn ghost sm" data-act="resetUserPassword" data-id="${esc(u.id)}">Reset sandi</button><button class="btn red sm" data-act="deleteUser" data-id="${esc(u.id)}">Hapus</button></div>`];
    })));
  } },
  undo: { title: "Pembatalan Penutupan Tiket", icon: "undo", render() {
    const closed = closedStack.toArray().reverse(), top = closed[0];
    return `<div class="grid lg:grid-cols-5 gap-4"><div class="lg:col-span-2 cols">${card("Batalkan Perubahan Terakhir (pop)", `${statusStack.peek() ? `<p class="small">Terakhir: <b>${esc(statusStack.peek().id)}</b> ${esc(statusStack.peek().from)} → ${esc(statusStack.peek().to)}</p>` : '<p class="muted">Belum ada perubahan status.</p>'}<button class="btn amber mt-2" data-act="undoStatus" ${statusStack.size() ? "" : "disabled"}>${icon("undo")} Batalkan Perubahan Terakhir</button>`)}${card("Penutupan terakhir", top ? `<b>${esc(top.id)} · ${esc(top.point.location)}</b><p class="muted">Ditutup ${fmt(top.at)} oleh ${esc(top.by)}</p><p class="small mt-2 mb-3">${esc(top.point.note)}</p>
      <button class="btn amber" data-act="undoClose">${icon("undo")} Buka Kembali Tiket Ini</button><p class="muted mt-3">Gunakan bila ditemukan kebocoran susulan. Tiket dibuka kembali mulai dari yang paling akhir ditutup.</p>` : emptyState("undo", "Belum ada tiket ditutup", "Tiket yang selesai dapat dibuka kembali dari sini."))}</div>
      <div class="lg:col-span-3 cols">${card("Riwayat perubahan status", table(["Waktu", "Perubahan", "Oleh"], historyStack.toArray().reverse().slice(0, 30).map(h => [fmt(h.at), esc(h.text), esc(h.by)])))}</div></div>`;
  } },
  monitor: { title: "Monitor Proses & Struktur Data", icon: "cpu", render: () => `<div class="tabs">${Object.entries(ENGINE).map(([k, v]) => `<button class="${ui.engine === k ? "on" : ""}" data-engine="${k}">${v[0]}</button>`).join("")}</div>${ENGINE[ui.engine][1]()}` },
  pengaturan: { title: "Pengaturan Data", icon: "gear", render: () => `<div class="grid md:grid-cols-2 gap-4">
    ${card("Penyimpanan", `<p class="small">Mode aktif: <b>${DB.mode === "firebase" ? "Firebase Realtime Database" : "Demo (LocalStorage di perangkat ini)"}</b></p><p class="muted mt-2">Isi DB_CONFIG di bagian atas script untuk memakai Firebase.</p>`)}
    ${card("Data contoh", `<p class="muted mb-3">Mengembalikan laporan, perbaikan, antrean, peta, dan riwayat ke kondisi awal. Akun pengguna tidak dihapus.</p><button class="btn red" data-act="resetData">Reset Data Operasional</button>`)}
    ${scenarioCard()}</div>` }
};

/* ============================================================================
   17) MONITOR STRUKTUR DATA (khusus Admin)
   Tampilan memakai toArray()/traverse() sehingga merender tidak menambah log.
   ============================================================================ */
const liveOut = k => `<pre class="out">${esc(ui.live[k] || "Tekan tombol uji untuk melihat hasil.")}</pre>`;
const liveButtons = (k, ops) => `<div class="row">${ops.map(o => `<button class="btn ghost sm" data-act="live" data-id="${k}:${o}">${o}()</button>`).join("")}</div>${liveOut(k)}`;
const LIVE = { statusStack, reportQueue, waterQueue, repairList, historyStack, closedStack, tree, graph };

/* ---------- Log operasi: filter & ekspor CSV ---------- */
const LOG_GROUPS = { Semua: /./, Queue: /^Queue/, "Linked List": /^LinkedList/, Stack: /^Stack/, Tree: /^PipeTree/, Graph: /^WaterGraph/, "Lab Uji": /^LAB/ };
function filteredLog() {
  const q = ui.log.q.trim().toLowerCase();
  return OpLog.entries.filter(e => LOG_GROUPS[ui.log.struct].test(e.struct) &&
    (!q || [e.actor, e.struct, e.op, e.bigO, e.detail].join(" ").toLowerCase().includes(q)));
}
function logResults() {
  const list = filteredLog();
  return `<p class="muted mb-2">${list.length} dari ${OpLog.entries.length} entri (disimpan maksimal 150 terbaru)</p><div class="scroll-y">${table(["Waktu", "Aktor", "Struktur", "Method", "Big-O", "Detail"],
    list.map(e => [new Date(e.at).toLocaleTimeString("id-ID"), esc(e.actor), esc(e.struct), `<b>${esc(e.op)}</b>`, `<span class="badge b-blue">${esc(e.bigO)}</span>`, esc(e.detail)]),
    emptyState("search", OpLog.entries.length ? "Tidak ada entri yang cocok" : "Belum ada operasi", OpLog.entries.length ? "Ubah filter atau kata kunci." : "Jalankan aksi di aplikasi atau di Lab Uji."))}</div>`;
}
/** Satu sel CSV. Awalan = + - @ diberi tanda kutip agar tidak dijalankan sebagai rumus spreadsheet. */
function csvCell(v) {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}
function buildCSV(entries) {
  const rows = [["Waktu", "Aktor", "Struktur Data", "Method", "Big-O", "Detail"], ...entries.map(e => [new Date(e.at).toLocaleString("id-ID"), e.actor, e.struct, e.op, e.bigO, e.detail])];
  return rows.map(r => r.map(csvCell).join(",")).join("\r\n");
}
function exportCSV() {
  if (!me() || me().role !== "admin") return toast("Hanya Admin yang dapat mengekspor log.", false);
  const list = filteredLog();
  if (!list.length) return toast("Tidak ada entri untuk diekspor.", false);
  const url = URL.createObjectURL(new Blob(["﻿" + buildCSV(list)], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `tirtasiaga-log-bigo-${toLocalInput(nowISO()).slice(0, 10)}.csv` });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast(`${list.length} entri log diekspor ke CSV.`);
}

function queuePanel(key, title, q, info) {
  return card(title, `<p class="muted">head = ${q.head} · tail = ${q.tail} · size = ${q.size()}</p>
    ${flow(q.toArray().map((x, i) => `<span class="badge b-slate">[${q.head + i}]</span>${i === 0 ? ' <span class="badge b-red">head</span>' : ""}<br><b>${esc(x.id)}</b><br>${esc(info(x.id))}`), "→", "FRONT", "REAR")}
    <p class="muted mb-2">tail menunjuk slot kosong indeks ${q.tail}.</p>${liveButtons(key, ["peek", "display"])}`);
}
const ENGINE = {
  queue: ["1 · Queue", () => `<div class="cols">${queuePanel("reportQueue", "Antrean laporan kebocoran", reportQueue, id => nodeName(reports[id].node))}
    ${queuePanel("waterQueue", "Antrean permintaan truk tangki", waterQueue, id => zoneName(requests[id].zone))}
    <p class="muted">enqueue terjadi saat warga mengirim; dequeue saat teknisi/sopir mengambil. Keduanya O(1). Indeks dinormalkan kembali saat data dimuat ulang.</p></div>`],
  list: ["2 · Linked List", () => {
    const pts = repairList.toArray(), f = ui.find;
    return `<div class="cols">${card("Rantai titik gangguan", flow(pts.map((p, i) => `<b>${esc(p.id)}</b>${f && f.id === p.id ? ' <span class="badge b-green">ditemukan</span>' : ""}<br>${esc(p.location)}<br>${Number(p.pressure)} Bar<br><span class="muted">next → ${esc(pts[i + 1]?.id || "NULL")}</span>`), "→", "HEAD", "→ NULL") +
      `<p class="muted mb-2">length = ${repairList.length} · head = ${esc(repairList.head?.data.id || "null")} · tail = ${esc(repairList.tail?.data.id || "null")}</p>${liveButtons("repairList", ["display"])}`)}
      ${card("Pencarian cepat — find(id)", `<form data-find class="row"><div class="flex-1">${input("find-id", "id", `placeholder="Contoh: G-001" aria-label="ID titik gangguan" value="${esc(ui.findId)}"`)}</div><button class="btn">find</button></form>
      ${f ? `<p class="small mt-3">${f.data ? `Ditemukan <b>${esc(f.id)}</b> (${esc(f.data.location)}, ${Number(f.data.pressure)} Bar)` : `<b>${esc(f.id)}</b> tidak ditemukan`} — <b>${f.steps} node diperiksa</b>.</p>` : ""}
      <p class="muted mt-3">append, update, dan remove dijalankan dari halaman Perbaikan Aktif; cobalah secara bebas di Lab Uji.</p>`)}</div>`;
  }],
  stack: ["3 · Stack", () => {
    const column = (key, title, s, text) => card(title, `<p class="muted mb-2">size = ${s.size()}</p><div class="vstack"><b>TOP</b>${s.toArray().reverse().map((x, i) => `<div>${i === 0 ? '<span class="badge b-red">top</span> ' : ""}${text(x)}</div>`).join("") || `<span class="muted">(kosong)</span>`}<b>BOTTOM</b></div>${liveButtons(key, ["peek", "display"])}`);
    return `<div class="grid md:grid-cols-2 gap-4">${column("historyStack", "Riwayat perubahan status", historyStack, h => `${esc(h.text)}<br><span class="muted">${esc(h.by)} · ${fmt(h.at)}</span>`)}
      ${column("closedStack", "Tiket tertutup siap di-Undo", closedStack, c => `<b>${esc(c.id)}</b> · ${esc(c.point.location)}<br><span class="muted">${fmt(c.at)}</span>`)}</div>
      <button class="btn amber mt-4" data-act="undoClose" ${closedStack.size() ? "" : "disabled"}>Undo penutupan teratas — pop()</button>`;
  }],
  tree: ["4 · Tree & Rekursif", () => {
    const i = ui.impact, t = tree.totalAffected();
    return `<div class="grid lg:grid-cols-3 gap-4"><div class="lg:col-span-2 cols">${card("PipeTree", treeView(true))}</div><div class="cols">
      ${card("Terdampak saat ini", `<div class="big c-red">${num(t.warga)} warga</div><p class="muted">${t.kk} KK · ${t.areas.length} sub-blok (tanpa hitung ganda)</p><p class="small">${t.areas.map(esc).join(", ")}</p>`)}
      ${card("Konsol call trace — calculateImpact()", i ? `<p class="small">Jika <b>${esc(nodeName(i.id))}</b> rusak: <b>${i.warga} warga</b> (${i.kk} KK)</p><p class="small mt-1">${i.areas.map(esc).join(", ")}</p><pre class="out tall">${esc(i.trace.join("\n"))}</pre>` : emptyState("tree", "Belum ada jejak", 'Klik "Tandai rusak" atau "Simulasi dampak".'))}
      ${card("display()", liveButtons("tree", ["display"]))}</div></div>`;
  }],
  graph: ["5 · Graph & Dijkstra", () => {
    const r = ui.route;
    return `<div class="grid lg:grid-cols-3 gap-4"><div class="lg:col-span-2 cols">${card("WaterGraph — Adjacency List + kondisi jalan", mapBox(true) + `<p class="muted mt-2">Klik garis jalan untuk mengubah kondisi (Normal / Macet / Ditutup); Dijkstra dihitung ulang otomatis.</p>`)}
      ${card("Putar langkah Dijkstra (MinHeap & relaksasi)", playControls() + `<div id="play-box" class="mt-3">${playPanel()}</div>`)}
      ${r ? card("Rute normal vs rute saat ini", compareTable(r)) : ""}
      ${card("Tabel langkah relaksasi", r ? table(["#", "Simpul diambil", "Jarak (km-setara)", "Relaksasi (jarak baru)"], r.steps.map((s, i) => [i + 1, esc(s.visit), s.dist, esc(s.updates.join(", ") || "–")])) : emptyState("route", "Belum dijalankan", "Tekan dijkstra() untuk melihat langkahnya."))}</div>
      <div class="cols">${card("Jalankan Dijkstra", `${field("Asal", `<select class="inp" id="route-from" data-route="from">${vertexOpts("posko", ui.from)}</select>`)}${field("Tujuan", `<select class="inp" id="route-to" data-route="to">${vertexOpts("zona", ui.to)}</select>`)}<button class="btn wide" data-act="route">dijkstra()</button>`)}
      ${card("Kondisi ruas jalan", roadConditionHTML())}
      ${card("Adjacency List", `<pre class="out mb-3">${esc([...graph.adj].map(([id, l]) => `${id} → ${l.map(e => `${e.to}(${e.km})`).join(", ") || "-"}`).join("\n"))}</pre>${liveButtons("graph", ["display"])}`)}</div></div>`;
  }],
  log: ["6 · Log Big-O & Lab Uji", () => {
    const labCard = (k, title, ops, vals, ends, sep) => card(title, `${input("lab-" + k, "lab", `maxlength="20" placeholder="nilai / id (boleh kosong saat menambah)" aria-label="Nilai uji ${title}"`)}
      <div class="row mt-2">${ops.map(o => `<button class="btn sm" data-act="lab" data-id="${k}:${o}">${o}</button>`).join("")}</div>
      ${flow(vals.map(x => esc(x.id)), sep, ends[0], ends[1])}<pre class="out">${esc(lab.out[k] || "Hasil operasi tampil di sini.")}</pre>`);
    return `${card("Log operasi live", `<div class="toolbar"><select class="inp" id="log-struct" data-filter="logStruct" aria-label="Filter struktur data">${opts(Object.keys(LOG_GROUPS).map(k => [k, k === "Semua" ? "Semua struktur" : k]), ui.log.struct)}</select>
      <div class="search">${icon("search")}<input class="inp" id="log-q" data-filter="log" placeholder="Cari aktor, method, atau detail" aria-label="Cari log" value="${esc(ui.log.q)}"></div>
      <button class="btn" data-ui="csv">${icon("download")} Ekspor Log Big-O (CSV)</button></div><div id="log-results">${logResults()}</div>`)}
      <div class="mt-4">${scenarioCard()}</div>
      <h2 class="title mt-6">Lab Uji Sandbox <span class="muted">— data terpisah dari data operasional</span></h2>
      <div class="grid lg:grid-cols-3 gap-4">${labCard("q", "Queue", ["enqueue", "dequeue", "peek", "display"], lab.q.toArray(), ["FRONT", "REAR"], "→")}
      ${labCard("l", "SinglyLinkedList", ["append", "update", "remove", "find", "display"], lab.l.toArray(), ["HEAD", "NULL"], "→")}
      ${labCard("s", "Stack", ["push", "pop", "peek", "display"], lab.s.toArray().reverse(), ["TOP", "BOTTOM"], "|")}</div>
      <div class="mt-4">${card("Ringkasan kompleksitas waktu", table(["Struktur", "Operasi", "Big-O"], [["Queue", "enqueue / dequeue / peek", "O(1)"], ["Linked List", "append", "O(1)"], ["Linked List", "find / update / remove", "O(n)"], ["Stack", "push / pop / peek", "O(1)"], ["Queue, List, Stack", "display", "O(n)"], ["Tree", "find", "O(n)"], ["Tree", "calculateImpact", "O(k) node subtree; O(k·h) bila penggabungan daftar wilayah dihitung"], ["Min-Heap", "push / pop", "O(log n)"], ["Graph", "addEdge / removeEdge", "O(deg)"], ["Graph", "dijkstra", "O((V+E) log V)"]]))}</div>`;
  }]
};

/* ============================================================================
   18) KERANGKA HALAMAN, AUTH VIEW, NOTIFIKASI
   ============================================================================ */
const NAV = {
  warga: [["LAYANAN WARGA", ["portal", "tiket", "air"]]],
  teknisi: [["PEKERJAAN LAPANGAN", ["perbaikan", "jaringan", "undo"]]],
  sopir: [["PENGIRIMAN", ["tugas", "rute"]]],
  admin: [["RINGKASAN", ["dashboard", "users", "undo"]], ["OPERASIONAL", ["portal", "tiket", "air", "meja", "perbaikan", "jaringan", "tugas", "rute"]], ["SYSTEM ENGINE", ["monitor", "pengaturan"]]]
};
const allowed = u => NAV[u.role].flatMap(g => g[1]);
const brand = () => `<div class="brand"><span class="brand-mark">${icon("drop")}</span> TirtaSiaga</div>`;

function authView() {
  const t = tree.totalAffected(), healthy = !repairList.length && !t.warga;
  const sdg = (a, b) => `<div class="glass sdg"><b>${a}</b><small>${b}</small></div>`;
  const line = (k, v) => `<div class="status-line"><span>${k}</span><b>${v}</b></div>`;
  const forms = {
    login: ["Masuk ke akun Anda", `<form data-form="login">${field("Email", input("l-user", "login", 'autocomplete="username" required'))}${field("Kata sandi", password("l-pass", "password", "current-password"))}
      <button class="btn wide">Masuk</button></form>
      <div class="head-row mt-3"><button class="link" data-auth="forgot">Lupa kata sandi?</button><button class="link" data-auth="register">Buat akun baru</button></div>
      <div class="demo-box"><p>Isi Cepat Akun Demo <span class="muted">— sekali klik langsung masuk</span></p>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">${DEMO_USERS.map(d => `<button class="btn ghost sm" data-demo="${d[0]}">${d[4][0].toUpperCase() + d[4].slice(1)}</button>`).join("")}</div></div>`],
    register: ["Buat akun baru", `<form data-form="register">${field("Nama lengkap", input("g-name", "name", 'maxlength="60" autocomplete="name" required'))}
      <div class="grid sm:grid-cols-2 gap-2"><div>${field("Username", input("g-user", "username", 'maxlength="20" autocomplete="username" required'))}</div><div>${field("Email", input("g-mail", "email", 'type="email" maxlength="80" autocomplete="email" required'))}</div></div>
      ${field("No. telepon", input("g-tel", "phone", 'type="tel" maxlength="16" placeholder="08xxxxxxxxxx" required'))}<p class="muted">Pendaftaran mandiri khusus Warga Pelapor. Akun Teknisi, Sopir, dan Admin dibuat oleh Admin.</p>
      <div class="grid sm:grid-cols-2 gap-2"><div>${field("Kata sandi", password("g-pass", "password", "new-password"))}</div><div>${field("Ulangi sandi", password("g-conf", "confirm", "new-password"))}</div></div>
      <button class="btn wide">Daftar</button></form><button class="link mt-3" data-auth="login">← Sudah punya akun? Masuk</button>`],
    forgot: ["Atur ulang kata sandi", `<p class="muted">Gunakan kode pemulihan yang ditampilkan saat mendaftar. Bila hilang, minta Admin mereset sandi Anda.</p><form data-form="resetByCode">${field("Username atau email", input("f-user", "login", "required"))}${field("Kode pemulihan", input("f-code", "code", 'required autocomplete="off"'))}
      ${field("Kata sandi baru", password("f-pass", "password", "new-password"))}${field("Ulangi sandi baru", password("f-conf", "confirm", "new-password"))}<button class="btn wide">Simpan Sandi Baru</button></form><button class="link mt-3" data-auth="login">← Kembali ke halaman masuk</button>`]
  };
  const [title, body] = forms[ui.auth];
  return `<div class="auth"><aside class="auth-brand">
    <div>${brand()}<h1>Air bersih kembali mengalir, lebih cepat.</h1><p>Laporkan kebocoran pipa, pantau perbaikan, dan atur pengiriman air bersih darurat di sekitar Jl. Ketintang, Surabaya Selatan.</p></div>
    <div class="glass"><div class="head-row mb-2"><b>Status layanan Surabaya Selatan</b><span class="badge ${healthy ? "b-green" : "b-amber"}">${healthy ? "Normal" : "Ada gangguan"}</span></div>
      ${line("Titik sedang diperbaiki", repairList.length)}${line("Warga terdampak", num(t.warga))}${line("Laporan menunggu", reportQueue.size())}${line("Permintaan air menunggu", waterQueue.size())}</div>
    <div class="grid grid-cols-2 gap-3">${sdg("SDG 6", "Air Bersih dan Sanitasi Layak")}${sdg("SDG 11", "Kota dan Permukiman Berkelanjutan")}</div></aside>
    <main class="auth-form"><div class="auth-box"><h2>${title}</h2>${body}
    <p class="muted center">${DB.mode === "supabase" ? "Terhubung ke Supabase" : "Mode Demo · data tersimpan di perangkat ini"}</p></div></main></div>`;
}

/** Notifikasi diambil dari riwayat status, disaring sesuai role. */
function notifications() {
  const u = me();
  return historyStack.toArray().filter(h => {
    if (u.role === "admin") return true;
    if (u.role === "warga") return (reports[h.id] || requests[h.id] || {}).ownerId === u.id;
    if (u.role === "sopir") return h.id.startsWith("A-");
    return !h.id.startsWith("A-");
  }).reverse().slice(0, 12);
}
const seenKey = () => "tirtasiaga_seen_" + me().id;

function statusBadge() {
  if (DB.mode !== "supabase") return `<span class="badge b-amber" title="Data tersimpan di perangkat ini">● Mode Demo</span>`;
  return DB.online ? `<span class="badge b-green">● Database terhubung</span>` : `<span class="badge b-red">● Koneksi terputus</span>`;
}
function updateStatus() { const el = $("dbStatus"); if (el) el.innerHTML = statusBadge(); }

function shell(u) {
  const page = Pages[ui.page], notes = notifications(), seen = store.get(seenKey()) || "";
  const unread = notes.filter(n => n.at > seen).length;
  const initials = u.name.split(/\s+/).map(w => w[0]).slice(0, 2).join("").toUpperCase();
  return `<aside class="side" aria-label="Menu utama"><div class="side-head">${brand()}</div>
    <nav class="side-nav">${NAV[u.role].map(([g, ids]) => `<div class="group">${g}</div>${ids.map(id => `<button class="nav ${ui.page === id ? "on" : ""}" data-nav="${id}" ${ui.page === id ? 'aria-current="page"' : ""}>${icon(Pages[id].icon)}${Pages[id].title}</button>`).join("")}`).join("")}</nav>
    <div class="side-foot"><button class="nav" data-ui="password">${icon("key")}Ganti kata sandi</button><button class="nav" data-ui="logout">${icon("logout")}Keluar / ganti akun</button></div></aside>
    <div class="scrim" data-ui="drawer"></div>
    <div class="wrap"><header class="top"><button class="btn ghost icon burger" data-ui="drawer" aria-label="Buka menu">${icon("menu")}</button>
      <h1 class="page-title">${page.title}</h1>
      <span id="dbStatus">${statusBadge()}</span>
      <div class="rel"><button class="btn ghost icon" data-ui="bell" aria-label="Notifikasi, ${unread} belum dibaca" aria-expanded="${ui.bell}">${icon("bell")}${unread ? `<span class="badge b-red">${unread}</span>` : ""}</button>
        ${ui.bell ? `<div class="card drop"><b class="small">Aktivitas terbaru</b>${notes.map(n => `<div class="note">${esc(n.text)}<div class="muted">${esc(n.by)} · ${fmt(n.at)}</div></div>`).join("") || emptyState("bell", "Belum ada aktivitas")}</div>` : ""}</div>
      <div class="row"><div class="avatar">${esc(initials)}</div><div class="who wide-only"><b>${esc(u.name)}</b><span>${ROLES[u.role].label}</span></div></div>
      <button class="btn ghost icon wide-only" data-ui="logout" aria-label="Keluar">${icon("logout")}</button></header>
    <main class="content" id="main">${page.render()}</main></div>`;
}

/* ============================================================================
   19) RENDER, MODAL, DAN EVENT
   ============================================================================ */
function render() {
  const u = me();
  // Pertahankan isian yang sedang diketik, fokus, dan posisi geser saat layar digambar ulang
  const dirty = [...$("app").querySelectorAll("[data-dirty]")].map(el => [el.id, el.value, el.type]);
  const active = document.activeElement && $("app").contains(document.activeElement) ? document.activeElement : null;
  const focusSel = !active ? null : active.id ? "#" + CSS.escape(active.id) : active.dataset.node ? `[data-node="${active.dataset.node}"]` : active.dataset.toggle ? `[data-toggle="${active.dataset.toggle}"]` : null;
  const navScroll = document.querySelector(".side-nav")?.scrollTop || 0;
  const mapScroll = document.querySelector(".map-scroll")?.scrollLeft || 0;
  if (!u) { ui.page = null; ui.bell = false; document.body.classList.remove("drawer"); $("app").innerHTML = authView(); }
  else {
    if (!allowed(u).includes(ui.page)) ui.page = ROLES[u.role].home;
    $("app").innerHTML = shell(u);
    document.querySelector(".side-nav").scrollTop = navScroll;
    const map = document.querySelector(".map-scroll");
    if (map) map.scrollLeft = mapScroll;
  }
  dirty.forEach(([id, v]) => { const el = $(id); if (el) { el.value = v; el.dataset.dirty = "1"; } });
  if (focusSel) $("app").querySelector(focusSel)?.focus({ preventScroll: true });
}
let refreshTimer;
/** Menyegarkan tabel log saat ada operasi baru dari perangkat/tab lain. */
function scheduleLiveRefresh() {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => { if ($("log-results")) $("log-results").innerHTML = logResults(); }, 150);
}

let toastTimer;
function toast(msg, ok = true) {
  const t = $("toast");
  t.innerHTML = `${icon(ok ? "check" : "alert")}<span>${esc(msg)}</span>`;
  t.className = "toast" + (ok ? "" : " bad");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add("hidden"), 4000);
}

/* ---------- Modal (pengganti alert/confirm bawaan) ---------- */
let modalResolve = null, modalReturn = null;
function openModal(title, body, buttons, ic = "info", tone = "") {
  closeModal(false);
  modalReturn = document.activeElement;
  $("modal").innerHTML = `<div class="card dialog"><span class="dialog-icon ${tone}">${icon(ic, "lg")}</span><h2 class="title">${title}</h2>${body}<div class="dialog-actions">${buttons}</div></div>`;
  $("modal").setAttribute("aria-label", title);
  $("modal").classList.remove("hidden");
  ($("modal").querySelector("input") || $("modal").querySelector(".dialog-actions button"))?.focus();   // fokus awal ke "Batal"
}
function closeModal(result) {
  const wasOpen = !$("modal").classList.contains("hidden");
  $("modal").classList.add("hidden"); $("modal").innerHTML = "";
  if (wasOpen && modalReturn?.isConnected) modalReturn.focus({ preventScroll: true });
  if (modalResolve) { const r = modalResolve; modalResolve = null; r(result); }
}
function confirmModal(title, text, yes, tone = "") {
  return new Promise(resolve => {
    openModal(title, `<p class="small">${esc(text)}</p>`, `<button class="btn ghost" data-modal="no">Batal</button><button class="btn ${tone}" data-modal="yes">${yes}</button>`,
      tone === "green" ? "check" : tone ? "alert" : "info", tone);
    modalResolve = resolve;
  });
}
const showCode = (title, text, code) => openModal(title, `<p class="muted">${esc(text)}</p><pre class="out code">${esc(code)}</pre>`, `<button class="btn" data-modal="no">Sudah saya simpan</button>`, "key");

const CONFIRM = {
  closePoint: id => ["Selesaikan perbaikan?", `Perbaikan ${id} akan ditandai selesai.`, "Ya, selesai", "green"],
  undoClose: () => ["Buka kembali tiket?", "Tiket yang terakhir ditutup akan dikembalikan ke daftar perbaikan.", "Buka kembali", "amber"],
  finishWater: id => ["Air sudah terkirim?", `Tugas ${id} akan ditandai selesai.`, "Ya, terkirim", "green"],
  deleteUser: id => ["Hapus akun?", `Akun ${users[id]?.name} akan dihapus permanen.`, "Hapus", "red"],
  resetUserPassword: id => ["Reset kata sandi?", `Sandi lama ${users[id]?.name} tidak akan berlaku lagi.`, "Reset", "amber"],
  toggleUser: id => users[id]?.active ? ["Nonaktifkan akun?", `${users[id].name} tidak akan bisa masuk sampai diaktifkan kembali.`, "Nonaktifkan", "amber"] : null,
  setRole: (id, data) => ["Ubah peran pengguna?", `${users[id]?.name} akan menjadi ${ROLES[data.role]?.label}.`, "Ubah peran", "amber"],
  resetData: () => ["Reset data operasional?", DB.mode === "firebase" ? "Berlaku untuk SEMUA pengguna dan tidak dapat dibatalkan." : "Data operasional di perangkat ini diganti data contoh.", "Reset data", "red"],
  loadScenario: id => ["Muat skenario demo?", `${SCENARIOS[id]?.title}. Data operasional saat ini (laporan, antrean, perbaikan, kondisi jalan) diganti data skenario; akun tetap.`, "Muat skenario", "amber"]
};

let busy = false;
/** Menjalankan aksi yang mengubah data, menyimpan, lalu menggambar ulang. */
async function perform(name, data = {}, id, form) {
  if (busy) return toast("Masih menyimpan, mohon tunggu.", false);
  const ask = CONFIRM[name]?.(id, data);
  if (ask && !await confirmModal(...ask)) return;
  busy = true;
  try {
    const result = await Actions[name](data, id);
    const saved = await DB.save();
    if (!saved) { toast("Gagal menyimpan (data baru saja berubah atau akses ditolak). Silakan ulangi.", false); render(); return; }
    form?.querySelectorAll("[data-dirty]").forEach(el => delete el.dataset.dirty);
    result.after?.();
    if (name === "changePassword") closeModal();
    render();
    toast(result.msg || result);
  } catch (e) { toast(e.message, false); }
  finally { busy = false; }
}
const formData = form => Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, /^(password|confirm|old)$/.test(k) ? v : v.trim()]));

function login(loginName, password) {
  const u = Auth.findByLogin(loginName);
  if (!u || hashSecret(password, u.salt) !== u.hash) return toast("Username/email atau kata sandi salah.", false);
  if (!u.active) return toast("Akun dinonaktifkan. Hubungi Admin.", false);
  Auth.start(u);
  stopAnim();
  Object.assign(ui, { play: null, dfs: null, page: ROLES[u.role].home, auth: "login", route: null, impact: null, find: null, findId: "", live: {},
    collapsed: new Set(), ticket: { status: "Semua", q: "" }, log: { struct: "Semua", q: "" } });
  $("app").innerHTML = "";
  render();
  toast(`Selamat datang, ${u.name}.`);
}

/** Klik simpul peta: posko = asal, zona = tujuan. */
function pickNode(id) {
  const v = graph.vertices.get(id);
  if (!v || v.type === "simpang") return;
  const key = v.type === "posko" ? "from" : "to";
  if (ui[key] !== id) { ui[key] = id; ui.route = null; stopAnim(); ui.play = null; }
  render();
  toast(`${v.type === "posko" ? "Asal" : "Tujuan"}: ${v.name}`);
}

document.addEventListener("submit", e => {
  e.preventDefault();
  const f = e.target;
  if (f.matches("[data-find]")) {
    const id = $("find-id").value.trim().toUpperCase();
    if (!id) return toast("Isi ID yang dicari.", false);
    ui.findId = id;
    ui.find = { id, data: repairList.find(id), steps: repairList._search(id).steps };
    delete $("find-id").dataset.dirty;
    return render();
  }
  const name = f.dataset.form;
  if (name === "login") { const d = formData(f); return login(d.login, d.password); }
  if (name) perform(name, formData(f), f.dataset.id, f);
});

document.addEventListener("click", e => {
  const el = e.target.closest("[data-modal],[data-eye],[data-edge],[data-setcond],[data-node],[data-toggle],[data-status],[data-ui],[data-nav],[data-engine],[data-auth],[data-demo],[data-act]");
  if (ui.bell && !e.target.closest(".drop") && el?.dataset.ui !== "bell") { ui.bell = false; document.querySelector(".drop")?.remove(); }
  if (!el) return;
  const d = el.dataset;
  if (d.modal) return closeModal(d.modal === "yes");
  if (d.eye) {                                   // tampilkan / sembunyikan kata sandi
    const box = $(d.eye), show = box.type === "password";
    box.type = show ? "text" : "password";
    el.innerHTML = icon(show ? "eyeoff" : "eye");
    el.setAttribute("aria-pressed", show);
    el.setAttribute("aria-label", show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi");
    return;
  }
  if (d.edge) return openRoadModal(d.edge);
  if (d.setcond) { const [a, b, cond] = d.setcond.split("|"); closeModal(false); return perform("setCondition", { a, b, cond }); }
  if (d.node) return pickNode(d.node);
  if (d.toggle) { if (!ui.collapsed.delete(d.toggle)) ui.collapsed.add(d.toggle); return render(); }
  if (d.status) { ui.ticket.status = d.status; return render(); }
  if (d.demo) {                                  // isi formulir lalu masuk
    const u = users[d.demo];
    if (!u) return toast("Akun demo tidak ditemukan.", false);
    $("l-user").value = u.username; $("l-pass").value = DEMO_PASSWORD;
    return login(u.username, DEMO_PASSWORD);
  }
  if (d.auth) { ui.auth = d.auth; $("app").innerHTML = ""; return render(); }
  if (d.nav) { stopAnim(); ui.page = d.nav; ui.bell = false; document.body.classList.remove("drawer"); $("main").innerHTML = ""; render(); return scrollTo(0, 0); }
  if (d.engine) { stopAnim(); ui.engine = d.engine; $("main").innerHTML = ""; return render(); }
  if (d.ui === "drawer") return document.body.classList.toggle("drawer");
  if (d.ui === "bell") { ui.bell = !ui.bell; if (ui.bell) store.set(seenKey(), nowISO()); return render(); }
  if (d.ui && d.ui.startsWith("play:")) return playCtl(d.ui.slice(5));
  if (d.ui && d.ui.startsWith("dfs:")) return dfsCtl(d.ui.slice(4));
  if (d.ui === "expand") { ui.collapsed.clear(); return render(); }
  if (d.ui === "collapse") { ui.collapsed = new Set(tree.traverse().filter(x => x.depth > 0 && x.node.children.length).map(x => x.node.id)); return render(); }
  if (d.ui === "csv") return exportCSV();
  if (d.ui === "logout") {
    document.body.classList.remove("drawer");
    return confirmModal("Keluar dari akun?", "Anda akan kembali ke halaman masuk dan bisa memakai akun lain.", "Keluar").then(ok => { if (ok) { Auth.logout(); ui.auth = "login"; $("app").innerHTML = ""; render(); } });
  }
  if (d.ui === "password") {
    document.body.classList.remove("drawer");
    const p = (id, n, l) => field(l, password(id, n, n === "old" ? "current-password" : "new-password"));
    return openModal("Ganti kata sandi", `<form data-form="changePassword" id="pwForm">${p("c-old", "old", "Sandi lama")}${p("c-new", "password", "Sandi baru")}${p("c-conf", "confirm", "Ulangi sandi baru")}</form>`,
      `<button class="btn ghost" data-modal="no">Batal</button><button class="btn" form="pwForm">Simpan</button>`, "key");
  }
  const { act, id } = d;
  if (!act) return;
  e.preventDefault();
  if (!me()) return render();
  if (act === "impact") { ui.impact = { id, ...tree.impactOf(id) }; render(); }
  else if (act === "route") { stopAnim(); ui.play = null; ui.route = computeRoute(ui.from, ui.to); render(); }
  else if (act === "goRoute") { ui.to = id; stopAnim(); ui.play = null; ui.route = computeRoute(ui.from, id); ui.page = "rute"; render(); }
  else if (act === "lab") { const [k, op] = id.split(":"); runLab(k, op); const i = $("lab-" + k); if (i) delete i.dataset.dirty; render(); }
  else if (act === "live") { const [k, op] = id.split(":"), r = LIVE[k][op](); ui.live[k] = op === "peek" ? `peek() → ${r ? JSON.stringify(r) : "null"}` : r; render(); }
  else perform(act, {}, id);
});

document.addEventListener("input", e => {
  const el = e.target, d = el.dataset;
  // Filter diperbarui sebagian agar posisi kursor tidak melompat
  if (d.filter === "ticket") { ui.ticket.q = el.value; $("ticket-results").innerHTML = ticketResults(); return; }
  if (d.filter === "log") { ui.log.q = el.value; $("log-results").innerHTML = logResults(); return; }
  if (el.id && $("app").contains(el) && !d.filter && !d.route && !d.roleOf) d.dirty = "1";
});
document.addEventListener("change", e => {
  const d = e.target.dataset;
  if (d.route) { ui[d.route] = e.target.value; ui.route = null; stopAnim(); ui.play = null; render(); }
  if (d.dfsroot) { stopAnim(); ui.dfsRoot = e.target.value; ui.dfs = null; render(); }
  if (d.filter === "logStruct") { ui.log.struct = e.target.value; $("log-results").innerHTML = logResults(); }
  if (d.roleOf) perform("setRole", { role: e.target.value }, d.roleOf).then(render);
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape") { closeModal(false); document.body.classList.remove("drawer"); return; }
  if ((e.key === "Enter" || e.key === " ") && e.target.dataset?.node) { e.preventDefault(); return pickNode(e.target.dataset.node); }
  if ((e.key === "Enter" || e.key === " ") && e.target.dataset?.edge) { e.preventDefault(); return openRoadModal(e.target.dataset.edge); }
  if (e.key === "Tab" && !$("modal").classList.contains("hidden")) {       // fokus tetap di dalam modal
    const f = [...$("modal").querySelectorAll("button,input")], first = f[0], last = f[f.length - 1];
    if (!$("modal").contains(document.activeElement) || (!e.shiftKey && document.activeElement === last)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  }
});
setInterval(() => document.querySelectorAll("[data-eta]").forEach(el => el.textContent = remaining(el.dataset.eta)), 30000);

async function start() {
  await DB.init();
  Auth.restore();
  render();
}
document.addEventListener("change", e => {
  const el = e.target; if (!el.dataset || !el.dataset.photo || !el.files[0]) return;
  const img = new Image(), url = URL.createObjectURL(el.files[0]);
  img.onload = () => { const k = Math.min(1, 640 / img.width), c = document.createElement("canvas"); c.width = img.width * k; c.height = img.height * k; c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); window.__foto = c.toDataURL("image/jpeg", 0.6); URL.revokeObjectURL(url); };
  img.src = url;
});
