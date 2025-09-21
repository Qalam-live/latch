// // // apps/auth-service/src/auth/webauthn.service.ts
// // import { Injectable, UnauthorizedException } from '@nestjs/common';
// // import {
// //   generateRegistrationOptions,
// //   verifyRegistrationResponse,
// //   generateAuthenticationOptions,
// //   verifyAuthenticationResponse,
// // } from '@simplewebauthn/server';
// // import {
// //   isoBase64URL, // Import from helpers
// //   //   isoUint8Array, // Import from helpers
// // } from '@simplewebauthn/server/helpers';
// // import { PrismaService } from '../prisma/prisma.service';
// // import { randomUUID } from 'crypto';

// // @Injectable()
// // export class WebAuthnService {
// //   constructor(private prisma: PrismaService) {}

// //   // Generate registration options for new credential
// //   async generateRegistrationOptions(
// //     userId: string,
// //     username: string,
// //     displayName: string,
// //   ) {
// //     const user = await this.prisma.user.findUnique({ where: { id: userId } });
// //     if (!user) throw new Error('User not found');

// //     const existingCredentials = await this.prisma.mFAFactor.findMany({
// //       where: { userId, type: 'WEBAUTHN' },
// //       select: { secret: true },
// //     });

// //     const options = await generateRegistrationOptions({
// //       rpName: 'Latch',
// //       rpID: 'localhost', // 👉 Replace with your domain in prod
// //       userID: isoBase64URL.fromBuffer(Buffer.from(user.id)),
// //       userName: username,
// //       timeout: 60000,
// //       attestationType: 'none',
// //       excludeCredentials: existingCredentials.map((cred) => {
// //         const parsed = JSON.parse(cred.secret);
// //         return {
// //           id: parsed.rawId,
// //           type: 'public-key',
// //           transports: parsed.response.transports || [],
// //         };
// //       }),
// //       authenticatorSelection: {
// //         residentKey: 'required',
// //         userVerification: 'preferred',
// //       },
// //       supportedAlgorithmIDs: [-7, -257],
// //     });

// //     // Store challenge temporarily
// //     await this.prisma.mFAFactor.create({
// //       data: {
// //         userId,
// //         tenantId: user.tenantId,
// //         type: 'WEBAUTHN_CHALLENGE',
// //         secret: JSON.stringify(options.challenge),
// //         label: 'Registration Challenge',
// //       },
// //     });

// //     return options;
// //   }

// //   // Verify registration response and store credential
// //   async verifyRegistrationResponse(userId: string, body: any) {
// //     const user = await this.prisma.user.findUnique({ where: { id: userId } });
// //     if (!user) throw new Error('User not found');

// //     // Retrieve challenge
// //     const challengeRecord = await this.prisma.mFAFactor.findFirst({
// //       where: { userId, type: 'WEBAUTHN_CHALLENGE' },
// //       orderBy: { createdAt: 'desc' },
// //     });

// //     if (!challengeRecord) throw new UnauthorizedException('No challenge found');

// //     const expectedChallenge = JSON.parse(challengeRecord.secret);

// //     try {
// //       const verification = await verifyRegistrationResponse({
// //         response: body,
// //         expectedChallenge,
// //         expectedOrigin: 'http://localhost:3000', // 👉 Replace with your origin in prod
// //         expectedRPID: 'localhost', // 👉 Replace with your domain in prod
// //         requireUserVerification: false,
// //       });

// //       if (verification.verified) {
// //         // Store credential
// //         const newCredential = await this.prisma.mFAFactor.create({
// //           data: {
// //             id: randomUUID(),
// //             userId,
// //             tenantId: user.tenantId,
// //             type: 'WEBAUTHN',
// //             secret: JSON.stringify({
// //               publicKey: verification.registrationInfo?.credential.publicKey,
// //               credentialID: verification.registrationInfo?.credential.id,
// //               counter: verification.registrationInfo?.credential.counter,
// //               transports: body.response.transports,
// //               rawId: body.rawId,
// //               response: body.response,
// //             }),
// //             label: body.name || 'Security Key',
// //             isActive: true,
// //           },
// //         });

// //         // Delete challenge
// //         await this.prisma.mFAFactor.delete({
// //           where: { id: challengeRecord.id },
// //         });

// //         return { success: true, credentialID: newCredential.id };
// //       } else {
// //         throw new UnauthorizedException('Registration failed');
// //       }
// //     } catch (err) {
// //       console.error('WebAuthn registration error:', err);
// //       throw new UnauthorizedException('Registration failed');
// //     }
// //   }

// //   // Generate authentication options for login
// //   async generateAuthenticationOptions(userId: string) {
// //     const credentials = await this.prisma.mFAFactor.findMany({
// //       where: { userId, type: 'WEBAUTHN', isActive: true },
// //       select: { secret: true },
// //     });

// //     if (credentials.length === 0) {
// //       throw new UnauthorizedException('No credentials registered');
// //     }

// //     const allowCredentials = credentials.map((cred) => {
// //       const parsed = JSON.parse(cred.secret);
// //       return {
// //         id: parsed.credentialID || parsed.rawId,
// //         type: 'public-key',
// //         transports: parsed.transports || [],
// //       };
// //     });

// //     const options = await generateAuthenticationOptions({
// //       timeout: 60000,
// //       allowCredentials,
// //       userVerification: 'preferred',
// //       rpID: 'localhost', // 👉 Replace with your domain in prod
// //     });

// //     // Store challenge temporarily
// //     await this.prisma.mFAFactor.create({
// //       data: {
// //         userId,
// //         tenantId: credentials[0].tenantId, // Assume all creds same tenant
// //         type: 'WEBAUTHN_CHALLENGE',
// //         secret: JSON.stringify(options.challenge),
// //         label: 'Authentication Challenge',
// //       },
// //     });

// //     return options;
// //   }

// //   // Verify authentication response and log user in
// //   async verifyAuthenticationResponse(userId: string, body: any) {
// //     const user = await this.prisma.user.findUnique({ where: { id: userId } });
// //     if (!user) throw new Error('User not found');

// //     // Retrieve challenge
// //     const challengeRecord = await this.prisma.mFAFactor.findFirst({
// //       where: { userId, type: 'WEBAUTHN_CHALLENGE' },
// //       orderBy: { createdAt: 'desc' },
// //     });

// //     if (!challengeRecord) throw new UnauthorizedException('No challenge found');

// //     const expectedChallenge = JSON.parse(challengeRecord.secret);

// //     // Retrieve credential
// //     const credentialRecord = await this.prisma.mFAFactor.findFirst({
// //       where: { userId, type: 'WEBAUTHN', isActive: true },
// //     });

// //     if (!credentialRecord)
// //       throw new UnauthorizedException('Credential not found');

// //     const credential = JSON.parse(credentialRecord.secret);

// //     try {
// //       const verification = await verifyAuthenticationResponse({
// //         response: body,
// //         expectedChallenge,
// //         expectedOrigin: 'http://localhost:3000', // 👉 Replace with your origin in prod
// //         expectedRPID: 'localhost', // 👉 Replace with your domain in prod
// //         credential: {
// //           id: credential.credentialID || credential.rawId,
// //           publicKey: Uint8Array.from(credential.publicKey.data),
// //           counter: credential.counter,
// //           transports: credential.transports,
// //         },
// //         requireUserVerification: false,
// //       });

// //       if (verification.verified) {
// //         // Update counter
// //         const updatedCredential = {
// //           ...credential,
// //           counter:
// //             verification.authenticationInfo?.newCounter ||
// //             credential.counter + 1,
// //         };

// //         await this.prisma.mFAFactor.update({
// //           where: { id: credentialRecord.id },
// //           data: { secret: JSON.stringify(updatedCredential) },
// //         });

// //         // Delete challenge
// //         await this.prisma.mFAFactor.delete({
// //           where: { id: challengeRecord.id },
// //         });

// //         return { success: true };
// //       } else {
// //         throw new UnauthorizedException('Authentication failed');
// //       }
// //     } catch (err) {
// //       console.error('WebAuthn authentication error:', err);
// //       throw new UnauthorizedException('Authentication failed');
// //     }
// //   }
// // }

// // apps/auth-service/src/auth/webauthn.service.ts
// import { Injectable, UnauthorizedException } from '@nestjs/common';
// import {
//   generateRegistrationOptions,
//   verifyRegistrationResponse,
//   generateAuthenticationOptions,
//   verifyAuthenticationResponse,
//   // isoBase64URL, // Remove these from here
//   // isoUint8Array, // Remove these from here
// } from '@simplewebauthn/server';
// import {
//   isoBase64URL, // Import from helpers
//   isoUint8Array, // Import from helpers
// } from '@simplewebauthn/server/helpers'; // New import for helpers
// import { PrismaService } from '../prisma/prisma.service';
// import { randomUUID } from 'crypto';

// @Injectable()
// export class WebAuthnService {
//   constructor(private prisma: PrismaService) {}

//   // Generate registration options for new credential
//   async generateRegistrationOptions(
//     userId: string,
//     username: string,
//     displayName: string,
//   ) {
//     const user = await this.prisma.user.findUnique({ where: { id: userId } });
//     if (!user) throw new Error('User not found');

//     const existingCredentials = await this.prisma.mFAFactor.findMany({
//       where: { userId, type: 'WEBAUTHN' },
//       select: { secret: true },
//     });

//     const options = await generateRegistrationOptions({
//       rpName: 'Latch',
//       rpID: 'localhost', // 👉 Replace with your domain in prod
//       // userID: isoBase64URL.fromBuffer(Buffer.from(user.id)),
//       userID: new TextEncoder().encode(user.id),
//       //   userID: isoUint8Array.fromBuffer(Buffer.from(user.id)),
//       userName: username,
//       timeout: 60000,
//       attestationType: 'none',
//       excludeCredentials: existingCredentials.map((cred) => {
//         const parsed = JSON.parse(cred.secret);
//         return {
//           id: parsed.rawId,
//           type: 'public-key',
//           transports: parsed.response.transports || [],
//         };
//       }),
//       authenticatorSelection: {
//         residentKey: 'required',
//         userVerification: 'preferred',
//       },
//       supportedAlgorithmIDs: [-7, -257],
//     });

//     // Store challenge temporarily
//     await this.prisma.mFAFactor.create({
//       data: {
//         userId,
//         tenantId: user.tenantId,
//         type: 'WEBAUTHN_CHALLENGE',
//         secret: JSON.stringify(options.challenge),
//         label: 'Registration Challenge',
//       },
//     });

//     return options;
//   }

//   // Verify registration response and store credential
//   async verifyRegistrationResponse(userId: string, body: any) {
//     const user = await this.prisma.user.findUnique({ where: { id: userId } });
//     if (!user) throw new Error('User not found');

//     // Retrieve challenge
//     const challengeRecord = await this.prisma.mFAFactor.findFirst({
//       where: { userId, type: 'WEBAUTHN_CH      allenge' },
//       orderBy: { createdAt: 'desc' },
//     });

//     if (!challengeRecord) throw new UnauthorizedException('No challenge found');

//     const expectedChallenge = JSON.parse(challengeRecord.secret);

//     try {
//       const verification = await verifyRegistrationResponse({
//         response: body,
//         expectedChallenge,
//         expectedOrigin: 'http://localhost:3000', // 👉 Replace with your origin in prod
//         expectedRPID: 'localhost', // 👉 Replace with your domain in prod
//         requireUserVerification: false,
//       });

//       if (verification.verified) {
//         // Store credential
//         const newCredential = await this.prisma.mFAFactor.create({
//           data: {
//             id: randomUUID(),
//             userId,
//             tenantId: user.tenantId,
//             type: 'WEBAUTHN',
//             secret: JSON.stringify({
//               publicKey: verification.registrationInfo?.credential.publicKey,
//               credentialID: verification.registrationInfo?.credential.id,
//               counter: verification.registrationInfo?.credential.counter,
//               transports: body.response.transports,
//               rawId: body.rawId,
//               response: body.response,
//             }),
//             label: body.name || 'Security Key',
//             isActive: true,
//           },
//         });

//         // Delete challenge
//         await this.prisma.mFAFactor.delete({
//           where: { id: challengeRecord.id },
//         });

//         return { success: true, credentialID: newCredential.id };
//       } else {
//         throw new UnauthorizedException('Registration failed');
//       }
//     } catch (err) {
//       console.error('WebAuthn registration error:', err);
//       throw new UnauthorizedException('Registration failed');
//     }
//   }

//   // Generate authentication options for login
//   async generateAuthenticationOptions(userId: string) {
//     const credentials = await this.prisma.mFAFactor.findMany({
//       where: { userId, type: 'WEBAUTHN', isActive: true },
//       select: { secret: true },
//     });

//     if (credentials.length === 0) {
//       throw new UnauthorizedException('No credentials registered');
//     }

//     const allowCredentials = credentials.map((cred) => {
//       const parsed = JSON.parse(cred.secret);
//       return {
//         id: parsed.credentialID || parsed.rawId,
//         type: 'public-key',
//         transports: parsed.transports || [],
//       };
//     });

//     const options = await generateAuthenticationOptions({
//       timeout: 60000,
//       allowCredentials,
//       userVerification: 'preferred',
//       rpID: 'localhost', // 👉 Replace with your domain in prod
//     });

//     // Store challenge temporarily
//     await this.prisma.mFAFactor.create({
//       data: {
//         userId,
//         tenantId: credentials[0].tenantId, // Assume all creds same tenant
//         type: 'WEBAUTHN_CHALLENGE',
//         secret: JSON.stringify(options.challenge),
//         label: 'Authentication Challenge',
//       },
//     });

//     return options;
//   }

//   // Verify authentication response and log user in
//   async verifyAuthenticationResponse(userId: string, body: any) {
//     const user = await this.prisma.user.findUnique({ where: { id: userId } });
//     if (!user) throw new Error('User not found');

//     // Retrieve challenge
//     const challengeRecord = await this.prisma.mFAFactor.findFirst({
//       where: { userId, type: 'WEBAUTHN_CHALLENGE' },
//       orderBy: { createdAt: 'desc' },
//     });

//     if (!challengeRecord) throw new UnauthorizedException('No challenge found');

//     const expectedChallenge = JSON.parse(challengeRecord.secret);

//     // Retrieve credential
//     const credentialRecord = await this.prisma.mFAFactor.findFirst({
//       where: { userId, type: 'WEBAUTHN', isActive: true },
//     });

//     if (!credentialRecord)
//       throw new UnauthorizedException('Credential not found');

//     const credential = JSON.parse(credentialRecord.secret);

//     try {
//       const verification = await verifyAuthenticationResponse({
//         response: body,
//         expectedChallenge,
//         expectedOrigin: 'http://localhost:3000', // 👉 Replace with your origin in prod
//         expectedRPID: 'localhost', // 👉 Replace with your domain in prod
//         credential: {
//           id: credential.credentialID || credential.rawId,
//           publicKey: Uint8Array.from(credential.publicKey.data),
//           counter: credential.counter,
//           transports: credential.transports,
//         },
//         requireUserVerification: false,
//       });

//       if (verification.verified) {
//         const userHandle = body.response.userHandle; // 👈 Client-provided
//         if (!userHandle) {
//           throw new UnauthorizedException('No userHandle in response');
//         }
//         const userIdFromHandle = Buffer.from(userHandle).toString('utf-8');
//         if (userIdFromHandle !== user.id) {
//           throw new UnauthorizedException('User handle mismatch');
//         }

//         // Update counter
//         const updatedCredential = {
//           ...credential,
//           counter:
//             verification.authenticationInfo?.newCounter ||
//             credential.counter + 1,
//         };

//         await this.prisma.mFAFactor.update({
//           where: { id: credentialRecord.id },
//           data: { secret: JSON.stringify(updatedCredential) },
//         });

//         // Delete challenge
//         await this.prisma.mFAFactor.delete({
//           where: { id: challengeRecord.id },
//         });

//         return { success: true };
//       } else {
//         throw new UnauthorizedException('Authentication failed');
//       }
//     } catch (err) {
//       console.error('WebAuthn authentication error:', err);
//       throw new UnauthorizedException('Authentication failed');
//     }
//   }
// }

import { Injectable, UnauthorizedException } from '@nestjs/common';
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} from '@simplewebauthn/server';
import { isoBase64URL } from '@simplewebauthn/server/helpers';
import { AuthenticatorTransportFuture } from '@simplewebauthn/typescript-types';
import { PrismaService } from '../prisma/prisma.service';
import { randomUUID } from 'crypto';
import { addMinutes } from 'date-fns';

const VALID_TRANSPORTS = ['usb', 'nfc', 'ble', 'internal'] as const;
type ValidTransport = (typeof VALID_TRANSPORTS)[number];

function normalizeTransports(input: unknown): ValidTransport[] {
  if (!Array.isArray(input)) return [];
  return input.filter((t: any): t is ValidTransport =>
    VALID_TRANSPORTS.includes(t),
  );
}

@Injectable()
export class WebAuthnService {
  constructor(private prisma: PrismaService) {}

  // --- Registration Flow ---
  async generateRegistrationOptions(
    userId: string,
    username: string,
    displayName: string,
  ) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error('User not found');

    const existingCredentials = await this.prisma.webAuthnCredential.findMany({
      where: { mfaFactor: { userId } },
      select: { credentialID: true, transports: true },
    });

    const options = await generateRegistrationOptions({
      rpName: 'Latch',
      rpID: 'localhost', // <- replace in prod
      // userID must be Uint8Array
      userID: new Uint8Array(Buffer.from(user.id, 'utf-8')),
      userName: username,
      userDisplayName: displayName,
      timeout: 60000,
      attestationType: 'none',
      // excludeCredentials expects string ids (base64url)
      excludeCredentials: existingCredentials.map((cred) => ({
        id: isoBase64URL.fromBuffer(Buffer.from(cred.credentialID)),
        transports: (cred.transports || []) as AuthenticatorTransportFuture[],
      })),
      authenticatorSelection: {
        residentKey: 'required',
        userVerification: 'preferred',
      },
      supportedAlgorithmIDs: [-7, -257],
    });

    await this.prisma.mFAChallenge.create({
      data: {
        userId,
        tenantId: user.tenantId,
        type: 'WEBAUTHN_REG',
        challenge: JSON.stringify(options.challenge),
        expiresAt: addMinutes(new Date(), 5),
      },
    });

    return options;
  }

  async verifyRegistrationResponse(userId: string, body: any) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error('User not found');

    const challengeRecord = await this.prisma.mFAChallenge.findFirst({
      where: { userId, type: 'WEBAUTHN_REG' },
      orderBy: { createdAt: 'desc' },
    });
    if (!challengeRecord) throw new UnauthorizedException('No challenge found');

    if (challengeRecord.expiresAt < new Date()) {
      await this.prisma.mFAChallenge.delete({
        where: { id: challengeRecord.id },
      });
      throw new UnauthorizedException('Challenge expired');
    }

    let expectedChallenge: string;
    try {
      expectedChallenge = JSON.parse(challengeRecord.challenge);
    } catch {
      throw new UnauthorizedException('Invalid challenge');
    }

    try {
      const verification = await verifyRegistrationResponse({
        response: body,
        expectedChallenge,
        expectedOrigin: 'http://localhost:3000', // <- replace in prod
        expectedRPID: 'localhost', // <- replace in prod
        requireUserVerification: false,
      });

      if (!verification.verified) {
        throw new UnauthorizedException('Registration failed');
      }

      // Create MFAFactor
      const mfaFactor = await this.prisma.mFAFactor.create({
        data: {
          id: randomUUID(),
          userId,
          tenantId: user.tenantId,
          type: 'WEBAUTHN',
          label: body.name || 'Security Key',
          isActive: true,
        },
      });

      // Validate & normalize transports provided by client (critical fix)
      const validatedTransports = normalizeTransports(
        body?.response?.transports,
      );

      // Save credential as Buffer (Prisma Bytes)
      await this.prisma.webAuthnCredential.create({
        data: {
          mfaFactorId: mfaFactor.id,
          credentialID: Buffer.from(
            verification.registrationInfo!.credential.id as any,
          ),
          publicKey: Buffer.from(
            verification.registrationInfo!.credential.publicKey as any,
          ),
          counter: verification.registrationInfo!.credential.counter ?? 0,
          transports: validatedTransports as string[],
        },
      });

      // Clean up challenge
      await this.prisma.mFAChallenge.delete({
        where: { id: challengeRecord.id },
      });

      // Optional audit: only if you have an AuditLog model; safe call via any
      try {
        if ((this.prisma as any).auditLog?.create) {
          const readableId = isoBase64URL.fromBuffer(
            Buffer.from(verification.registrationInfo!.credential.id as any),
          );
          await (this.prisma as any).auditLog.create({
            data: {
              userId,
              tenantId: user.tenantId,
              action: 'WebAuthnRegistered',
              metadata: { credentialID: readableId },
            },
          });
        }
      } catch {
        // ignore audit errors so they don't block registration
      }

      return { success: true, credentialID: mfaFactor.id };
    } catch (err) {
      console.error('WebAuthn registration error:', err);
      throw new UnauthorizedException('Registration failed');
    }
  }

  // --- Authentication Flow ---
  async generateAuthenticationOptions(userId: string) {
    const credentials = await this.prisma.webAuthnCredential.findMany({
      where: { mfaFactor: { userId, type: 'WEBAUTHN', isActive: true } },
      include: { mfaFactor: true },
    });

    if (credentials.length === 0) {
      throw new UnauthorizedException('No credentials registered');
    }

    const allowCredentials = credentials.map((cred) => ({
      id: isoBase64URL.fromBuffer(Buffer.from(cred.credentialID)),
      transports: (cred.transports || []) as AuthenticatorTransportFuture[],
    }));

    const options = await generateAuthenticationOptions({
      timeout: 60000,
      allowCredentials,
      userVerification: 'preferred',
      rpID: 'localhost', // <- replace in prod
      // Note: authenticatorSelection is more relevant at registration, but can be added if desired
    });

    await this.prisma.mFAChallenge.create({
      data: {
        userId,
        tenantId: credentials[0].mfaFactor.tenantId,
        type: 'WEBAUTHN_AUTH',
        challenge: JSON.stringify(options.challenge),
        expiresAt: addMinutes(new Date(), 5),
      },
    });

    return options;
  }

  async verifyAuthenticationResponse(userId: string, body: any) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error('User not found');

    const challengeRecord = await this.prisma.mFAChallenge.findFirst({
      where: { userId, type: 'WEBAUTHN_AUTH' },
      orderBy: { createdAt: 'desc' },
    });
    if (!challengeRecord) throw new UnauthorizedException('No challenge found');

    if (challengeRecord.expiresAt < new Date()) {
      await this.prisma.mFAChallenge.delete({
        where: { id: challengeRecord.id },
      });
      throw new UnauthorizedException('Challenge expired');
    }

    let expectedChallenge: string;
    try {
      expectedChallenge = JSON.parse(challengeRecord.challenge);
    } catch {
      throw new UnauthorizedException('Invalid challenge');
    }

    const credentialRecord = await this.prisma.webAuthnCredential.findFirst({
      where: { mfaFactor: { userId, type: 'WEBAUTHN', isActive: true } },
      include: { mfaFactor: true },
    });
    if (!credentialRecord)
      throw new UnauthorizedException('Credential not found');

    try {
      // Build credential shape for verification:
      // id: base64url string (library typings often expect this)
      // publicKey: Uint8Array
      // userHandle: Uint8Array (recommended)
      const credentialForVerify = {
        id: isoBase64URL.fromBuffer(Buffer.from(credentialRecord.credentialID)),
        publicKey: new Uint8Array(Buffer.from(credentialRecord.publicKey)),
        counter: credentialRecord.counter,
        transports: (credentialRecord.transports ||
          []) as AuthenticatorTransportFuture[],
        userHandle: new Uint8Array(Buffer.from(user.id, 'utf-8')),
      } as any; // cast to any to avoid fragile typings across lib versions

      const verification = await verifyAuthenticationResponse({
        response: body,
        expectedChallenge,
        expectedOrigin: 'http://localhost:3000', // <- replace in prod
        expectedRPID: 'localhost', // <- replace in prod
        credential: credentialForVerify,
        requireUserVerification: false,
      });

      if (!verification.verified) {
        throw new UnauthorizedException('Authentication failed');
      }

      // Update counter
      await this.prisma.webAuthnCredential.update({
        where: { id: credentialRecord.id },
        data: {
          counter:
            verification.authenticationInfo?.newCounter ??
            credentialRecord.counter + 1,
        },
      });

      // Clean up challenge
      await this.prisma.mFAChallenge.delete({
        where: { id: challengeRecord.id },
      });

      // Optional audit (safe)
      try {
        if ((this.prisma as any).auditLog?.create) {
          const readableId = isoBase64URL.fromBuffer(
            Buffer.from(credentialRecord.credentialID),
          );
          await (this.prisma as any).auditLog.create({
            data: {
              userId,
              tenantId: user.tenantId,
              action: 'WebAuthnAuthenticated',
              metadata: { credentialID: readableId },
            },
          });
        }
      } catch {
        // ignore audit errors
      }

      return { success: true };
    } catch (err) {
      console.error('WebAuthn authentication error:', err);
      throw new UnauthorizedException('Authentication failed');
    }
  }
}
