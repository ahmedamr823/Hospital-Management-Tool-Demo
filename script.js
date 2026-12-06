// script.js
const db = new HospitalDatabase();
const scheduler = new SchedulingEngine(db);
const notifier = new NotificationService(db);
const auth = new AuthService(db);

let selectedRole = null;

function showAlert(msg) {
  const el = document.getElementById("global-alert");
  el.textContent = msg;
  el.classList.remove("hidden");
}

function clearAlert() {
  const el = document.getElementById("global-alert");
  el.textContent = "";
  el.classList.add("hidden");
}

function updateTopbar() {
  const controls = document.getElementById("topbar-controls");
  const badge = document.getElementById("session-badge");
  const unsaved = document.getElementById("unsaved-indicator");
  if (!auth.currentUser) {
    controls.classList.add("hidden");
    return;
  }
  controls.classList.remove("hidden");
  badge.textContent = `${auth.currentUser.name} (${auth.currentUser.role})`;
  unsaved.classList.toggle("hidden", !db.unsavedChanges);
}

function renderWorkspace() {
  const ws = document.getElementById("workspace");
  updateTopbar();
  if (!auth.currentUser) {
    ws.classList.add("hidden");
    return;
  }
  ws.classList.remove("hidden");
  if (auth.currentUser.role === "Patient") renderPatientDashboard(ws);
  if (auth.currentUser.role === "Doctor") renderDoctorDashboard(ws);
  if (auth.currentUser.role === "Management") renderManagementDashboard(ws);
}

document.querySelectorAll(".role-card").forEach((btn) => {
  btn.addEventListener("click", () => {
    clearAlert();
    selectedRole = btn.dataset.role;
    document.getElementById("role-screen").classList.add("hidden");
    document.getElementById("login-screen").classList.remove("hidden");
    document.getElementById("login-title").textContent = `${selectedRole} Login`;
    document.getElementById("login-form").reset();
  });
});

document.getElementById("back-to-roles-btn").addEventListener("click", () => {
  clearAlert();
  selectedRole = null;
  document.getElementById("login-screen").classList.add("hidden");
  document.getElementById("role-screen").classList.remove("hidden");
});

document.getElementById("login-form").addEventListener("submit", (e) => {
  e.preventDefault();
  clearAlert();
  const username = document.getElementById("login-username").value;
  const password = document.getElementById("login-password").value;
  const res = auth.login(selectedRole, username, password);
  if (!res.ok) {
    showAlert(res.error);
    return;
  }
  document.getElementById("login-screen").classList.add("hidden");
  renderWorkspace();
});

document.getElementById("logout-btn").addEventListener("click", () => {
  auth.logout();
  selectedRole = null;
  clearAlert();
  document.getElementById("workspace").classList.add("hidden");
  document.getElementById("login-screen").classList.add("hidden");
  document.getElementById("role-screen").classList.remove("hidden");
  updateTopbar();
});

document.getElementById("export-excel-btn").addEventListener("click", () => {
  try {
    db.exportToWorkbook("Hospital_Database.xlsx");
    updateTopbar();
    showAlert("Exported Hospital_Database.xlsx with all 10 worksheets.");
  } catch (err) {
    showAlert(err.message);
  }
});

document.getElementById("excel-import-input").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  db.importFromWorkbook(file, (err) => {
    if (err) {
      showAlert(`Import error: ${err.message}`);
      return;
    }
    showAlert(`Imported "${file.name}" and synchronized queue & rooms.`);
    renderWorkspace();
  });
  e.target.value = "";
});

window.addEventListener("beforeunload", (e) => {
  if (db.unsavedChanges) {
    e.preventDefault();
    e.returnValue = "";
  }
});

db.seedDemoData();