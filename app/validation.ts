export const validEmail = (v: unknown): v is string =>
  typeof v === "string" &&
  v.length <= 254 &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
export const validLine = (v: unknown): v is string =>
  typeof v === "string" &&
  v.length <= 100 &&
  v.trim().length >= 2 &&
  !/[\r\n]/.test(v);
