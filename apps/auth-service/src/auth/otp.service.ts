import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { createHash } from 'crypto';
import * as dayjs from 'dayjs';
import Twilio from 'twilio';

@Injectable()
export class OtpService {
  constructor(private prisma: PrismaService) {}

  private hash(code: string) {
    return createHash('sha256').update(code).digest('hex');
  }

  private generateCode() {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  async startOtp(tenantId: string, userId: string | null, phone: string) {
    const code = this.generateCode();
    const hash = this.hash(code);
    const expiresAt = dayjs().add(10, 'minute').toDate();
    await this.prisma.oTP.create({
      data: {
        tenantId,
        userId,
        channel: 'PHONE',
        codeHash: hash,
        target: phone,
        expiresAt,
      },
    });
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
    });
    if (!tenant) return;
    const { twilioSid, twilioAuthToken, twilioPhone } = tenant;
    if (!twilioSid || !twilioAuthToken || !twilioPhone) {
      console.log(
        `[Latch OTP] tenant=${tenantId} phone=${phone} code=${code} (SMS provider not configured)`,
      );
      return;
    }
    const client = Twilio(twilioSid, twilioAuthToken);
    try {
      await client.messages.create({
        body: `Your Latch OTP code is: ${code}`,
        from: twilioPhone,
        to: phone,
      });
      console.log(`[Latch OTP] Sent OTP to ${phone} for tenant ${tenantId}`);
    } catch (err) {
      console.error('Failed to send OTP via Twilio:', err);
      throw new Error('Failed to send OTP');
    }
  }

  async verifyOtp(tenantId: string, phone: string, code: string) {
    const hash = this.hash(code);
    const otp = await this.prisma.oTP.findFirst({
      where: {
        tenantId,
        target: phone,
        consumed: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (!otp) return false;
    if (otp.codeHash !== hash) return false;
    await this.prisma.oTP.update({
      where: { id: otp.id },
      data: { consumed: true },
    });
    return true;
  }
}
