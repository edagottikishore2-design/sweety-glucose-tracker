export const registerUser = (query, params) =>
  query(
    "INSERT INTO users(name,email,hash) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id,name",
    params,
  );
export const findUser = (query, params) =>
  query("SELECT * FROM users WHERE email=$1", params);
export const startSession = (query, params) =>
  query("INSERT INTO sessions(digest,owner_id) VALUES($1,$2)", params);
export const endSession = (query, params) =>
  query("DELETE FROM sessions WHERE digest=$1", params);
