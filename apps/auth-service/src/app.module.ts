import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';  // 👈 Import AuthModule
import { PrismaService } from './prisma/prisma.service';

@Module({
  imports: [AuthModule],  // 👈 Add this line
  controllers: [],
  providers: [PrismaService],
})
export class AppModule {}