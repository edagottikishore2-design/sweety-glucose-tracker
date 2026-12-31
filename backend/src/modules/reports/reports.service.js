export function buildReport(rows, day) {
  const start = day.slice(0, 8) + "01";
  const daily = rows.filter((r) => r.day === day);
  const month = rows.filter((r) => r.day >= start);
  return {
    daily: stats(daily),
    mtd: stats(month),
    previous: stats(rows.filter((r) => r.day < start)),
    readings: daily,
    trend: [...new Set(month.map((r) => r.day))].map((d) => ({
      day: d,
      average: stats(month.filter((r) => r.day === d)).average,
    })),
  };
}
function stats(rows) {
  const values = rows.map((r) => r.value);
  if (!values.length) return { count: 0, high: null, low: null, average: null };
  return {
    count: values.length,
    high: Math.max(...values),
    low: Math.min(...values),
    average:
      Math.round((values.reduce((a, b) => a + b, 0) * 10) / values.length) / 10,
  };
}
