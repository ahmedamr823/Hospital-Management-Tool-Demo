// notifications.js
class NotificationService {
  constructor(db) {
    this.db = db;
  }

  push(userId, message) {
    if (!userId || !message) return null;
    const entry = {
      notifId: this.db.generateId("NTF", "Notifications", "notifId"),
      userId,
      message,
      createdAt: new Date().toISOString().slice(0, 19),
      read: false
    };
    this.db.data.Notifications.unshift(entry);
    this.db.unsavedChanges = true;
    return entry;
  }

  forUser(userId) {
    return this.db.data.Notifications.filter((n) => n.userId === userId);
  }

  markAllRead(userId) {
    this.db.data.Notifications.forEach((n) => {
      if (n.userId === userId) n.read = true;
    });
    this.db.unsavedChanges = true;
  }
}