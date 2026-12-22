export const config = {
  port: Number(process.env.PORT) || 3000,
  holdMs: Number(process.env.HOLD_MS) || 10 * 60 * 1000,
  offerMs: Number(process.env.OFFER_MS) || 5 * 60 * 1000,
  maintenanceMs: Number(process.env.MAINTENANCE_MS) || 30 * 1000,
};
