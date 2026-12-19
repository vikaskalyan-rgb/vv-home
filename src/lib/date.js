/** YYYY-MM-DD in the device's local timezone (toISOString() is UTC and shifts IST dates before 5:30 AM). */
export const localISO = (d = new Date()) => {
  const x = d instanceof Date ? d : new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
