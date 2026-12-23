// ============================================================
// 1. APP BRANDING & CLOUD CONFIGURATION (Edit here anytime)
// ============================================================
const APP_CONFIG = {
  appName: "PhysicsMaster",
  tagline: "20+ Years of Physics Teaching Excellence",
  facultyName: "Senior Physics Faculty (20+ Yrs Exp)",
  facultyBio:
    "20+ years of experience mentoring Class 11, Class 12, JEE, and NEET students. Daily hand-crafted concept notes, derivations, and numerical sheets.",
  teacherPin: "2026", // Change this PIN before Play Store release!

  // Paste your Supabase Project URL and Anon Key below to enable Cloud PDF Sync:
  supabaseUrl: "",
  supabaseAnonKey: ""
};

// Initialize Supabase if credentials are provided
const isCloudEnabled =
  Boolean(APP_CONFIG.supabaseUrl) &&
  Boolean(APP_CONFIG.supabaseAnonKey) &&
  typeof window.supabase !== "undefined";

const supabaseClient = isCloudEnabled
  ? window.supabase.createClient(APP_CONFIG.supabaseUrl, APP_CONFIG.supabaseAnonKey)
  : null;

const topicMeta = {
  Electromagnetism: { cls: "av-elec", icon: "⚡" },
  Mechanics: { cls: "av-mech", icon: "⚙️" },
  Optics: { cls: "av-opt", icon: "🔭" },
  "Modern Physics": { cls: "av-mod", icon: "⚛️" }
};

const sampleMaterials = [
  {
    id: 1,
    title: "Gauss's Law & Electric Flux — Complete Notes",
    topic: "Electromagnetism",
    exam: "Class 12 • JEE / NEET",
    date: "Today • 14 Pages",
    tier: "free",
    pdfUrl: null,
    summary:
      "Covers electric flux through closed surfaces, Gaussian symmetry (infinite wire, plane sheet, spherical shell), and 12 solved numericals."
  },
  {
    id: 2,
    title: "Moment of Inertia & Parallel Axis Theorem",
    topic: "Mechanics",
    exam: "Class 11 • JEE Main",
    date: "Yesterday • 11 Pages",
    tier: "free",
    pdfUrl: null,
    summary:
      "Standard moments of inertia for rod, ring, disc, solid sphere, hollow sphere, plus quick problem-solving tricks."
  },
  {
    id: 3,
    title: "Lens Maker's Formula & Sign Conventions",
    topic: "Optics",
    exam: "Class 12 • NEET",
    date: "2 days ago • 9 Pages",
    tier: "free",
    pdfUrl: null,
    summary:
      "Step-by-step derivation, silvering of lens shortcuts, and equivalent focal length of combined lenses."
  },
  {
    id: 4,
    title: "20-Year Top 100 JEE Advanced Physics PYQs",
    topic: "Modern Physics",
    exam: "JEE Advanced Special",
    date: "Premium Pack • 45 Pages",
    tier: "pro",
    pdfUrl: null,
    summary:
      "Curated by 20+ years experienced faculty with detailed hand-crafted solutions."
  }
];

let materials = [...sampleMaterials];
let savedIds = new Set(JSON.parse(localStorage.getItem("pm_saved_ids") || "[1]"));
let currentStudent = JSON.parse(localStorage.getItem("pm_student") || "null");
let teacherUnlocked = false;
let selectedTopic = "All";
let searchQuery = "";
let toastTimer = null;

// Apply Branding
document.getElementById("loginAppName").textContent = APP_CONFIG.appName;
document.getElementById("loginTagline").textContent = APP_CONFIG.tagline;
document.getElementById("headerAppName").textContent = APP_CONFIG.appName;
document.getElementById("headerFaculty").textContent = APP_CONFIG.facultyName;
document.getElementById("bannerTitle").textContent = `${APP_CONFIG.appName} — Mobile App`;
document.getElementById("facultyCardName").textContent = APP_CONFIG.facultyName;
document.getElementById("facultyCardBio").textContent = APP_CONFIG.facultyBio;

const cloudBadge = document.getElementById("cloudStatusBadge");
if (isCloudEnabled) {
  cloudBadge.textContent = "☁️ Cloud Synced";
  cloudBadge.classList.add("connected");
}

function showToast(msg) {
  const toastEl = document.getElementById("toast");
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2400);
}

// ============================================================
// 2. STUDENT LOGIN FLOW
// ============================================================
const loginScreen = document.getElementById("loginScreen");

function updateStudentUI() {
  const badge = document.getElementById("studentHeaderBadge");
  const pName = document.getElementById("profileName");
  const pDetails = document.getElementById("profileDetails");

  if (currentStudent) {
    loginScreen.classList.add("hidden");
    const firstName = currentStudent.name.split(" ")[0];
    badge.textContent = `👤 ${firstName}`;
    pName.textContent = currentStudent.name;
    pDetails.textContent = `${currentStudent.contact} • ${currentStudent.exam}`;
  } else {
    loginScreen.classList.remove("hidden");
  }
}

document.getElementById("studentLoginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const student = {
    name: document.getElementById("studentNameInput").value.trim(),
    contact: document.getElementById("studentContactInput").value.trim(),
    exam: document.getElementById("studentExamInput").value
  };
  currentStudent = student;
  localStorage.setItem("pm_student", JSON.stringify(student));
  updateStudentUI();
  showToast(`Welcome, ${student.name}!`);

  if (supabaseClient) {
    await supabaseClient.from("students").insert([student]).catch(() => {});
  }
});

document.getElementById("guestLoginBtn").addEventListener("click", () => {
  currentStudent = { name: "Guest Student", contact: "Free Access", exam: "All Physics Units" };
  localStorage.setItem("pm_student", JSON.stringify(currentStudent));
  updateStudentUI();
});

document.getElementById("switchAccountBtn").addEventListener("click", () => {
  localStorage.removeItem("pm_student");
  currentStudent = null;
  updateStudentUI();
});

document.getElementById("studentHeaderBadge").addEventListener("click", () => {
  document.querySelector('.nav-item[data-tab="profile"]').click();
});

// ============================================================
// 3. MATERIALS FETCH & RENDERING
// ============================================================
async function loadMaterials() {
  if (supabaseClient) {
    const { data, error } = await supabaseClient
      .from("materials")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data && data.length > 0) {
      materials = data.map((row) => ({
        id: row.id,
        title: row.title,
        topic: row.topic,
        exam: row.exam,
        date: new Date(row.created_at).toLocaleDateString() + " • Cloud PDF",
        tier: row.tier || "free",
        pdfUrl: row.pdf_url,
        filePath: row.file_path,
        summary: row.summary || "Uploaded via Teacher Studio."
      }));
    }
  }
  renderMaterials();
  renderTeacherManageList();
}

function updateSpotlight() {
  const firstFree = materials.find((m) => m.tier === "free") || materials[0];
  if (!firstFree) return;
  document.getElementById("spotlightTitle").textContent = firstFree.title;
  document.getElementById("spotlightMeta").textContent = `${firstFree.exam} • ${firstFree.date}`;
  document.getElementById("spotlightBtn").onclick = () => openMaterial(firstFree.id);
}

function renderMaterials() {
  updateSpotlight();
  const listEl = document.getElementById("materialsList");
  const countEl = document.getElementById("countLabel");

  const filtered = materials.filter((item) => {
    const matchesTopic = selectedTopic === "All" || item.topic === selectedTopic;
    const matchesSearch =
      item.title.toLowerCase().includes(searchQuery) ||
      item.topic.toLowerCase().includes(searchQuery) ||
      item.exam.toLowerCase().includes(searchQuery);
    return matchesTopic && matchesSearch;
  });

  countEl.textContent = `${filtered.length} PDF${filtered.length === 1 ? "" : "s"}`;

  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="card"><p class="card-meta">No matching PDFs found.</p></div>`;
    return;
  }

  listEl.innerHTML = filtered.map(createCardHTML).join("");
}

function renderSaved() {
  const savedEl = document.getElementById("savedList");
  const items = materials.filter((m) => savedIds.has(m.id));
  if (items.length === 0) {
    savedEl.innerHTML = `<div class="card"><p class="card-meta">No saved PDFs yet. Tap 🔖 on any material to save it here.</p></div>`;
    return;
  }
  savedEl.innerHTML = items.map(createCardHTML).join("");
}

function createCardHTML(item) {
  const isPro = item.tier === "pro";
  const isSaved = savedIds.has(item.id);
  const meta = topicMeta[item.topic] || { cls: "av-elec", icon: "📘" };
  return `
    <div class="card">
      <div class="card-top">
        <div class="pdf-avatar ${meta.cls}">${meta.icon}</div>
        <div class="card-body">
          <div class="tag-row">
            <span class="tag tag-topic">${item.topic}</span>
            <span class="tag ${isPro ? "tag-pro" : "tag-free"}">${isPro ? "🔒 Future Pro" : "✓ Free"}</span>
            ${item.pdfUrl && isCloudEnabled ? '<span class="tag tag-cloud">☁️ Cloud</span>' : ""}
          </div>
          <h3>${item.title}</h3>
          <div class="card-meta">${item.exam} • ${item.date}</div>
        </div>
      </div>
      <div class="card-actions">
        <button class="btn ${isPro ? "btn-pro" : "btn-primary"}" onclick="openMaterial('${item.id}')">
          ${isPro ? "Preview Pro Lock" : "📖 Read PDF"}
        </button>
        <button class="btn btn-icon ${isSaved ? "saved" : ""}" onclick="toggleSave('${item.id}')">
          ${isSaved ? "🔖 Saved" : "🔖"}
        </button>
      </div>
    </div>
  `;
}

window.toggleSave = function (id) {
  const key = isNaN(id) ? id : Number(id);
  if (savedIds.has(key)) {
    savedIds.delete(key);
    showToast("Removed from saved");
  } else {
    savedIds.add(key);
    showToast("Saved for revision 🔖");
  }
  localStorage.setItem("pm_saved_ids", JSON.stringify([...savedIds]));
  renderMaterials();
  renderSaved();
};

window.openMaterial = function (id) {
  const item = materials.find((m) => String(m.id) === String(id));
  if (!item) return;

  const pdfModal = document.getElementById("pdfModal");
  const modalTitle = document.getElementById("modalTitle");
  const modalBody = document.getElementById("modalBody");
  modalTitle.textContent = item.title;

  if (item.tier === "pro") {
    modalBody.innerHTML = `
      <div class="sample-note-sheet" style="text-align:center; padding:28px 18px;">
        <div style="font-size:2.5rem; margin-bottom:10px;">🔒</div>
        <h3>Premium Pack (Future Phase)</h3>
        <p style="color:#64748b; margin:8px 0 16px;">In the Play Store app, students unlock this pack via subscription or one-time purchase.</p>
        <div class="formula-box" style="text-align:left;"><strong>Included:</strong><br/>${item.summary}</div>
        <button class="btn btn-pro" style="width:100%; margin-top:12px; padding:12px;" onclick="showToast('Demo: Play Billing / Razorpay connects here!')">
          Unlock Premium — ₹199 (Demo)
        </button>
      </div>
    `;
  } else if (item.pdfUrl) {
    modalBody.innerHTML = `<iframe class="pdf-frame" src="${item.pdfUrl}"></iframe>`;
  } else {
    modalBody.innerHTML = `
      <div class="sample-note-sheet">
        <div class="tag-row"><span class="tag tag-free">Free Study Note</span><span class="tag tag-topic">${item.topic}</span></div>
        <h3>${item.title}</h3>
        <p style="color:#64748b; font-size:0.76rem; margin-bottom:12px;">${APP_CONFIG.facultyName} • ${item.exam}</p>
        <p>${item.summary}</p>
        <div class="formula-box"><strong>Key Formula Preview:</strong><br/>Φ = ∮ E · dA = q_enclosed / ε₀</div>
        <p style="margin-top:10px; color:#475569; font-size:0.8rem;">
          💡 Unlock the <strong>Teacher</strong> tab (PIN: 2026) to upload a real PDF and view it here.
        </p>
      </div>
    `;
  }

  pdfModal.classList.add("open");
};

document.getElementById("closeModalBtn").addEventListener("click", () => {
  document.getElementById("pdfModal").classList.remove("open");
  document.getElementById("modalBody").innerHTML = "";
});

// ============================================================
// 4. TEACHER PIN LOCK & PDF UPLOAD STUDIO
// ============================================================
function updateTeacherGate() {
  document.getElementById("teacherPinGate").classList.toggle("hidden", teacherUnlocked);
  document.getElementById("teacherStudio").classList.toggle("hidden", !teacherUnlocked);
  if (teacherUnlocked) renderTeacherManageList();
}

document.getElementById("pinForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const entered = document.getElementById("pinInput").value.trim();
  if (entered === APP_CONFIG.teacherPin) {
    teacherUnlocked = true;
    e.target.reset();
    updateTeacherGate();
    showToast("Teacher Studio Unlocked 🔓");
  } else {
    showToast("Incorrect PIN. Try 2026");
  }
});

document.getElementById("lockStudioBtn").addEventListener("click", () => {
  teacherUnlocked = false;
  updateTeacherGate();
  showToast("Teacher Studio Locked 🔒");
});

const pdfFileInput = document.getElementById("pdfFileInput");
const fileNameLabel = document.getElementById("fileNameLabel");
const fileSizeLabel = document.getElementById("fileSizeLabel");

pdfFileInput.addEventListener("change", () => {
  if (pdfFileInput.files.length > 0) {
    const f = pdfFileInput.files[0];
    fileNameLabel.textContent = "✅ " + f.name;
    fileSizeLabel.textContent = `${(f.size / 1024).toFixed(1)} KB • Ready to publish`;
  }
});

document.getElementById("uploadForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const file = pdfFileInput.files[0];
  if (!file) return;

  const publishBtn = document.getElementById("publishBtn");
  publishBtn.disabled = true;
  publishBtn.textContent = "Uploading...";

  const title = document.getElementById("titleInput").value.trim();
  const topic = document.getElementById("topicInput").value;
  const exam = document.getElementById("examInput").value.trim() || "Physics";
  const tier = document.getElementById("tierInput").value;

  try {
    if (supabaseClient) {
      const filePath = `${Date.now()}_${file.name.replace(/\s+/g, "_")}`;
      const { error: uploadError } = await supabaseClient.storage.from("pdfs").upload(filePath, file);
      if (uploadError) throw uploadError;

      const { data: urlData } = supabaseClient.storage.from("pdfs").getPublicUrl(filePath);
      const { error: dbError } = await supabaseClient.from("materials").insert([
        { title, topic, exam, tier, pdf_url: urlData.publicUrl, file_path: filePath }
      ]);
      if (dbError) throw dbError;

      await loadMaterials();
      showToast("Uploaded to Cloud! Synced to all students ☁️");
    } else {
      const pdfUrl = URL.createObjectURL(file);
      materials.unshift({
        id: Date.now(),
        title,
        topic,
        exam,
        date: `Just Now • ${(file.size / 1024).toFixed(0)} KB PDF`,
        tier,
        pdfUrl,
        summary: "Uploaded via Teacher Studio (Local Demo)."
      });
      renderMaterials();
      renderTeacherManageList();
      showToast("Published in Demo Mode! 🎉");
    }

    e.target.reset();
    fileNameLabel.textContent = "📄 Tap to select a PDF file";
    fileSizeLabel.textContent = "Supports any .pdf from your device";
    document.querySelector('.nav-item[data-tab="home"]').click();
  } catch (err) {
    showToast("Upload failed: " + (err.message || "Check Supabase setup"));
  } finally {
    publishBtn.disabled = false;
    publishBtn.textContent = "Publish Material Now";
  }
});

function renderTeacherManageList() {
  const el = document.getElementById("teacherManageList");
  if (!el) return;
  el.innerHTML = materials
    .map(
      (m) => `
      <div class="card" style="padding:11px 13px; display:flex; justify-content:space-between; align-items:center; gap:10px;">
        <div style="min-width:0;">
          <h3 style="font-size:0.82rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${m.title}</h3>
          <div class="card-meta">${m.topic} • ${m.tier.toUpperCase()}</div>
        </div>
        <button class="btn btn-danger" style="padding:6px 10px; font-size:0.72rem;" onclick="deleteMaterial('${m.id}', '${m.filePath || ""}')">Delete</button>
      </div>
    `
    )
    .join("");
}

window.deleteMaterial = async function (id, filePath) {
  if (supabaseClient) {
    if (filePath) await supabaseClient.storage.from("pdfs").remove([filePath]);
    await supabaseClient.from("materials").delete().eq("id", id);
    await loadMaterials();
  } else {
    materials = materials.filter((m) => String(m.id) !== String(id));
    renderMaterials();
    renderTeacherManageList();
  }
  showToast("Material deleted");
};

// ============================================================
// 5. NAVIGATION & FILTERS
// ============================================================
document.getElementById("topicChips").addEventListener("click", (e) => {
  if (!e.target.classList.contains("chip")) return;
  document.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
  e.target.classList.add("active");
  selectedTopic = e.target.dataset.topic;
  renderMaterials();
});

document.getElementById("searchInput").addEventListener("input", (e) => {
  searchQuery = e.target.value.trim().toLowerCase();
  renderMaterials();
});

const tabs = ["home", "upload", "saved", "profile"];
document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.tab;
    document.querySelectorAll(".nav-item").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    tabs.forEach((t) => document.getElementById(`tab-${t}`).classList.toggle("hidden", t !== target));
    if (target === "saved") renderSaved();
    if (target === "upload") updateTeacherGate();
  });
});

// Boot
updateStudentUI();
loadMaterials();
