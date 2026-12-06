const SHEET_NAMES = [
  "Users",
  "Patients",
  "Doctors",
  "Appointments",
  "Rooms",
  "Beds",
  "Queue",
  "Notifications",
  "Departments",
  "Resources"
];

const PRIORITY_RANK = {
  "Critical emergency": 1,
  "Urgent": 2,
  "Normal": 3
};

class HospitalDatabase {
  constructor() {
    this.data = this.createEmptyState();
    this.unsavedChanges = false;
  }

  createEmptyState() {
    const state = {};
    SHEET_NAMES.forEach((name) => {
      state[name] = [];
    });
    return state;
  }

  seedDemoData() {
    this.data = this.createEmptyState();

    this.data.Departments = [
      { deptId: "DEPT-01", name: "Emergency & Triage", floor: "Ground" },
      { deptId: "DEPT-02", name: "General Medicine", floor: "1st Floor" },
      { deptId: "DEPT-03", name: "Cardiology", floor: "2nd Floor" }
    ];

    this.data.Users = [
      { userId: "USR-01", username: "admin", password: "123", role: "Management", name: "Dr. Sarah Vance (Admin)", linkedId: "MGT-01" },
      { userId: "USR-02", username: "doc1", password: "123", role: "Doctor", name: "Dr. Liam Carter", linkedId: "DOC-01" },
      { userId: "USR-03", username: "doc2", password: "123", role: "Doctor", name: "Dr. Maya Patel", linkedId: "DOC-02" },
      { userId: "USR-04", username: "pat1", password: "123", role: "Patient", name: "Jordan Reed", linkedId: "PAT-01" },
      { userId: "USR-05", username: "pat2", password: "123", role: "Patient", name: "Elena Gomez", linkedId: "PAT-02" }
    ];

    this.data.Doctors = [
      {
        doctorId: "DOC-01",
        name: "Dr. Liam Carter",
        department: "General Medicine",
        workingDays: ["Mon", "Tue", "Wed", "Thu", "Sun"],
        startHour: "08:00",
        endHour: "16:00",
        status: "Available"
      },
      {
        doctorId: "DOC-02",
        name: "Dr. Maya Patel",
        department: "Cardiology",
        workingDays: ["Sun", "Mon", "Tue", "Wed", "Thu"],
        startHour: "09:00",
        endHour: "17:00",
        status: "Available"
      }
    ];

    this.data.Patients = [
      {
        patientId: "PAT-01",
        name: "Jordan Reed",
        age: 34,
        priority: "Normal",
        registeredAt: "2026-12-06T08:15:00",
        assignedDoctorId: "DOC-01",
        assignedRoomId: "RM-101",
        status: "Waiting",
        notes: "Annual checkup and blood pressure review."
      },
      {
        patientId: "PAT-02",
        name: "Elena Gomez",
        age: 58,
        priority: "Urgent",
        registeredAt: "2026-12-06T08:30:00",
        assignedDoctorId: "DOC-02",
        assignedRoomId: "RM-201",
        status: "Waiting",
        notes: "Mild chest discomfort; ECG ordered."
      }
    ];

    this.data.Rooms = [
      { roomId: "RM-101", name: "Consult Room 101", department: "General Medicine", status: "Available" },
      { roomId: "RM-201", name: "Cardio Suite 201", department: "Cardiology", status: "Occupied" },
      { roomId: "RM-102", name: "Triage Room 102", department: "Emergency & Triage", status: "Cleaning required" },
      { roomId: "RM-202", name: "Procedure Room 202", department: "Cardiology", status: "Maintenance" }
    ];

    this.data.Beds = [
      { bedId: "BED-01", ward: "General Ward A", roomId: "RM-101", status: "Available", patientId: "" },
      { bedId: "BED-02", ward: "General Ward A", roomId: "RM-101", status: "Occupied", patientId: "PAT-01" },
      { bedId: "BED-03", ward: "Cardio Ward B", roomId: "RM-201", status: "Cleaning required", patientId: "" },
      { bedId: "BED-04", ward: "Cardio Ward B", roomId: "RM-201", status: "Maintenance", patientId: "" }
    ];

    this.data.Appointments = [
      {
        appointmentId: "APT-01",
        patientId: "PAT-01",
        doctorId: "DOC-01",
        roomId: "RM-101",
        date: "2026-12-06",
        startTime: "10:00",
        endTime: "10:30",
        status: "Scheduled"
      },
      {
        appointmentId: "APT-02",
        patientId: "PAT-02",
        doctorId: "DOC-02",
        roomId: "RM-201",
        date: "2026-12-06",
        startTime: "10:30",
        endTime: "11:00",
        status: "Scheduled"
      }
    ];

    this.data.Resources = [
      { resourceId: "RES-01", name: "Portable ECG Machine", category: "Diagnostics", totalQty: 6, availableQty: 4 },
      { resourceId: "RES-02", name: "Infusion Pump", category: "Treatment", totalQty: 12, availableQty: 9 }
    ];

    this.data.Notifications = [
      {
        notifId: "NTF-01",
        userId: "USR-04",
        message: "Appointment scheduled with Dr. Liam Carter at 10:00 in Consult Room 101.",
        createdAt: "2026-12-06T08:16:00",
        read: false
      }
    ];

    this.syncAll();
    this.unsavedChanges = false;
  }

  generateId(prefix, sheetName, idField) {
    const existing = new Set((this.data[sheetName] || []).map((r) => String(r[idField])));
    let counter = (this.data[sheetName] || []).length + 1;
    let candidate = `${prefix}-${String(counter).padStart(2, "0")}`;
    while (existing.has(candidate)) {
      counter += 1;
      candidate = `${prefix}-${String(counter).padStart(2, "0")}`;
    }
    return candidate;
  }

  syncQueue() {
    const activePatients = this.data.Patients.filter(
      (p) => p.status !== "Completed" && p.status !== "Discharged"
    );

    activePatients.sort((a, b) => {
      const rankA = PRIORITY_RANK[a.priority] ?? 99;
      const rankB = PRIORITY_RANK[b.priority] ?? 99;
      if (rankA !== rankB) return rankA - rankB;
      return String(a.registeredAt).localeCompare(String(b.registeredAt));
    });

    const avgMinsPerPatient = 15;
    this.data.Queue = activePatients.map((patient, index) => {
      const position = index + 1;
      const estWaitMinutes = index * avgMinsPerPatient;
      return {
        queueId: `Q-${String(position).padStart(2, "0")}`,
        position,
        patientId: patient.patientId,
        patientName: patient.name,
        priority: patient.priority,
        registeredAt: patient.registeredAt,
        assignedDoctorId: patient.assignedDoctorId || "",
        assignedRoomId: patient.assignedRoomId || "",
        estWaitMinutes,
        estWaitLabel: `~${estWaitMinutes} min (estimated, not guaranteed)`
      };
    });
  }

  syncBedsAndRooms() {
    const occupiedBedPatientIds = new Set(
      this.data.Beds
        .filter((b) => b.status === "Occupied" && b.patientId)
        .map((b) => b.patientId)
    );

    this.data.Beds.forEach((bed) => {
      if (bed.status !== "Occupied") {
        bed.patientId = "";
      }
    });

    this.data.Patients.forEach((pat) => {
      if (pat.assignedRoomId) {
        const room = this.data.Rooms.find((r) => r.roomId === pat.assignedRoomId);
        if (room && room.status === "Available" && pat.status === "In Consultation") {
          room.status = "Occupied";
        }
      }
      if (!occupiedBedPatientIds.has(pat.patientId) && pat.status === "Admitted") {
        pat.status = "Waiting";
      }
    });
  }

  syncAll() {
    this.syncBedsAndRooms();
    this.syncQueue();
    this.unsavedChanges = true;
  }

  importFromWorkbook(file, callback) {
    if (typeof XLSX === "undefined") {
      callback(new Error("SheetJS (XLSX) library is not loaded."));
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const workbook = XLSX.read(new Uint8Array(e.target.result), { type: "array" });
        const nextState = this.createEmptyState();

        SHEET_NAMES.forEach((sheetName) => {
          const ws = workbook.Sheets[sheetName];
          if (ws) {
            nextState[sheetName] = XLSX.utils.sheet_to_json(ws, { defval: "" });
          }
        });

        this.data = nextState;
        this.syncAll();
        this.unsavedChanges = false;
        callback(null, this.data);
      } catch (err) {
        callback(err);
      }
    };
    reader.onerror = () => callback(new Error("Failed to read Excel file."));
    reader.readAsArrayBuffer(file);
  }

  exportToWorkbook(filename = "Hospital_Database.xlsx") {
    if (typeof XLSX === "undefined") {
      throw new Error("SheetJS (XLSX) library is not loaded.");
    }
    this.syncAll();
    const workbook = XLSX.utils.book_new();
    SHEET_NAMES.forEach((sheetName) => {
      const rows = this.data[sheetName] || [];
      const worksheet = XLSX.utils.json_to_sheet(rows);
      XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
    });
    XLSX.writeFile(workbook, filename);
    this.unsavedChanges = false;
  }
}