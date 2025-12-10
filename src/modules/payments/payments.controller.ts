import { Controller, Post, Body, Param, ParseIntPipe, Get, NotFoundException, Query, Req, Res } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import type { Request, Response } from 'express';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('create')
  async create(@Body() dto: CreatePaymentDto) {
    const payment = await this.paymentsService.createMockPayment(dto);
    return { message: 'Mock payment created', paymentId: payment.id, status: payment.status };
  }

  @Post('vnpay/create')
  async createVnpay(@Body() dto: CreatePaymentDto) {
    const { payment, paymentUrl } = await this.paymentsService.createVnpayPayment(dto);
    return { message: 'VNPAY payment created', paymentId: payment.id, paymentUrl };
  }

  // Simulate provider webhook: mark payment succeeded and create enrollment
  @Post('simulate-webhook/:id')
  async simulateWebhook(@Param('id', ParseIntPipe) id: number) {
    const payment = await this.paymentsService.simulateWebhook(id);
    if (!payment) throw new NotFoundException('Payment not found');
    return { message: 'Simulated webhook processed', payment };
  }

  // VNPAY return URL (user redirect)
  @Get('vnpay/return')
  async vnpayReturn(@Query() query: any, @Res() res: Response) {
    // Development shortcut: if `paymentId` is provided as query param, render auto-reload page
    const clientSuccess = process.env.CLIENT_SUCCESS_URL || 'http://localhost:3000';
    const clientFail = process.env.CLIENT_FAIL_URL || 'http://localhost:3000';

    if (query.paymentId) {
      const payment = await this.paymentsService.findOne(Number(query.paymentId));
      const status = payment?.status === 'succeeded' ? 'success' : 'pending';
      const redirectUrl = `${clientSuccess}?paymentId=${encodeURIComponent(query.paymentId)}&status=${status}`;
      const html = `<!doctype html><html><head><meta charset="utf-8" /><title>Payment Result</title></head><body>
        <p>Payment ${status}. Redirecting...</p>
        <script>
          try {
            if (window.opener && !window.opener.closed) {
              window.opener.location.href = ${JSON.stringify(redirectUrl)};
              window.close();
            } else {
              window.location.href = ${JSON.stringify(redirectUrl)};
            }
          } catch (e) {
            window.location.href = ${JSON.stringify(redirectUrl)};
          }
        </script>
        <noscript><meta http-equiv="refresh" content="1;url=${redirectUrl}" /></noscript>
      </body></html>`;
      res.setHeader('Content-Type', 'text/html');
      return res.send(html);
    }

    const result = await this.paymentsService.handleVnpayCallback(query);
    if (result.valid && result.payment) {
      const redirectUrl = `${clientSuccess}?paymentId=${result.payment.id}&status=success`;
      const html = `<!doctype html><html><head><meta charset="utf-8" /><title>Payment Success</title></head><body>
        <p>Payment successful. Redirecting...</p>
        <script>
          try {
            if (window.opener && !window.opener.closed) {
              window.opener.location.href = ${JSON.stringify(redirectUrl)};
              window.close();
            } else {
              window.location.href = ${JSON.stringify(redirectUrl)};
            }
          } catch (e) {
            window.location.href = ${JSON.stringify(redirectUrl)};
          }
        </script>
        <noscript><meta http-equiv="refresh" content="1;url=${redirectUrl}" /></noscript>
      </body></html>`;
      res.setHeader('Content-Type', 'text/html');
      return res.send(html);
    }
    const failRedirect = `${clientFail}?status=failed&message=${encodeURIComponent(result.message || '')}`;
    const htmlFail = `<!doctype html><html><head><meta charset="utf-8" /><title>Payment Failed</title></head><body>
        <p>Payment failed. Redirecting...</p>
        <script>
          try {
            if (window.opener && !window.opener.closed) {
              window.opener.location.href = ${JSON.stringify(failRedirect)};
              window.close();
            } else {
              window.location.href = ${JSON.stringify(failRedirect)};
            }
          } catch (e) {
            window.location.href = ${JSON.stringify(failRedirect)};
          }
        </script>
        <noscript><meta http-equiv="refresh" content="1;url=${failRedirect}" /></noscript>
      </body></html>`;
    res.setHeader('Content-Type', 'text/html');
    return res.send(htmlFail);
  }

  // VNPAY IPN/webhook (server-to-server)
  @Post('vnpay/webhook')
  async vnpayWebhook(@Req() req: Request) {
    const body = req.body || {};
    const result = await this.paymentsService.handleVnpayCallback(body);
    if (result.valid) {
      return { RspCode: '00', Message: 'Success' };
    }
    return { RspCode: '97', Message: 'Fail' };
  }

  @Get(':id')
  async get(@Param('id', ParseIntPipe) id: number) {
    const payment = await this.paymentsService.findOne(id);
    if (!payment) throw new NotFoundException('Payment not found');
    return payment;
  }
}
