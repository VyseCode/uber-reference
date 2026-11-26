import { z } from "zod";

const chargeSchema = z.object({
  rideId: z.string().min(1),
  amount: z.number().positive().max(100000),
  currency: z.string().length(3),
  method: z.string().min(1),
});

export type ChargeRequest = z.infer<typeof chargeSchema>;

export type ChargeResult = {
  transactionId: string;
  status: "paid";
  amount: number;
  currency: string;
  method: string;
  processor: string;
  chargedAt: string;
};

export interface PaymentAdapter {
  charge(request: ChargeRequest): Promise<ChargeResult>;
}

/**
 * Simulated local payment processor. It validates its own boundary and returns
 * a deterministic transaction id so repeated development runs are stable.
 * Swap path: implement PaymentAdapter with a real processor SDK and replace
 * the `paymentAdapter` export below (no call sites change).
 */
export class LocalSimulatedPaymentAdapter implements PaymentAdapter {
  async charge(request: ChargeRequest): Promise<ChargeResult> {
    const parsed = chargeSchema.parse(request);
    return {
      transactionId: `SIM-${parsed.rideId.slice(-8).toUpperCase()}-${Math.round(
        parsed.amount * 100,
      )}`,
      status: "paid",
      amount: parsed.amount,
      currency: parsed.currency,
      method: parsed.method,
      processor: "waypoint-local-simulator",
      chargedAt: new Date().toISOString(),
    };
  }
}

export const paymentAdapter: PaymentAdapter =
  new LocalSimulatedPaymentAdapter();
