export async function api(path, method = "GET", data = {}, signal) {
  const r = await fetch("/api/" + path, {
    method,
    signal,
    ...(method === "GET"
      ? {}
      : {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }),
  });
  if (r.status === 204) return;
  const body = await r.json();
  if (!r.ok) {
    if (r.status === 401 && !["me", "login"].includes(path)) location.reload();
    const error = new Error(body.message);
    error.field = body.field;
    throw error;
  }
  return body;
}
