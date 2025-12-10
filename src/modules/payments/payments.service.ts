import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payment, PaymentStatus } from './entities/payment.entity';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { EnrollmentsService } from '../enrollments/enrollments.service';
import { CreateEnrollmentDto } from '../enrollments/dto/create-enrollment.dto';
import { UserRole } from '../users/entities/user.entity';
import * as crypto from 'crypto';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    @InjectRepository(Payment)
    private paymentsRepository: Repository<Payment>,
    private enrollmentsService: EnrollmentsService,
  ) {}

  async createMockPayment(dto: CreatePaymentDto): Promise<Payment> {
    const payment = this.paymentsRepository.create({
      userId: dto.userId,
      courseId: dto.courseId,
      amount: Math.round(dto.amount),
      currency: 'vnd',
      status: PaymentStatus.PENDING,
      provider: 'mock',
    });

    return await this.paymentsRepository.save(payment);
  }

  // VNPAY: create payment URL (sandbox/test)
  async createVnpayPayment(dto: CreatePaymentDto): Promise<{ payment: Payment; paymentUrl: string }> {
    const payment = this.paymentsRepository.create({
      userId: dto.userId,
      courseId: dto.courseId,
      amount: Math.round(dto.amount),
      currency: 'vnd',
      status: PaymentStatus.PENDING,
      provider: 'vnpay',
    });

    const saved = await this.paymentsRepository.save(payment);

    // Build VNPAY params
    const vnpUrl = process.env.VNPAY_API_URL || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';
    const vnpReturnUrl = process.env.VNPAY_RETURN_URL || 'http://localhost:3000/payments/vnpay/return';
    const vnpTmnCode = process.env.VNPAY_TMN_CODE || 'VNPAY_TEST';
    const vnpHashSecret = process.env.VNPAY_HASH_SECRET || 'TEST_SECRET';

    const ipAddr = process.env.SERVER_IP || '127.0.0.1';
    const tmn = vnpTmnCode;
    const amount = saved.amount * 100; // VNPAY expects amount in smallest currency unit
    const locale = 'vn';
    const currCode = 'VND';
    const vnpTxnRef = String(saved.id);
    const createDate = this.formatDate(new Date());

    const params: any = {
      vnp_Version: '2.1.0',
      vnp_Command: 'pay',
      vnp_TmnCode: tmn,
      vnp_Locale: locale,
      vnp_CurrCode: currCode,
      vnp_TxnRef: vnpTxnRef,
      vnp_OrderInfo: `Payment for course ${saved.courseId}`,
      vnp_OrderType: 'other',
      vnp_Amount: String(amount),
      vnp_ReturnUrl: vnpReturnUrl,
      vnp_IpAddr: ipAddr,
      vnp_CreateDate: createDate,
    };

    // sort keys
    const sortedKeys = Object.keys(params).sort();
    const signData = sortedKeys.map((k) => `${k}=${encodeURIComponent(params[k])}`).join('&');

    const hmac = crypto.createHmac('sha512', vnpHashSecret);
    const secureHash = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

    const queryString = sortedKeys.map((k) => `${k}=${encodeURIComponent(params[k])}`).join('&') + `&vnp_SecureHash=${secureHash}`;

    const paymentUrl = `${vnpUrl}?${queryString}`;

    // store providerPaymentId as txn ref
    saved.providerPaymentId = vnpTxnRef;
    saved.providerData = JSON.stringify({ createdAt: new Date().toISOString() });
    await this.paymentsRepository.save(saved);

    return { payment: saved, paymentUrl };
  }

  // Simulate webhook callback that marks payment succeeded and creates enrollment
  async simulateWebhook(paymentId: number): Promise<Payment | null> {
    const payment = await this.paymentsRepository.findOne({ where: { id: paymentId } });
    if (!payment) return null;

    if (payment.status === PaymentStatus.SUCCEEDED) {
      return payment; // idempotent
    }

    payment.status = PaymentStatus.SUCCEEDED;
    await this.paymentsRepository.save(payment);

    // Create enrollment if not exists
    try {
      const dto: CreateEnrollmentDto = { courseId: payment.courseId };
      // pass a minimal user object with id and role
      await this.enrollmentsService.enroll(dto, { id: payment.userId, role: UserRole.STUDENT } as any);
    } catch (err) {
      this.logger.warn('Failed to create enrollment from mock payment: ' + err.message);
    }

    return payment;
  }

  // Handle VNPAY return/ipn verification
  async handleVnpayCallback(query: any): Promise<{ valid: boolean; payment?: Payment; message?: string }> {
    const vnpHashSecret = process.env.VNPAY_HASH_SECRET || 'TEST_SECRET';

    const secureHash = query.vnp_SecureHash || query.vnp_SecureHash; // may be vnp_SecureHash

    // reconstruct data string
    const data: any = { ...query };
    delete data.vnp_SecureHash;
    delete data.vnp_SecureHashType;

    const sortedKeys = Object.keys(data).sort();
    const signData = sortedKeys.map((k) => `${k}=${encodeURIComponent(data[k])}`).join('&');

    const hmac = crypto.createHmac('sha512', vnpHashSecret);
    const computedHash = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

    if (computedHash !== secureHash) {
      return { valid: false, message: 'Invalid secure hash' };
    }

    const txnRef = data.vnp_TxnRef;
    const payment = await this.paymentsRepository.findOne({ where: { providerPaymentId: txnRef } });
    if (!payment) return { valid: false, message: 'Payment not found' };

    // vnp_ResponseCode === '00' indicates success
    if (data.vnp_ResponseCode === '00') {
      if (payment.status !== PaymentStatus.SUCCEEDED) {
        payment.status = PaymentStatus.SUCCEEDED;
        await this.paymentsRepository.save(payment);

        // create enrollment
        try {
          const dto: CreateEnrollmentDto = { courseId: payment.courseId };
          await this.enrollmentsService.enroll(dto, { id: payment.userId, role: UserRole.STUDENT } as any);
        } catch (err) {
          this.logger.warn('Failed to create enrollment from VNPAY callback: ' + err.message);
        }
      }

      return { valid: true, payment };
    }

    payment.status = PaymentStatus.FAILED;
    await this.paymentsRepository.save(payment);

    return { valid: false, payment, message: 'Payment failed' };
  }

  async findOne(id: number): Promise<Payment | null> {
    return await this.paymentsRepository.findOne({ where: { id } });
  }

  private formatDate(date: Date) {
    const yyyy = date.getFullYear();
    const MM = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    const ss = String(date.getSeconds()).padStart(2, '0');
    return `${yyyy}${MM}${dd}${hh}${mm}${ss}`;
  }
}
