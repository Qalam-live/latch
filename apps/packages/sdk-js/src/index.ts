import axios from 'axios';

export class LatchSDK {
  private baseUrl: string;
  private tenant: string;
  private accessToken: string | null = null;

  constructor(config: { baseUrl: string; tenant: string }) {
    this.baseUrl = config.baseUrl;
    this.tenant = config.tenant;
  }

  async startPhoneOtp(phone: string) {
    await axios.post(`${this.baseUrl}/v1/auth/phone/start`, {
      tenantSlug: this.tenant,
      phone,
    });
  }

  async verifyPhoneOtp(phone: string, code: string) {
    const res = await axios.post(`${this.baseUrl}/v1/auth/phone/verify`, {
      tenantSlug: this.tenant,
      phone,
      code,
    });
    this.accessToken = res.data.accessToken;
    return res.data;
  }

  getAuthHeaders() {
    return { Authorization: `Bearer ${this.accessToken}` };
  }
}