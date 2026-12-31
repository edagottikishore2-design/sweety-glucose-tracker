export function reportRows(query, owner, day) {
  return query(
    `SELECT id,day::text AS day,slot,value FROM readings
 WHERE owner_id=$1 AND day BETWEEN (date_trunc('month',$2::date::timestamp)-interval '1 month')::date AND $2::date
 ORDER BY readings.day,slot`,
    [owner, day],
  );
}
