import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { OtpService } from './otp.service';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'crypto';
import * as bcrypt from 'bcrypt';
import * as dayjs from 'dayjs';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private otp: OtpService,
    private jwt: JwtService,
  ) {}

  async startPhoneOtp(tenantSlug: string, phone: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { slug: tenantSlug },
    });
    if (!tenant) throw new Error('Tenant not found');
    await this.otp.startOtp(tenant.id, null, phone);
  }

  async verifyPhoneOtp(tenantSlug: string, phone: string, code: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { slug: tenantSlug },
    });
    if (!tenant) throw new Error('Tenant not found');
    const valid = await this.otp.verifyOtp(tenant.id, phone, code);
    if (!valid) throw new UnauthorizedException('Invalid OTP');
    const user = await this.prisma.user.upsert({
      where: { tenantId_phone: { tenantId: tenant.id, phone } },
      update: { isPhoneVerified: true },
      create: { tenantId: tenant.id, phone, isPhoneVerified: true },
    });
    const sessionId = randomUUID();
    const refreshToken = randomUUID();
    const refreshHash = await bcrypt.hash(refreshToken, 10);
    await this.prisma.session.create({
      data: {
        id: sessionId,
        userId: user.id,
        tenantId: tenant.id,
        refreshHash,
        expiresAt: dayjs().add(30, 'day').toDate(),
      },
    });
    const accessToken = await this.signAccessToken(user.id, tenant.id, false);
    return { accessToken, refreshToken };
  }

  async signAccessToken(userId: string, tenantId: string, mfa: boolean) {
    const payload = {
      sub: userId,
      tenant: tenantId,
      mfa,
      auth_time: Math.floor(Date.now() / 1000),
    };
    return this.jwt.sign(payload, { expiresIn: '15m' });
  }
}
