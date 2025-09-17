import {
  Controller,
  Post,
  Body,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('phone/start')
  async startPhone(@Body() body: { tenantSlug: string; phone: string }) {
    try {
      await this.authService.startPhoneOtp(body.tenantSlug, body.phone);
      return { ok: true };
    } catch (err) {
      throw new HttpException(err.message || 'Failed', HttpStatus.BAD_REQUEST);
    }
  }

  @Post('phone/verify')
  async verifyPhone(
    @Body() body: { tenantSlug: string; phone: string; code: string },
  ) {
    try {
      const tokens = await this.authService.verifyPhoneOtp(
        body.tenantSlug,
        body.phone,
        body.code,
      );
      return tokens;
    } catch (err) {
      throw new HttpException(
        err.message || 'Failed to verify',
        HttpStatus.UNAUTHORIZED,
      );
    }
  }
}