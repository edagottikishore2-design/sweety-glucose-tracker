export const listReadings = (query, params) =>
  query(
    "SELECT id,day::text,slot,value FROM readings WHERE owner_id=$1 ORDER BY day DESC,slot LIMIT $2 OFFSET $3",
    params,
  );
export const findReading = (query, params) =>
  query("SELECT id FROM readings WHERE owner_id=$1 AND id=$2", params);
export const otherReadings = (query, params) =>
  query(
    "SELECT id FROM readings WHERE owner_id=$1 AND day=$2 AND id<>$3",
    params,
  );
export const updateReading = (query, params) =>
  query(
    "UPDATE readings SET day=$2,slot=$3,value=$4 WHERE owner_id=$1 AND id=$5 RETURNING id",
    params,
  );
export const insertReading = (query, params) =>
  query(
    "INSERT INTO readings(owner_id,day,slot,value) VALUES($1,$2,$3,$4) RETURNING id",
    params,
  );
export const deleteReading = (query, params) =>
  query(
    "DELETE FROM readings WHERE owner_id=$1 AND id=$2 RETURNING id",
    params,
  );
