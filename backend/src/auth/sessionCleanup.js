export function deleteExpiredSessions(db) {
  return db.query("DELETE FROM sessions WHERE expires <= CURRENT_TIMESTAMP");
}

export function startSessionCleanup(db, server) {
  const sweep = async () => {
    try {
      await deleteExpiredSessions(db);
    } catch (error) {
      console.error("Session cleanup failed", error.message);
    }
  };

  void sweep();
  const timer = setInterval(sweep, 60 * 60 * 1000);
  timer.unref();
  server.once("close", () => clearInterval(timer));
}
