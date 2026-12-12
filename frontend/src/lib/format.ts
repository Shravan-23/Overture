const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });
export const formatPrice = (n: number) => (Number(n) === 0 ? "Free" : inr.format(Number(n)));
export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
export const formatTime = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
export const dayNum = (iso: string) => new Date(iso).getDate().toString().padStart(2, "0");
export const monthShort = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { month: "short" }).toUpperCase();
