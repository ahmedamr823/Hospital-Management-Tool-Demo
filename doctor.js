// doctor.js
function renderDoctorDashboard(container) {
  const doctor = db.data.Doctors.find((d) => d.doctorId === auth.currentUser.linkedId);
  if (!doctor) {
    container.innerHTML = `<div class="card"><p>Doctor profile not found.</p></div>`;
    return;
  }
  const apts = db.data.Appointments.filter((a) => a.doctorId === doctor.doctorId);
  const patients = db.data.Patients.filter((p) => p.assignedDoctorId === doctor.doctorId);
  const myNotifs = notifier.forUser(auth.currentUser.userId);

  container.innerHTML = `
    <div class="card">
      <span class="cyber-kicker">CLINICIAN CONSOLE // ${doctor.doctorId}</span>
      <h2>Doctor Dashboard — ${doctor.name}</h2>
      <div class="kpi-grid">
        <div class="kpi-box blue">
          <span class="kpi-label">Department</span>
          <span class="kpi-value" style="font-size:1.15rem;">${doctor.department}</span>
        </div>
        <div class="kpi-box">
          <span class="kpi-label">Shift Window</span>
          <span class="kpi-value" style="font-size:1.15rem;">${doctor.startHour}–${doctor.endHour}</span>
        </div>
        <div class="kpi-box purple">
          <span class="kpi-label">Assigned Patients</span>
          <span class="kpi-value">${patients.length}</span>
        </div>
        <div class="kpi-box pink">
          <span class="kpi-label">Duty Status</span>
          <span class="kpi-value"><span class="pill pill-${doctor.status === "Available" ? "Available" : "Occupied"}">${doctor.status}</span></span>
        </div>
      </div>
    </div>

    <div class="card">
      <h3>Appointments Schedule</h3>
      <table>
        <thead><tr><th>ID</th><th>Date</th><th>Time</th><th>Patient</th><th>Room</th><th>Status</th></tr></thead>
        <tbody>
          ${apts.map((a) => {
            const pat = db.data.Patients.find((p) => p.patientId === a.patientId);
            return `<tr>
              <td><code>${a.appointmentId}</code></td>
              <td>${a.date}</td>
              <td>${a.startTime}–${a.endTime}</td>
              <td>${pat ? pat.name : a.patientId}</td>
              <td>${a.roomId || "—"}</td>
              <td><span class="pill pill-Available">${a.status}</span></td>
            </tr>`;
          }).join("") || `<tr><td colspan="6" class="muted">No appointments scheduled.</td></tr>`}
        </tbody>
      </table>
    </div>

    <div class="card">
      <h3>Assigned Patients &amp; Clinical Notes</h3>
      ${patients.map((p) => `
        <div class="form-stack patient-note-card" style="max-width:100%;" data-pat-id="${p.patientId}">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <strong>${p.name} <code>${p.patientId}</code></strong>
            <span class="pill pill-${p.priority}">${p.priority}</span>
          </div>
          <input type="text" class="note-input" value="${p.notes || ""}" placeholder="Enter clinical observations..." />
          <div>
            <button class="btn btn-primary save-note-btn" type="button">Save Note</button>
          </div>
        </div>
      `).join("") || "<p class='muted'>No assigned patients.</p>"}
    </div>

    <div class="card">
      <h3>Notifications</h3>
      <ul class="notif-list">${myNotifs.map((n) => `<li>${n.message} <span class="muted small">(${n.createdAt})</span></li>`).join("") || "<li>No notifications.</li>"}</ul>
    </div>
  `;

  container.querySelectorAll(".save-note-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const wrap = btn.closest("[data-pat-id]");
      const patId = wrap.dataset.patId;
      const val = wrap.querySelector(".note-input").value;
      const pat = db.data.Patients.find((x) => x.patientId === patId);
      if (pat) {
        pat.notes = val;
        db.syncAll();
        updateTopbar();
        showAlert(`Updated notes for ${pat.name}.`);
      }
    });
  });
}
