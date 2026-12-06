// scheduling.js
function toMinutes(hhmm) {
  if (!hhmm) return 0;
  const [h, m] = String(hhmm).split(":").map(Number);
  return (Number.isNaN(h) ? 0 : h) * 60 + (Number.isNaN(m) ? 0 : m);
}

function overlaps(startA, endA, startB, endB) {
  return toMinutes(startA) < toMinutes(endB) && toMinutes(endA) > toMinutes(startB);
}

function getDayShortName(dateStr) {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const d = new Date(`${dateStr}T00:00:00`);
  return Number.isNaN(d.getTime()) ? "" : days[d.getDay()];
}

class SchedulingEngine {
  constructor(db) {
    this.db = db;
  }

  validateAppointment({ appointmentId = null, patientId, doctorId, roomId, date, startTime, endTime }) {
    const errors = [];
    if (!date || !startTime || !endTime) {
      return { valid: false, errors: ["Date, start time, and end time are required."] };
    }
    if (toMinutes(endTime) <= toMinutes(startTime)) {
      errors.push("End time must be later than start time.");
    }

    const doctor = this.db.data.Doctors.find((d) => d.doctorId === doctorId);
    if (!doctor) {
      errors.push("Selected doctor does not exist.");
    } else {
      if (doctor.status === "Unavailable") {
        errors.push(`${doctor.name} is currently marked Unavailable.`);
      }
      const dayName = getDayShortName(date);
      if (Array.isArray(doctor.workingDays) && doctor.workingDays.length && !doctor.workingDays.includes(dayName)) {
        errors.push(`${doctor.name} does not work on ${dayName}.`);
      }
      if (toMinutes(startTime) < toMinutes(doctor.startHour) || toMinutes(endTime) > toMinutes(doctor.endHour)) {
        errors.push(`Outside ${doctor.name}'s working hours (${doctor.startHour} - ${doctor.endHour}).`);
      }
    }

    if (roomId) {
      const room = this.db.data.Rooms.find((r) => r.roomId === roomId);
      if (!room) {
        errors.push("Selected room does not exist.");
      } else if (room.status !== "Available" && room.status !== "Occupied") {
        errors.push(`Room ${room.name} is "${room.status}" and cannot be scheduled.`);
      }
    }

    const existing = this.db.data.Appointments.filter(
      (a) => a.appointmentId !== appointmentId && a.date === date && a.status !== "Cancelled"
    );

    for (const apt of existing) {
      if (!overlaps(startTime, endTime, apt.startTime, apt.endTime)) continue;

      if (apt.doctorId === doctorId) {
        errors.push(`Doctor conflict with appointment ${apt.appointmentId} (${apt.startTime}-${apt.endTime}).`);
      }
      if (roomId && apt.roomId === roomId) {
        errors.push(`Room conflict in ${roomId} with appointment ${apt.appointmentId} (${apt.startTime}-${apt.endTime}).`);
      }
      if (patientId && apt.patientId === patientId) {
        errors.push(`Patient already has appointment ${apt.appointmentId} (${apt.startTime}-${apt.endTime}).`);
      }
    }

    return { valid: errors.length === 0, errors };
  }

  assignBed(bedId, patientId) {
    const bed = this.db.data.Beds.find((b) => b.bedId === bedId);
    const patient = this.db.data.Patients.find((p) => p.patientId === patientId);
    if (!bed) return { ok: false, error: "Bed not found." };
    if (!patient) return { ok: false, error: "Patient not found." };
    if (bed.status !== "Available") {
      return { ok: false, error: `Cannot assign ${bed.bedId}: status is "${bed.status}".` };
    }
    bed.status = "Occupied";
    bed.patientId = patientId;
    patient.status = "Admitted";
    this.db.syncAll();
    return { ok: true, bed };
  }

  setRoomStatus(roomId, nextStatus) {
    const allowed = ["Available", "Occupied", "Cleaning required", "Maintenance"];
    if (!allowed.includes(nextStatus)) {
      return { ok: false, error: "Invalid room status." };
    }
    const room = this.db.data.Rooms.find((r) => r.roomId === roomId);
    if (!room) return { ok: false, error: "Room not found." };

    if (nextStatus !== "Available" && nextStatus !== "Occupied") {
      const assignedPatients = this.db.data.Patients.filter(
        (p) => p.assignedRoomId === roomId && p.status !== "Discharged"
      );
      if (assignedPatients.length > 0 && nextStatus === "Maintenance") {
        return {
          ok: false,
          error: `Room ${room.name} has active patient assignment(s); reassign before Maintenance.`
        };
      }
    }
    room.status = nextStatus;
    this.db.syncAll();
    return { ok: true, room };
  }
}
