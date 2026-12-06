// management.js
function renderManagementDashboard(container) {
  db.syncAll();
  const patients = db.data.Patients;
  const doctors = db.data.Doctors;
  const rooms = db.data.Rooms;
  const beds = db.data.Beds;
  const resources = db.data.Resources;

  const availablePatientsForBed = patients.filter(
    (p) => p.status !== "Discharged" && p.status !== "Completed"
  );

  container.innerHTML = `
    <div class="card">
      <span class="cyber-kicker">OPERATIONS COMMAND // LIVE TELEMETRY</span>
      <h2>Management Dashboard</h2>
      <div class="kpi-grid">
        <div class="kpi-box">
          <span class="kpi-label">Patients</span>
          <span class="kpi-value">${patients.length}</span>
        </div>
        <div class="kpi-box blue">
          <span class="kpi-label">Doctors</span>
          <span class="kpi-value">${doctors.length}</span>
        </div>
        <div class="kpi-box purple">
          <span class="kpi-label">Rooms</span>
          <span class="kpi-value">${rooms.length}</span>
        </div>
        <div class="kpi-box amber">
          <span class="kpi-label">Beds</span>
          <span class="kpi-value">${beds.length}</span>
        </div>
        <div class="kpi-box pink">
          <span class="kpi-label">Active Queue</span>
          <span class="kpi-value">${db.data.Queue.length}</span>
        </div>
      </div>
    </div>

    <div class="card">
      <h3>Schedule Conflict-Checked Appointment</h3>
      <form id="mgt-apt-form" class="form-grid">
        <label>Patient
          <select id="apt-patient">
            ${patients.map((p) => `<option value="${p.patientId}">${p.name} (${p.priority})</option>`).join("")}
          </select>
        </label>
        <label>Doctor
          <select id="apt-doctor">
            ${doctors.map((d) => `<option value="${d.doctorId}">${d.name} (${d.startHour}-${d.endHour})</option>`).join("")}
          </select>
        </label>
        <label>Room
          <select id="apt-room">
            ${rooms.map((r) => `<option value="${r.roomId}">${r.name} [${r.status}]</option>`).join("")}
          </select>
        </label>
        <label>Date <input id="apt-date" type="date" value="2026-12-06" required /></label>
        <label>Start <input id="apt-start" type="time" value="11:00" required /></label>
        <label>End <input id="apt-end" type="time" value="11:30" required /></label>
        <div style="grid-column: 1 / -1;">
          <button class="btn btn-primary" type="submit">+ Create Appointment</button>
        </div>
      </form>
    </div>

    <div class="card">
      <h3>Rooms Status Matrix</h3>
      <table>
        <thead><tr><th>Room</th><th>Department</th><th>Status</th><th>Change Status</th></tr></thead>
        <tbody>
          ${rooms.map((r) => `
            <tr>
              <td>${r.name} <code>${r.roomId}</code></td>
              <td>${r.department}</td>
              <td><span class="pill pill-${r.status}">${r.status}</span></td>
              <td>
                <select class="room-status-select" data-room-id="${r.roomId}">
                  ${["Available", "Occupied", "Cleaning required", "Maintenance"]
                    .map((st) => `<option value="${st}" ${r.status === st ? "selected" : ""}>${st}</option>`)
                    .join("")}
                </select>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>

    <div class="card">
      <h3>Beds &amp; Ward Allocation</h3>
      <table>
        <thead><tr><th>Bed</th><th>Ward</th><th>Room</th><th>Status</th><th>Assigned Patient</th><th>Assign / Action</th></tr></thead>
        <tbody>
          ${beds.map((b) => {
            const assignedPat = b.patientId ? patients.find((p) => p.patientId === b.patientId) : null;
            return `
              <tr>
                <td><code>${b.bedId}</code></td>
                <td>${b.ward}</td>
                <td><code>${b.roomId || "—"}</code></td>
                <td><span class="pill pill-${b.status}">${b.status}</span></td>
                <td>${assignedPat ? `${assignedPat.name} <code>${assignedPat.patientId}</code>` : "<span class='muted'>Unassigned</span>"}</td>
                <td>
                  ${b.status === "Available" ? `
                    <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                      <select class="bed-patient-select" data-bed-id="${b.bedId}" style="max-width:190px;">
                        ${availablePatientsForBed.map((p) => `<option value="${p.patientId}">${p.name} (${p.priority})</option>`).join("")}
                      </select>
                      <button class="btn btn-secondary assign-bed-btn" data-bed-id="${b.bedId}" type="button">Assign</button>
                    </div>
                  ` : b.status === "Occupied" ? `
                    <button class="btn btn-ghost release-bed-btn" data-bed-id="${b.bedId}" type="button">Release Bed</button>
                  ` : `<span class="muted small">Unavailable</span>`}
                </td>
              </tr>
            `;
          }).join("")}
        </tbody>
      </table>
    </div>

    <div class="card">
      <h3>Medical Resources &amp; Equipment</h3>
      <table>
        <thead><tr><th>Resource</th><th>Category</th><th>Available / Total</th><th>Adjust Qty</th></tr></thead>
        <tbody>
          ${resources.map((res) => `
            <tr>
              <td>${res.name} <code>${res.resourceId}</code></td>
              <td>${res.category}</td>
              <td><strong>${res.availableQty}</strong> / ${res.totalQty}</td>
              <td>
                <div style="display:flex; gap:6px;">
                  <button class="btn res-adjust-btn" data-res-id="${res.resourceId}" data-delta="-1" type="button">−1</button>
                  <button class="btn res-adjust-btn" data-res-id="${res.resourceId}" data-delta="1" type="button">+1</button>
                </div>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>

    <div class="card">
      <h3>Priority Triage Queue</h3>
      <table>
        <thead><tr><th>Pos</th><th>Patient</th><th>Priority</th><th>Est. Wait</th></tr></thead>
        <tbody>
          ${db.data.Queue.map((q) => `
            <tr>
              <td><code>#${q.position}</code></td>
              <td>${q.patientName}</td>
              <td><span class="pill pill-${q.priority}">${q.priority}</span></td>
              <td>${q.estWaitLabel}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;

  document.getElementById("mgt-apt-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const payload = {
      patientId: document.getElementById("apt-patient").value,
      doctorId: document.getElementById("apt-doctor").value,
      roomId: document.getElementById("apt-room").value,
      date: document.getElementById("apt-date").value,
      startTime: document.getElementById("apt-start").value,
      endTime: document.getElementById("apt-end").value
    };
    const check = scheduler.validateAppointment(payload);
    if (!check.valid) {
      showAlert(`Scheduling blocked: ${check.errors.join(" ")}`);
      return;
    }

    const aptId = db.generateId("APT", "Appointments", "appointmentId");
    db.data.Appointments.push({ appointmentId: aptId, ...payload, status: "Scheduled" });

    const pat = db.data.Patients.find((p) => p.patientId === payload.patientId);
    if (pat) {
      pat.assignedDoctorId = payload.doctorId;
      pat.assignedRoomId = payload.roomId;
    }

    const patUser = db.data.Users.find((u) => u.linkedId === payload.patientId);
    const docUser = db.data.Users.find((u) => u.linkedId === payload.doctorId);
    if (patUser) notifier.push(patUser.userId, `New appointment ${aptId} on ${payload.date} at ${payload.startTime}.`);
    if (docUser) notifier.push(docUser.userId, `Scheduled ${pat ? pat.name : payload.patientId} on ${payload.date} at ${payload.startTime}.`);

    db.syncAll();
    renderManagementDashboard(container);
    updateTopbar();
    showAlert(`Appointment ${aptId} created and notifications sent.`);
  });

  container.querySelectorAll(".room-status-select").forEach((sel) => {
    sel.addEventListener("change", () => {
      const res = scheduler.setRoomStatus(sel.dataset.roomId, sel.value);
      if (!res.ok) {
        showAlert(res.error);
      } else {
        showAlert(`Updated ${res.room.name} to "${res.room.status}".`);
      }
      renderManagementDashboard(container);
      updateTopbar();
    });
  });

  container.querySelectorAll(".assign-bed-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const bedId = btn.dataset.bedId;
      const selectEl = container.querySelector(`.bed-patient-select[data-bed-id="${bedId}"]`);
      const patientId = selectEl ? selectEl.value : "";
      const res = scheduler.assignBed(bedId, patientId);
      if (!res.ok) {
        showAlert(res.error);
      } else {
        showAlert(`Assigned ${bedId} to patient ${patientId}.`);
      }
      renderManagementDashboard(container);
      updateTopbar();
    });
  });

  container.querySelectorAll(".release-bed-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const bed = db.data.Beds.find((b) => b.bedId === btn.dataset.bedId);
      if (bed) {
        const pat = bed.patientId ? db.data.Patients.find((p) => p.patientId === bed.patientId) : null;
        bed.patientId = "";
        bed.status = "Cleaning required";
        if (pat && pat.status === "Admitted") {
          pat.status = "Waiting";
        }
        db.syncAll();
        showAlert(`Released ${bed.bedId}; marked as "Cleaning required".`);
      }
      renderManagementDashboard(container);
      updateTopbar();
    });
  });

  container.querySelectorAll(".res-adjust-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const resItem = db.data.Resources.find((r) => r.resourceId === btn.dataset.resId);
      const delta = Number(btn.dataset.delta || 0);
      if (!resItem) return;
      const nextAvail = resItem.availableQty + delta;
      if (nextAvail < 0 || nextAvail > resItem.totalQty) {
        showAlert(`Cannot adjust ${resItem.name}: available quantity must stay between 0 and ${resItem.totalQty}.`);
        return;
      }
      resItem.availableQty = nextAvail;
      db.syncAll();
      renderManagementDashboard(container);
      updateTopbar();
      showAlert(`Updated ${resItem.name} availability to ${resItem.availableQty}/${resItem.totalQty}.`);
    });
  });
}
