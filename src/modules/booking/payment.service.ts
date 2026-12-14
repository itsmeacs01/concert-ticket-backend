import { Injectable, Logger } from '@nestjs/common';
import { v7 as uuidv7 } from 'uuid';
import { PaymentStatus } from './entities/booking.entity';

export interface PaymentRequest {
  amountCents: number;
  currency: string;
}

export interface PaymentResult {
  status: PaymentStatus.SUCCESS | PaymentStatus.FAILED;
  paymentRef: string;
}

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  private get forceFailure(): boolean {
    return process.env.PAYMENT_FORCE_FAILURE === 'true';
  }

  charge(request: PaymentRequest): PaymentResult {
    const paymentRef = `pay_${uuidv7()}`;
    if (this.forceFailure) {
      this.logger.warn(
        `Simulated payment FAILURE for ${request.amountCents} ${request.currency} (ref ${paymentRef})`,
      );
      return { status: PaymentStatus.FAILED, paymentRef };
    }
    this.logger.debug(
      `Simulated payment SUCCESS for ${request.amountCents} ${request.currency} (ref ${paymentRef})`,
    );
    return { status: PaymentStatus.SUCCESS, paymentRef };
  }
}
