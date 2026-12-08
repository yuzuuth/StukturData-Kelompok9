"use strict";
const SUPABASE_URL = "https://buzjzhjgcjxpyugokkwc.supabase.co";
const SUPABASE_KEY = "sb_publishable_dpkw2Ev7LB39bpZqahfQNg_gx7OuY-B"; // JANGAN pakai service_role / secret key
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };

Object.assign(DB, {
  mode: "supabase", uid: null,
  async init() {
    OpLog.sink = () => {};
    hydrate(seedState());
    try {
      const { session } = ok(await sb.auth.getSession());
      if (session) await this.load(session.user.id);
    } catch (e) { toast("Gagal terhubung: " + e.message, false); }
    sb.channel("state").on("postgres_changes", { event: "*", schema: "public", table: "app_state" }, async p => {
      if (this.uid && p.new.rev !== rev) { await this.load(this.uid); render(); }
    }).subscribe();
  },
  async load(uid) {
    const list = ok(await sb.from("profiles").select("*"));
    const map = Object.fromEntries(list.map(p => [p.id, { ...p, demo: false, createdAt: p.created_at }]));
    if (!map[uid] || !map[uid].active) { await sb.auth.signOut(); this.uid = null; throw new Error("Akun tidak aktif."); }
    const row = ok(await sb.from("app_state").select("rev,data").maybeSingle());
    hydrate(row ? { ...row.data, rev: row.rev, users: map } : { ...seedState(), rev: 0, users: map });
    this.uid = uid;
  },
  async save() {
    if (!this.uid) return true;
    const base = rev, data = JSON.parse(JSON.stringify(serialize()));
    delete data.users;
    Object.values(data.reports).forEach(r => delete r.phone); // privasi: telepon hanya di profiles
    const { data: saved, error } = await sb.rpc("save_state", { p_base: base, p_data: data });
    if (saved && !error) { rev = base + 1; return true; }
    await this.load(this.uid);
    return false;
  }
});

Object.assign(Auth, {
  user: () => (DB.uid && users[DB.uid]) || null,
  start() {}, restore() {},
  logout() { DB.uid = null; users = demoUsers(); sb.auth.signOut(); }
});

login = async function (name, password) {
  try {
    const email = name.includes("@") ? name.trim() : name.trim() + "@demo.id";
    const { user } = ok(await sb.auth.signInWithPassword({ email, password }));
    await DB.load(user.id);
    Object.assign(ui, { play: null, dfs: null, page: ROLES[me().role].home, auth: "login", route: null, impact: null, find: null, findId: "", live: {} });
    render();
  } catch (e) { toast(e.message, false); }
};

Object.assign(Actions, {
  async register(f) {
    if (!f.name) throw new Error("Nama lengkap wajib diisi.");
    if (!/^(\+62|0)[0-9]{8,13}$/.test((f.phone || "").trim())) throw new Error("No. telepon tidak valid.");
    checkPassword(f.password, f.confirm);
    const res = ok(await sb.auth.signUp({ email: f.email, password: f.password,
      options: { data: { name: f.name, username: f.username, phone: f.phone.trim() } } }));
    if (!res.session) return "Cek email Anda untuk konfirmasi, lalu masuk.";
    await DB.load(res.user.id);
    return { msg: "Akun berhasil dibuat.", after: () => { ui.page = "portal"; } };
  },
  async changePassword(f) {
    checkPassword(f.password, f.confirm);
    ok(await sb.auth.signInWithPassword({ email: me().email, password: f.old }));
    ok(await sb.auth.updateUser({ password: f.password }));
    return "Kata sandi diganti.";
  },
  async setRole(f, id) {
    const u = editableUser(id);
    ok(await sb.from("profiles").update({ role: f.role }).eq("id", id));
    u.role = f.role;
    return `Peran ${u.name} diubah.`;
  },
  async toggleUser(_, id) {
    const u = editableUser(id);
    ok(await sb.from("profiles").update({ active: !u.active }).eq("id", id));
    u.active = !u.active;
    return `Akun ${u.name} diperbarui.`;
  },
  deleteUser() { throw new Error("Hapus akun lewat dashboard Supabase > Authentication."); },
  resetUserPassword() { throw new Error("Reset sandi lewat dashboard Supabase > Authentication."); },
  resetByCode() { throw new Error("Hubungi Admin untuk reset kata sandi."); }
});

start();
