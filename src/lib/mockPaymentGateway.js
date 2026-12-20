import { randomUUID } from "node:crypto";

export function
createMockPaymentGateway() {
const charges = [];
return {
charges,
async charge({ amountCents, paymentToken}) {
    if (!Number.isInteger(amountCents) || amountCents < 0) {
return { ok: false, code:
"PAYMENT_DECLINED", message: "Invalid amount"};
    }
    if (paymentToken === "tok_decline") {
return { ok: false, code: "PAYMENT_DECLINED", message: "Card declined" };
    }
const charge = {
    id: `ch_${randomUUID()}`,
amountCents,
status: "succeeded",
};
charges.push(charge);
return { ok: true, charge };
        }
    }
}
