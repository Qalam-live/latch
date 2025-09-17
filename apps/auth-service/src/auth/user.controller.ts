import { Controller, Get, UseGuards, Req } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UserController {
  @Get('me')
  async getProfile(@Req() req) {
    const user = req.user; // Injected by JwtAuthGuard
    return {
      id: user.sub,
      tenant: user.tenant,
      mfa: user.mfa,
      auth_time: user.auth_time,
    };
  }
}