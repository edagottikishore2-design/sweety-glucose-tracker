export const slots = [
  "Morning (fasting)",
  "After breakfast",
  "After lunch",
  "After dinner",
];
export function today() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(
    new Date(),
  );
}
export function validDay(day) {
  return (
    typeof day === "string" &&
    /^[1-9]\d{3}-\d{2}-\d{2}$/.test(day) &&
    Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().slice(0, 10) === day
  );
}
export function validate({ day, slot, value }) {
  if (!validDay(day))
    return { field: "day", message: "Please choose a valid date." };
  if (day > today())
    return { field: "day", message: "Date cannot be in the future." };
  if (!Number.isInteger(slot) || !slots[slot])
    return { field: "slot", message: "Choose a time slot." };
  if (value == null || value === "")
    return { field: "value", message: "Please enter a glucose value." };
  if (!Number.isInteger(value) || value < 40 || value > 600)
    return {
      field: "value",
      message: "Enter a whole number between 40 and 600 mg/dl.",
    };
}
