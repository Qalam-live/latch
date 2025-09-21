import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { OtpService } from './otp.service';
import { JwtModule } from '@nestjs/jwt';
import { UserController } from './user.controller'; 
import { WebAuthnController } from './webauthn.controller';
import { WebAuthnService } from './webauthn.service'; 

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'your-super-secret-jwt-key', // 👈 Use env var in prod
      signOptions: { expiresIn: '15m' },
    }),
  ],
  controllers: [AuthController, UserController, WebAuthnController],
  providers: [AuthService, OtpService, PrismaService, WebAuthnService],
})
export class AuthModule {}