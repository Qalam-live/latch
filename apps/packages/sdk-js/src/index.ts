// import axios from 'axios';

// export class LatchSDK {
//   private baseUrl: string;
//   private tenant: string;
//   private accessToken: string | null = null;

//   constructor(config: { baseUrl: string; tenant: string }) {
//     this.baseUrl = config.baseUrl;
//     this.tenant = config.tenant;
//   }

//   async startPhoneOtp(phone: string) {
//     await axios.post(`${this.baseUrl}/v1/auth/phone/start`, {
//       tenantSlug: this.tenant,
//       phone,
//     });
//   }

//   async verifyPhoneOtp(phone: string, code: string) {
//     const res = await axios.post(`${this.baseUrl}/v1/auth/phone/verify`, {
//       tenantSlug: this.tenant,
//       phone,
//       code,
//     });
//     this.accessToken = res.data.accessToken;
//     return res.data;
//   }

//   getAuthHeaders() {
//     return { Authorization: `Bearer ${this.accessToken}` };
//   }
// }

import axios, { AxiosInstance } from 'axios';

export class LatchSDK {
  private baseUrl: string;
  private tenant: string;
  private accessToken: string | null = null;
  private axiosInstance: AxiosInstance;

  constructor(config: { baseUrl: string; tenant: string }) {
    this.baseUrl = config.baseUrl;
    this.tenant = config.tenant;
    this.axiosInstance = axios.create({
      baseURL: this.baseUrl,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Intercept requests to add Authorization header if token exists
    this.axiosInstance.interceptors.request.use((config) => {
      if (this.accessToken) {
        config.headers.Authorization = `Bearer ${this.accessToken}`;
      }
      return config;
    });
  }

  async startPhoneOtp(phone: string) {
    const response = await this.axiosInstance.post(`/v1/auth/phone/start`, {
      tenantSlug: this.tenant,
      phone,
    });
    return response.data;
  }

  async verifyPhoneOtp(phone: string, code: string) {
    const response = await this.axiosInstance.post(`/v1/auth/phone/verify`, {
      tenantSlug: this.tenant,
      phone,
      code,
    });
    this.accessToken = response.data.accessToken;
    // Update the default Authorization header for subsequent requests
    this.axiosInstance.defaults.headers.common['Authorization'] = `Bearer ${this.accessToken}`;
    return response.data;
  }

  // --- WebAuthn Methods ---

  /**
   * Starts the WebAuthn registration process by fetching registration options from the backend.
   * @returns {Promise<any>} The PublicKeyCredentialCreationOptions object from the backend.
   */
  async startWebAuthnRegistration(): Promise<any> {
    if (!this.accessToken) {
      throw new Error('User must be authenticated (have an accessToken) to start WebAuthn registration.');
    }
    const response = await this.axiosInstance.post(`/v1/webauthn/register/options`);
    return response.data; // This should be the options object for navigator.credentials.create()
  }

  /**
   * Verifies the WebAuthn registration response with the backend.
   * @param {any} credential - The PublicKeyCredential object returned by navigator.credentials.create().
   * @returns {Promise<any>} The backend verification response.
   */
  async verifyWebAuthnRegistration(credential: any): Promise<any> {
    if (!this.accessToken) {
      throw new Error('User must be authenticated to verify WebAuthn registration.');
    }
    // The browser returns a PublicKeyCredential. We need to send parts of it to the backend.
    // Extract the necessary parts and convert ArrayBuffers to base64url
    const clientExtensionResults = credential.getClientExtensionResults();

    const credentialData = {
      id: credential.id,
      rawId: this.bufferToBase64URL(credential.rawId),
      response: {
        attestationObject: this.bufferToBase64URL(credential.response.attestationObject),
        clientDataJSON: this.bufferToBase64URL(credential.response.clientDataJSON),
        transports: (credential as any).response.getTransports ? (credential as any).response.getTransports() : undefined, // Optional, if supported
      },
      type: credential.type,
      clientExtensionResults,
      // Add any other relevant properties from the credential object that your backend expects
    };

    const response = await this.axiosInstance.post(`/v1/webauthn/register/verify`, credentialData);
    return response.data;
  }

  /**
   * Starts the WebAuthn authentication process by fetching authentication options from the backend.
   * @returns {Promise<any>} The PublicKeyCredentialRequestOptions object from the backend.
   */
  async startWebAuthnAuthentication(): Promise<any> {
    if (!this.accessToken) {
      throw new Error('User must be authenticated to start WebAuthn authentication.');
    }
    const response = await this.axiosInstance.post(`/v1/webauthn/authenticate/options`);
    return response.data; // This should be the options object for navigator.credentials.get()
  }

  /**
   * Verifies the WebAuthn authentication response with the backend.
   * @param {any} assertion - The PublicKeyCredential object returned by navigator.credentials.get().
   * @returns {Promise<any>} The backend verification response.
   */
  async verifyWebAuthnAuthentication(assertion: any): Promise<any> {
    if (!this.accessToken) {
      throw new Error('User must be authenticated to verify WebAuthn authentication.');
    }
    // Extract the necessary parts and convert ArrayBuffers to base64url
    const clientExtensionResults = assertion.getClientExtensionResults();

    const assertionData = {
      id: assertion.id,
      rawId: this.bufferToBase64URL(assertion.rawId),
      response: {
        authenticatorData: this.bufferToBase64URL(assertion.response.authenticatorData),
        clientDataJSON: this.bufferToBase64URL(assertion.response.clientDataJSON),
        signature: this.bufferToBase64URL(assertion.response.signature),
        userHandle: assertion.response.userHandle ? this.bufferToBase64URL(assertion.response.userHandle) : undefined,
      },
      type: assertion.type,
      clientExtensionResults,
      // Add any other relevant properties from the assertion object that your backend expects
    };

    const response = await this.axiosInstance.post(`/v1/webauthn/authenticate/verify`, assertionData);
    // If login is successful, the backend might return a new accessToken/refreshToken
    // Update the local token if provided
    if (response.data.accessToken) {
        this.accessToken = response.data.accessToken;
        this.axiosInstance.defaults.headers.common['Authorization'] = `Bearer ${this.accessToken}`;
    }
    return response.data;
  }

  /**
   * Helper function to convert an ArrayBuffer to a base64url string.
   * This is often needed when sending binary data from the WebAuthn API to the backend.
   * @param {ArrayBuffer | undefined} buffer
   * @returns {string | undefined}
   */
  private bufferToBase64URL(buffer: ArrayBuffer | undefined): string | undefined {
    if (!buffer) {
      return undefined;
    }
    const bytes = new Uint8Array(buffer);
    let binary = '';
    bytes.forEach(b => binary += String.fromCharCode(b));
    const base64 = btoa(binary);
    // Convert to base64url: replace + with -, / with _, and remove padding =
    return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  }

  /**
   * Lists the user's registered WebAuthn devices.
   * @returns {Promise<any[]>} Array of device objects.
   */
  async listWebAuthnDevices(): Promise<any[]> {
    if (!this.accessToken) {
      throw new Error('User must be authenticated to list WebAuthn devices.');
    }
    const response = await this.axiosInstance.get(`/v1/webauthn/devices`);
    return response.data.devices || [];
  }

  /**
   * Revokes a specific WebAuthn device.
   * @param {string} deviceId - The ID of the device to revoke.
   * @returns {Promise<any>} The backend response.
   */
  async revokeWebAuthnDevice(deviceId: string): Promise<any> {
    if (!this.accessToken) {
      throw new Error('User must be authenticated to revoke WebAuthn device.');
    }
    const response = await this.axiosInstance.delete(`/v1/webauthn/devices/${deviceId}`);
    return response.data;
  }

  // You can add a method to get auth headers if needed elsewhere
  getAuthHeaders() {
    return { Authorization: `Bearer ${this.accessToken}` };
  }
}

// Re-export types if needed
// export type { Tenant, User } from './types';
