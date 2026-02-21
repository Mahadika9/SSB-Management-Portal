const STORE_KEY = "SSB_PORTAL_SESSION_V1";

// ---------- Helpers ----------
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

function saveSession(session){
  localStorage.setItem(STORE_KEY, JSON.stringify(session));
}
function loadSession(){
  const raw = localStorage.getItem(STORE_KEY);
  if(!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}
function clearSession(){
  localStorage.removeItem(STORE_KEY);
}

function fmtDate(iso){
  if(!iso) return "-";
  const d = new Date(iso);
  return d.toLocaleDateString("id-ID", { day:"2-digit", month:"short", year:"numeric" });
}

function upcoming(items, dateKey, limit=5){
  return [...items]
    .filter(x => x[dateKey])
    .sort((a,b)=> new Date(a[dateKey]) - new Date(b[dateKey]))
    .slice(0, limit);
}

function ssbNameById(state, ssbId){
  const s = state.ssb.find(x => x.id === ssbId);
  return s ? s.name : "—";
}

function confirmDelete(label){
  return confirm(`Hapus ${label}? Tindakan ini tidak bisa dibatalkan.`);
}

// ---------- API Helpers ----------
async function apiPost(url, dataObj, file=null){
  const fd = new FormData();
  Object.entries(dataObj).forEach(([k,v]) => fd.append(k, v));
  if(file) fd.append("foto", file);

  const res = await fetch(url, { method:"POST", body: fd });

  // FIX: selalu baca TEXT dulu
  const raw = await res.text();
  let json = null;
  try { json = JSON.parse(raw); } catch { /* backend mungkin balas "OK" */ }

  if(!res.ok){
    const msg = (json && json.error) ? json.error : (raw || "Request gagal");
    throw new Error(msg);
  }

  // jika backend balas JSON, return itu. kalau "OK", return object aman.
  return json || { ok: true, raw };
}

async function apiGet(url){
  const res = await fetch(url);

  const raw = await res.text();
  let json = null;
  try { json = JSON.parse(raw); } catch {}

  if(!res.ok){
    const msg = (json && json.error) ? json.error : (raw || "Request gagal");
    throw new Error(msg);
  }

  // pastikan selalu array/object valid
  return json ?? [];
}

// ---------- App State (semua data akan diisi dari DB) ----------
let state = {
  ssb: [],
  students: [],
  trainings: [],
  tournaments: [],
  session: loadSession()
};

// ---------- Fetch semua data dari DB ----------
async function refreshAllFromDB(){
  const [ssbRows, siswaRows, latihanRows, turnamenRows] = await Promise.all([
    apiGet("api/ssb_list.php"),
    apiGet("api/siswa_list.php"),
    apiGet("api/latihan_list.php"),
    apiGet("api/turnamen_list.php"),
  ]);

  state.ssb = (ssbRows || []).map(r => ({
    id: String(r.id),
    name: r.nama_ssb,
    address: r.alamat || "",
    contact: r.kontak || ""
  }));

  // FIX: siswa hanya kolom: id,nama,umur,posisi,foto
  state.students = siswaRows.map(r => ({
  id: String(r.id),
  name: r.nama,
  age: Number(r.umur),
  position: r.posisi,
  photo: r.foto || "",
  ssbId: r.ssb_id ? String(r.ssb_id) : "",
  active: Number(r.status_aktif) === 1
}));

  state.trainings = (latihanRows || []).map(r => ({
    id: String(r.id),
    date: r.tanggal,
    time: (r.waktu || "").slice(0,5),
    ssbId: String(r.ssb_id),
    location: r.lokasi
  }));

  state.tournaments = (turnamenRows || []).map(r => ({
    id: String(r.id),
    name: r.nama_turnamen,
    date: r.tanggal,
    ssbId: String(r.ssb_id),
    location: r.lokasi
  }));

  renderAll();
}

// ---------- Modal Builder ----------
const modal = $("#modal");
const modalTitle = $("#modalTitle");
const modalForm = $("#modalForm");
const modalCloseBtn = $("#modalCloseBtn");
const modalCancelBtn = $("#modalCancelBtn");

let modalOnSave = null;
let lastFocusEl = null;

function openModal(title, fieldsHtml, onSave){
  lastFocusEl = document.activeElement;

  modalTitle.textContent = title;
  modalForm.innerHTML = fieldsHtml;
  modalOnSave = onSave;

  modal.classList.remove("hidden");
  modal.setAttribute("aria-hidden", "false");

  // FIX: fokuskan ke input pertama biar aksesibilitas oke
  const first = modalForm.querySelector("input,select,textarea,button");
  if(first) first.focus();
}

function closeModal(){
  // FIX: jangan sembunyikan elemen yang masih fokus
  if(document.activeElement && modal.contains(document.activeElement)){
    document.activeElement.blur();
  }

  modal.classList.add("hidden");
  modal.setAttribute("aria-hidden", "true");
  modalForm.innerHTML = "";
  modalOnSave = null;

  if(lastFocusEl) lastFocusEl.focus();
  lastFocusEl = null;
}

modalCloseBtn.addEventListener("click", closeModal);
modalCancelBtn.addEventListener("click", closeModal);

modalForm.addEventListener("submit", async (e)=>{
  e.preventDefault();
  if(typeof modalOnSave === "function"){
    const fd = new FormData(modalForm);
    const data = Object.fromEntries(fd.entries());
    await modalOnSave(data);
  }
});

// ---------- Auth ----------
const loginPage = $("#loginPage");
const appPage = $("#appPage");
const loginForm = $("#loginForm");
const userInfo = $("#userInfo");
const logoutBtn = $("#logoutBtn");

function showApp(){
  loginPage.classList.add("hidden");
  appPage.classList.remove("hidden");

  const s = state.session;
  userInfo.textContent = `Login sebagai: ${s.username}`;
}

function showLogin(){
  appPage.classList.add("hidden");
  loginPage.classList.remove("hidden");
}

loginForm.addEventListener("submit", async (e)=>{
  e.preventDefault();

  const username = $("#username").value.trim();
  const password = $("#password").value.trim();
  if(!username || !password) return;

  try{
    await apiPost("api/auth_login.php", { username, password });
    state.session = { username, loginAt: new Date().toISOString() };
    saveSession(state.session);

    showApp();
    await refreshAllFromDB();
  }catch(err){
    alert(err.message);
  }
});

logoutBtn.addEventListener("click", ()=>{
  state.session = null;
  clearSession();
  showLogin();
});

// ---------- Tabs ----------
$$(".tab").forEach(btn=>{
  btn.addEventListener("click", ()=>{
    $$(".tab").forEach(b=>b.classList.remove("active"));
    $$(".tab-content").forEach(c=>c.classList.remove("active"));
    btn.classList.add("active");
    $("#"+btn.dataset.tab).classList.add("active");
  });
});

// ---------- Seed Button (opsional) ----------
$("#seedBtn")?.addEventListener("click", ()=>{
  alert("Seed dimatikan karena sekarang semua data dari database.\nSilakan input manual lewat form.");
});

// ---------- CRUD: SSB ----------
const ssbTableBody = $("#ssbTableBody");

$("#addSSBBtn").addEventListener("click", ()=>{
  openModal("Tambah SSB", `
    <label>Nama SSB
      <input name="name" required placeholder="Nama SSB" />
    </label>
    <label>Alamat
      <input name="address" placeholder="Alamat" />
    </label>
    <label>Kontak
      <input name="contact" placeholder="No HP / Email" />
    </label>
  `, async (data)=>{
    try{
      await apiPost("api/ssb_create.php", {
        nama_ssb: data.name,
        alamat: data.address || "",
        kontak: data.contact || ""
      });
      closeModal();
      await refreshAllFromDB();
    }catch(err){
      alert(err.message);
    }
  });
});

function editSSB(id){
  const item = state.ssb.find(x=>x.id===id);
  if(!item) return;

  openModal("Edit SSB", `
    <label>Nama SSB
      <input name="name" required value="${escapeHtml(item.name)}" />
    </label>
    <label>Alamat
      <input name="address" value="${escapeHtml(item.address)}" />
    </label>
    <label>Kontak
      <input name="contact" value="${escapeHtml(item.contact)}" />
    </label>
  `, async (data)=>{
    try{
      await apiPost("api/ssb_update.php", {
        id: item.id,
        nama_ssb: data.name,
        alamat: data.address || "",
        kontak: data.contact || ""
      });
      closeModal();
      await refreshAllFromDB();
    }catch(err){
      alert(err.message);
    }
  });
}

async function deleteSSB(id){
  const ssb = state.ssb.find(x => x.id === id);
  if(!ssb) return;
  if(!confirmDelete(`SSB "${ssb.name}"`)) return;

  try{
    await apiPost("api/ssb_delete.php", { id });
    await refreshAllFromDB();
  }catch(err){
    alert("Gagal menghapus SSB: " + err.message);
  }
}

// ---------- CRUD: Students ----------
const studentsTableBody = $("#studentsTableBody");
$("#addStudentBtn").addEventListener("click", ()=> openStudentModal());

function openStudentModal(existingId=null){
  const isEdit = Boolean(existingId);
  const item = isEdit ? state.students.find(x=>x.id===existingId) : null;

  const ssbOptions = [
    `<option value="" disabled ${!isEdit ? "selected" : ""}>Pilih SSB</option>`,
    ...state.ssb.map(s => `
      <option value="${s.id}" ${(isEdit && item.ssbId === s.id) ? "selected" : ""}>
        ${escapeHtml(s.name)}
      </option>
    `)
  ].join("");

  openModal(isEdit ? "Edit Siswa" : "Tambah Siswa", `
    ${isEdit ? `<input type="hidden" name="id" value="${item.id}" />` : ""}

    <label>Nama
      <input name="name" required placeholder="Nama siswa" value="${isEdit ? escapeHtml(item.name) : ""}" />
    </label>

    <label>Umur
      <input name="age" type="number" min="0" required placeholder="12" value="${isEdit ? item.age : ""}" />
    </label>

    <label>Posisi
      <select name="position" required>
        ${["GK","DF","MF","FW"].map(p=>`<option value="${p}" ${(isEdit && item.position===p)?"selected":""}>${p}</option>`).join("")}
      </select>
    </label>

    <label>SSB
      <select name="ssbId" required>
        ${ssbOptions}
      </select>
    </label>

    <label>Status
      <select name="active" required>
        <option value="1" ${(!isEdit || item.active) ? "selected" : ""}>Aktif</option>
        <option value="0" ${(isEdit && !item.active) ? "selected" : ""}>Nonaktif</option>
      </select>
    </label>

    <label>Upload Foto
      <input name="photo" type="file" accept="image/*" />
      <span class="muted small">Pilih file gambar (jpg/png).</span>
    </label>
  `, async (data)=>{
    try{
      const fileInput = modalForm.querySelector('input[name="photo"]');
      const file = fileInput?.files?.[0] || null;

      const payload = {
        nama: data.name,
        umur: String(data.age),
        posisi: data.position,
        ssb_id: data.ssbId,
        status_aktif: data.active
      };

      const url = isEdit ? "api/siswa_update.php" : "api/siswa_create.php";
      if(isEdit) payload.id = item.id;

      await apiPost(url, payload, file);

      closeModal();
      await refreshAllFromDB();
    }catch(err){
      alert("Error: " + err.message);
    }
  });
}

// NOTE: tombol delete/edit siswa tidak dipakai di tabel (karena kolom aksi sudah dihapus)
// tapi fungsinya tetap ada kalau nanti mau dipakai lagi.
async function deleteStudent(id){
  const st = state.students.find(x=>x.id===id);
  if(!st) return;
  if(!confirmDelete(`siswa "${st.name}"`)) return;

  try{
    await apiPost("api/siswa_delete.php", { id });
    await refreshAllFromDB();
  }catch(err){
    alert(err.message);
  }
}

// ---------- CRUD: Training (Latihan) ----------
const trainingTableBody = $("#trainingTableBody");
$("#addTrainingBtn").addEventListener("click", ()=> openTrainingModal());

function openTrainingModal(existingId=null){
  const isEdit = Boolean(existingId);
  const item = isEdit ? state.trainings.find(x=>x.id===existingId) : null;

  const ssbOptions = [
    `<option value="">SSB</option>`,
    ...state.ssb.map(s=>`<option value="${s.id}" ${item?.ssbId===s.id ? "selected":""}>${escapeHtml(s.name)}</option>`)
  ].join("");

  openModal(isEdit ? "Edit Jadwal Latihan" : "Tambah Jadwal Latihan", `
    <label>Tanggal
      <input name="date" type="date" required value="${isEdit ? item.date : ""}" />
    </label>
    <label>Waktu
      <input name="time" type="time" required value="${isEdit ? item.time : ""}" />
    </label>
    <label>SSB
      <select name="ssbId" required>${ssbOptions}</select>
    </label>
    <label>Lokasi
      <input name="location" required placeholder="Lapangan ..." value="${isEdit ? escapeHtml(item.location) : ""}" />
    </label>
  `, async (data)=>{
    const payload = {
      ssb_id: data.ssbId,
      tanggal: data.date,
      waktu: data.time,
      lokasi: data.location
    };

    try{
      if(isEdit){
        await apiPost("api/latihan_update.php", { id: item.id, ...payload });
      }else{
        await apiPost("api/latihan_create.php", payload);
      }
      closeModal();
      await refreshAllFromDB();
    }catch(err){
      alert(err.message);
    }
  });
}

async function deleteTraining(id){
  const item = state.trainings.find(x=>x.id===id);
  if(!item) return;
  if(!confirmDelete("jadwal latihan")) return;

  try{
    await apiPost("api/latihan_delete.php", { id });
    await refreshAllFromDB();
  }catch(err){
    alert(err.message);
  }
}

// ---------- CRUD: Tournament (Turnamen) ----------
const tournamentTableBody = $("#tournamentTableBody");
$("#addTournamentBtn").addEventListener("click", ()=> openTournamentModal());

function openTournamentModal(existingId=null){
  const isEdit = Boolean(existingId);
  const item = isEdit ? state.tournaments.find(x=>x.id===existingId) : null;

  const ssbOptions = [
    `<option value="">SSB</option>`,
    ...state.ssb.map(s=>`<option value="${s.id}" ${item?.ssbId===s.id ? "selected":""}>${escapeHtml(s.name)}</option>`)
  ].join("");

  openModal(isEdit ? "Edit Jadwal Turnamen" : "Tambah Jadwal Turnamen", `
    <label>Nama Turnamen
      <input name="name" required placeholder="Nama turnamen" value="${isEdit ? escapeHtml(item.name) : ""}" />
    </label>
    <label>Tanggal
      <input name="date" type="date" required value="${isEdit ? item.date : ""}" />
    </label>
    <label>SSB
      <select name="ssbId" required>${ssbOptions}</select>
    </label>
    <label>Lokasi
      <input name="location" required placeholder="Stadion ..." value="${isEdit ? escapeHtml(item.location) : ""}" />
    </label>
  `, async (data)=>{
    const payload = {
      ssb_id: data.ssbId,
      nama_turnamen: data.name,
      tanggal: data.date,
      lokasi: data.location
    };

    try{
      if(isEdit){
        await apiPost("api/turnamen_update.php", { id: item.id, ...payload });
      }else{
        await apiPost("api/turnamen_create.php", payload);
      }
      closeModal();
      await refreshAllFromDB();
    }catch(err){
      alert(err.message);
    }
  });
}

async function deleteTournament(id){
  const item = state.tournaments.find(x=>x.id===id);
  if(!item) return;
  if(!confirmDelete("jadwal turnamen")) return;

  try{
    await apiPost("api/turnamen_delete.php", { id });
    await refreshAllFromDB();
  }catch(err){
    alert(err.message);
  }
}

// ---------- Filters & Report ----------
const filterAgeMin = $("#filterAgeMin");
const filterAgeMax = $("#filterAgeMax");
const filterQuery = $("#filterQuery");
const resetFilterBtn = $("#resetFilterBtn");

[filterAgeMin, filterAgeMax, filterQuery].forEach(el=>{
  el.addEventListener("input", renderStudents);
  el.addEventListener("change", renderStudents);
});

resetFilterBtn.addEventListener("click", ()=>{
  filterAgeMin.value = "";
  filterAgeMax.value = "";
  filterQuery.value = "";
  renderStudents();
});

const reportSSBSelect = $("#reportSSBSelect");
const reportResult = $("#reportResult");
$("#printBtn").addEventListener("click", ()=> window.print());
reportSSBSelect.addEventListener("change", renderReport);

// ---------- Rendering ----------
function renderAll(){
  renderSSB();
  renderFilters();
  renderStudents();
  renderTraining();
  renderTournament();
  renderDashboard();
  renderReport();
}

function renderFilters(){
  // kalau HTML-mu masih punya filterSSB/filterActive, biarkan tetap ada
  // tapi render siswa sekarang tidak pakai filter tersebut.
  const filterSSB = $("#filterSSB");
  const filterActive = $("#filterActive");

  if(filterSSB){
    filterSSB.innerHTML = `<option value="all">Semua SSB</option>` +
      state.ssb.map(s=>`<option value="${s.id}">${escapeHtml(s.name)}</option>`).join("");
  }

  if(filterActive){
    filterActive.innerHTML = `
      <option value="all">Semua</option>
      <option value="active">Aktif</option>
      <option value="inactive">Nonaktif</option>
    `;
  }

  if(reportSSBSelect){
    reportSSBSelect.innerHTML = `<option value="all">Semua SSB</option>` +
      state.ssb.map(s=>`<option value="${s.id}">${escapeHtml(s.name)}</option>`).join("");
  }
}

function renderDashboard(){
  $("#statStudents").textContent = state.students.length;
  $("#statTraining").textContent = state.trainings.length;
  $("#statTournament").textContent = state.tournaments.length;

  const upTrain = upcoming(state.trainings, "date", 5);
  const upTour = upcoming(state.tournaments, "date", 5);

  $("#trainingUpcoming").innerHTML = upTrain.length ? upTrain.map(x=>`
    <div class="list-item">
      <div class="meta">
        <b>${fmtDate(x.date)} • ${escapeHtml(x.time)}</b>
        <span>${escapeHtml(ssbNameById(state, x.ssbId))} • ${escapeHtml(x.location)}</span>
      </div>
      <span class="badge">Latihan</span>
    </div>
  `).join("") : `<div class="muted small">Belum ada jadwal.</div>`;

  $("#tournamentUpcoming").innerHTML = upTour.length ? upTour.map(x=>`
    <div class="list-item">
      <div class="meta">
        <b>${escapeHtml(x.name)}</b>
        <span>${fmtDate(x.date)} • ${escapeHtml(ssbNameById(state, x.ssbId))} • ${escapeHtml(x.location)}</span>
      </div>
      <span class="badge">Turnamen</span>
    </div>
  `).join("") : `<div class="muted small">Belum ada jadwal.</div>`;
}

function renderSSB(){
  ssbTableBody.innerHTML = state.ssb.length ? state.ssb.map(s=>`
    <tr>
      <td>${escapeHtml(s.name)}</td>
      <td>${escapeHtml(s.address || "-")}</td>
      <td>${escapeHtml(s.contact || "-")}</td>
      <td>
        <div class="row">
          <button class="btn" data-action="edit-ssb" data-id="${s.id}">Edit</button>
          <button class="btn danger" data-action="del-ssb" data-id="${s.id}">Hapus</button>
        </div>
      </td>
    </tr>
  `).join("") : `<tr><td colspan="4" class="muted">Belum ada data SSB.</td></tr>`;

  ssbTableBody.querySelectorAll("[data-action]").forEach(btn=>{
    const id = btn.dataset.id;
    const act = btn.dataset.action;
    btn.addEventListener("click", ()=>{
      if(act === "edit-ssb") editSSB(id);
      if(act === "del-ssb") deleteSSB(id);
    });
  });
}

function fixPhotoUrl(photo){
  if(!photo) return "";
  if(/^https?:\/\//i.test(photo)) return photo;

  // kalau "uploads/xxx.jpg"
  if(photo.startsWith("uploads/")){
    return `http://localhost/ssb-portal/${photo}`;
  }

  // fallback
  return `http://localhost/ssb-portal/${photo}`;
}

function renderStudents(){
  const minAge = filterAgeMin.value ? Number(filterAgeMin.value) : null;
  const maxAge = filterAgeMax.value ? Number(filterAgeMax.value) : null;
  const q = (filterQuery.value || "").trim().toLowerCase();

  const filterSSB = $("#filterSSB");
  const filterActive = $("#filterActive");
  const ssbFilterVal = filterSSB ? filterSSB.value : "all";
  const activeFilterVal = filterActive ? filterActive.value : "all";

  let list = [...state.students];

  if(minAge !== null) list = list.filter(s => Number(s.age) >= minAge);
  if(maxAge !== null) list = list.filter(s => Number(s.age) <= maxAge);
  if(q) list = list.filter(s => (s.name||"").toLowerCase().includes(q));

  // filter SSB
  if(ssbFilterVal !== "all"){
    list = list.filter(s => String(s.ssbId || "") === String(ssbFilterVal));
  }

  // filter status
  if(activeFilterVal === "active") list = list.filter(s => s.active === true);
  if(activeFilterVal === "inactive") list = list.filter(s => s.active === false);

  studentsTableBody.innerHTML = list.length ? list.map(s=>`
    <tr>
      <td>
        <img class="avatar" src="${fixPhotoUrl(s.photo) || defaultAvatar(s.name)}" alt="foto"/>
      </td>
      <td>${escapeHtml(s.name)}</td>
      <td>${Number(s.age)}</td>
      <td>${escapeHtml(s.position)}</td>
      <td>${escapeHtml(ssbNameById(state, String(s.ssbId || "")))}</td>
      <td>${s.active ? "Aktif" : "Nonaktif"}</td>
      <td>
        <div class="row">
          <button class="btn" data-action="edit-st" data-id="${s.id}">Edit</button>
          <button class="btn danger" data-action="del-st" data-id="${s.id}">Hapus</button>
        </div>
      </td>
    </tr>
  `).join("") : `<tr><td colspan="7" class="muted">Tidak ada data siswa sesuai filter.</td></tr>`;



  studentsTableBody.querySelectorAll("[data-action]").forEach(btn=>{
    const id = btn.dataset.id;
    const act = btn.dataset.action;
    btn.addEventListener("click", ()=>{
      if(act === "edit-st") openStudentModal(id);
      if(act === "del-st") deleteStudent(id);
    });
  });
}

function renderTraining(){
  trainingTableBody.innerHTML = state.trainings.length ? [...state.trainings]
    .sort((a,b)=> new Date(a.date) - new Date(b.date))
    .map(x=>`
      <tr>
        <td>${fmtDate(x.date)}</td>
        <td>${escapeHtml(x.time)}</td>
        <td>${escapeHtml(ssbNameById(state, x.ssbId))}</td>
        <td>${escapeHtml(x.location)}</td>
        <td>
          <div class="row">
            <button class="btn" data-action="edit-train" data-id="${x.id}">Edit</button>
            <button class="btn danger" data-action="del-train" data-id="${x.id}">Hapus</button>
          </div>
        </td>
      </tr>
    `).join("") : `<tr><td colspan="5" class="muted">Belum ada jadwal latihan.</td></tr>`;

  trainingTableBody.querySelectorAll("[data-action]").forEach(btn=>{
    const id = btn.dataset.id;
    const act = btn.dataset.action;
    btn.addEventListener("click", ()=>{
      if(act === "edit-train") openTrainingModal(id);
      if(act === "del-train") deleteTraining(id);
    });
  });
}

function renderTournament(){
  tournamentTableBody.innerHTML = state.tournaments.length ? [...state.tournaments]
    .sort((a,b)=> new Date(a.date) - new Date(b.date))
    .map(x=>`
      <tr>
        <td>${escapeHtml(x.name)}</td>
        <td>${fmtDate(x.date)}</td>
        <td>${escapeHtml(ssbNameById(state, x.ssbId))}</td>
        <td>${escapeHtml(x.location)}</td>
        <td>
          <div class="row">
            <button class="btn" data-action="edit-tour" data-id="${x.id}">Edit</button>
            <button class="btn danger" data-action="del-tour" data-id="${x.id}">Hapus</button>
          </div>
        </td>
      </tr>
    `).join("") : `<tr><td colspan="5" class="muted">Belum ada jadwal turnamen.</td></tr>`;

  tournamentTableBody.querySelectorAll("[data-action]").forEach(btn=>{
    const id = btn.dataset.id;
    const act = btn.dataset.action;
    btn.addEventListener("click", ()=>{
      if(act === "edit-tour") openTournamentModal(id);
      if(act === "del-tour") deleteTournament(id);
    });
  });
}

function renderReport(){
  if(!reportResult) return;

  const ssbId = reportSSBSelect?.value || "all";

  // ambil siswa (kalau filter all => semua)
  let list = [...state.students];
  if(ssbId !== "all") list = list.filter(s => String(s.ssbId) === String(ssbId));

  if(list.length === 0){
    reportResult.innerHTML = `<div class="muted small">Belum ada pemain.</div>`;
    return;
  }

  // render list
  reportResult.innerHTML = list
    .sort((a,b)=> (a.name||"").localeCompare(b.name||""))
    .map(s=>`
      <div class="list-item" style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid rgba(255,255,255,.08);">
        <div style="display:flex;align-items:center;gap:12px;">
          <img class="avatar" src="${escapeAttr(s.photo) || defaultAvatar(s.name)}" alt="foto" />
          <div class="meta">
            <b>${escapeHtml(s.name)}</b>
            <div class="muted small">Umur ${Number(s.age)} • ${escapeHtml(s.position)}</div>
          </div>
        </div>

        <div style="text-align:right;">
          <div class="muted small">${escapeHtml(ssbNameById(state, s.ssbId))}</div>
          <span class="badge">${s.active ? "Aktif" : "Nonaktif"}</span>
        </div>
      </div>
    `).join("");
}

// ---------- Safety escaping ----------
function escapeHtml(str){
  return String(str ?? "")
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");
}
function escapeAttr(str){
  return escapeHtml(str).replaceAll("\n","").trim();
}
function defaultAvatar(name){
  const initial = (name||"?").trim().slice(0,1).toUpperCase();
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="120" height="120">
      <rect width="120" height="120" rx="22" fill="rgba(255,255,255,0.08)"/>
      <text x="60" y="72" font-size="52" text-anchor="middle" fill="rgba(231,236,255,0.85)" font-family="Arial">${initial}</text>
    </svg>
  `;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

// ---------- Boot ----------
(async function init(){
  if(state.session){
    showApp();
    try{
      await refreshAllFromDB();
    }catch(err){
      alert("Gagal load data dari DB: " + err.message);
    }
  }else{
    showLogin();
  }
})();