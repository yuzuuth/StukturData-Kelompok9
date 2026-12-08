"use strict";
/* Data master (pipa, titik peta, jalan) dibaca dari Supabase. Data di app.js hanya cadangan. */
async function loadMaster() {
  const get = async (t, order) => {
    const { data, error } = await sb.from(t).select("*").order(order);
    if (error) throw new Error(error.message);
    if (!data.length) throw new Error("Tabel " + t + " kosong");
    return data;
  };
  const [pipa, titik, jalan] = await Promise.all([
    get("jaringan_pipa_tree", "urutan"), get("graph_vertices", "urutan"), get("graph_edges", "id_edge")]);

  const nodes = Object.fromEntries(pipa.map(p => [p.id_node, new PipeTreeNode(p.id_node, p.nama_wilayah, p.level_hierarki, p.jumlah_kk, Math.round(p.jumlah_kk * 3.6))]));
  pipa.forEach(p => { if (p.parent_id) nodes[p.parent_id].addChild(nodes[p.id_node]); });
  tree.root = nodes[pipa.find(p => !p.parent_id).id_node];

  VERTICES.splice(0, VERTICES.length, ...titik.map(v => [v.id_vertex, v.nama_lokasi, v.kategori_titik, v.x, v.y]));
  ROADS.splice(0, ROADS.length, ...jalan.map(e => [e.vertex_asal, e.vertex_tujuan, Number(e.jarak_km), e.lintas_rel]));
  Object.keys(ZONE_TREE).forEach(k => delete ZONE_TREE[k]);
  pipa.forEach(p => { if (p.id_vertex) (ZONE_TREE[p.id_vertex] ||= []).push(p.id_node); });
  KA.clear(); ROADS.filter(r => r[3]).forEach(r => KA.add([r[0], r[1]].sort().join("|")));
}
const startAsli = start;
start = async function () {
  try { await loadMaster(); }
  catch (e) { console.warn(e); toast("Data master gagal dimuat, memakai data cadangan.", false); }
  await startAsli();
};
// Sembunyikan panel status di halaman login (angkanya data contoh, bukan dari database)
document.head.insertAdjacentHTML("beforeend", "<style>.auth-brand .glass:not(.sdg){display:none}</style>");