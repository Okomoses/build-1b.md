import { randomUUID } from "node:crypto";

export function createMockPaymentGateway() {
  const charges = [];
  const refunds = [];
  return {
    charges,
    refunds,
    async charge({ amountCents, paymentToken }) {
      if (!Number.isInteger(amountCents) || amountCents < 0) {
        return { ok: false, code: "PAYMENT_DECLINED", message: "Invalid amount" };
      }
      if (paymentToken === "tok_decline") {
        return { ok: false, code: "PAYMENT_DECLINED", message: "Card declined" };
      }
      const charge = { id: `ch_${randomUUID()}`, amountCents, status: "succeeded" };
      charges.push(charge);
      return { ok: true, charge };
    },
    async refund({ chargeId, amountCents }) {
      if (!Number.isInteger(amountCents) || amountCents <= 0) {
        return { ok: false, code: "REFUND_DECLINED", message: "Invalid refund amount" };
      }
      const refund = { id: `re_${randomUUID()}`, chargeId, amountCents, status: "succeeded" };
      refunds.push(refund);
      return { ok: true, refund };
    },
  };
}
