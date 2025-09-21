// apps/auth-service/src/auth/webauthn.controller.ts
import {
  Controller,
  Post,
  Body,
  UseGuards,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { WebAuthnService } from './webauthn.service';

@Controller('webauthn')
export class WebAuthnController {
  constructor(private webauthnService: WebAuthnService) {}

  @UseGuards(JwtAuthGuard)
  @Post('register/options')
  async registerOptions(@Req() req) {
    const user = req.user;
    const options = await this.webauthnService.generateRegistrationOptions(
      user.sub,
      user.email || user.phone || 'user',
      user.name || 'User',
    );
    return options;
  }

  @UseGuards(JwtAuthGuard)
  @Post('register/verify')
  async registerVerify(@Req() req, @Body() body) {
    const user = req.user;
    const result = await this.webauthnService.verifyRegistrationResponse(
      user.sub,
      body,
    );
    return result;
  }

  @UseGuards(JwtAuthGuard)
  @Post('authenticate/options')
  async authenticateOptions(@Req() req) {
    const user = req.user;
    const options = await this.webauthnService.generateAuthenticationOptions(
      user.sub,
    );
    return options;
  }

  @UseGuards(JwtAuthGuard)
  @Post('authenticate/verify')
  async authenticateVerify(@Req() req, @Body() body) {
    const user = req.user;
    const result = await this.webauthnService.verifyAuthenticationResponse(
      user.sub,
      body,
    );
    return result;
  }
}
