// auth.js
class AuthService {
  constructor(db) {
    this.db = db;
    this.currentUser = null;
  }

  login(role, username, password) {
    const cleanUser = String(username || "").trim().toLowerCase();
    const cleanPass = String(password || "");
    const match = this.db.data.Users.find(
      (u) =>
        u.role === role &&
        String(u.username).trim().toLowerCase() === cleanUser &&
        String(u.password) === cleanPass
    );
    if (!match) {
      return { ok: false, error: `Invalid ${role} credentials. Check username, password, and selected role.` };
    }
    this.currentUser = { ...match };
    return { ok: true, user: this.currentUser };
  }

  logout() {
    this.currentUser = null;
  }
}