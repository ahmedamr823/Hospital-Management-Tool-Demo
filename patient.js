// patient.js
function renderPatientDashboard(container) {
  const patient = db.data.Patients.find((p) => p.patientId === auth.currentUser.linkedId);
  if (!patient) {
    container.innerHTML = `<div class="card"><p>Patient profile not found.</p></div>`;
    return;
  }

  db.syncAll();

  const queueItem = db.data.Queue.find((q) => q.patientId === patient.patientId);
  const doctor = db.data.Doctors.find((d) => d.doctorId === patient.assignedDoctorId);
  const room = db.data.Rooms.find((r) => r.roomId === patient.assignedRoomId);
  const apts = db.data.Appointments.filter((a) => a.patientId === patient.patientId);
  const myNotifs = notifier.forUser(auth.currentUser.userId);
  const unreadCount = myNotifs.filter((n) => !n.read).length;

  container.innerHTML = `
    <div class="card">
      <span class="cyber-kicker">PATIENT TELEMETRY // ${patient.patientId}</span>
      <h2>Patient Dashboard — ${patient.name}</h2>
      <div class="kpi-grid">
        <div class="kpi-box">
          <span class="kpi-label">Queue Position</span>
          <span class="kpi-value">${queueItem ? `#${queueItem.position}` : "Unqueued"}</span>
        </div>
        <div class="kpi-box blue">
          <span class="kpi-label">Estimated Wait</span>
          <span class="kpi-value">${queueItem ? `~${queueItem.estWaitMinutes} min` : "—"}</span>
        </div>
        <div class="kpi-box pink">
          <span class="kpi-label">Triage Priority</span>
          <span class="kpi-value"><span class="pill pill-${patient.priority}">${patient.priority}</span></span>
        </div>
        <div class="kpi-box purple">
          <span class="kpi-label">Current Status</span>
          <span class="kpi-value">${patient.status}</span>
        </div>
      </div>
      <p style="margin-top:16px;">
        <strong>Assigned Doctor:</strong> ${doctor ? `${doctor.name} (${doctor.department})` : "Unassigned"} &nbsp;|&nbsp;
        <strong>Assigned Room:</strong> ${room ? `${room.name} (${room.roomId})` : "Unassigned"} &nbsp;|&nbsp;
        <strong>Age:</strong> ${patient.age}
      </p>
      <p><strong>Care Notes:</strong> ${patient.notes || "No clinical notes recorded yet."}</p>
      ${queueItem ? `<p class="muted small">${queueItem.estWaitLabel}</p>` : ""}
    </div>

    <div class="card">
      <h3>My Scheduled Appointments</h3>
      <table>
        <thead><tr><th>ID</th><th>Date</th><th>Time</th><th>Doctor</th><th>Room</th><th>Status</th></tr></thead>
        <tbody>
          ${apts.map((a) => {
            const doc = db.data.Doctors.find((d) => d.doctorId === a.doctorId);
            return `<tr>
              <td><code>${a.appointmentId}</code></td>
              <td>${a.date}</td>
              <td>${a.startTime}–${a.endTime}</td>
              <td>${doc ? doc.name : a.doctorId}</td>
              <td>${a.roomId || "—"}</td>
              <td><span class="pill pill-Available">${a.status}</span></td>
            </tr>`;
          }).join("") || `<tr><td colspan="6" class="muted">No appointments scheduled.</td></tr>`}
        </tbody>
      </table>
    </div>

    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
        <h3 style="margin:0;">Notifications (${unreadCount} unread)</h3>
        <button id="mark-notifs-read-btn" class="btn btn-secondary" type="button">Mark All Read</button>
      </div>
      <ul class="notif-list">
        ${myNotifs.map((n) => `<li>${n.read ? "" : "<strong>[NEW]</strong> "}${n.message} <span class="muted small">(${n.createdAt})</span></li>`).join("") || "<li>No notifications.</li>"}
      </ul>
    </div>
  `;

  const markBtn = document.getElementById("mark-notifs-read-btn");
  if (markBtn) {
    markBtn.addEventListener("click", () => {
      notifier.markAllRead(auth.currentUser.userId);
      renderPatientDashboard(container);
      updateTopbar();
      showAlert("All notifications marked as read.");
    });
  }
}
