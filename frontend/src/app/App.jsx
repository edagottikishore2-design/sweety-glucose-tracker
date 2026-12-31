import React, { useState, useEffect } from "react";
import { api } from "../services/api";
import Auth from "./auth/Auth";
import Dashboard from "./dashboard/Dashboard";
export default function App() {
  const [user, setUser] = useState();
  useEffect(() => {
    api("me")
      .then(setUser)
      .catch(() => setUser(null));
  }, []);
  if (user === undefined) return null;
  return user ? (
    <Dashboard user={user} logout={() => setUser(null)} />
  ) : (
    <Auth onLogin={setUser} />
  );
}
