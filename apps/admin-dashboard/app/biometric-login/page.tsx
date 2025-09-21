'use client';

import { useState } from 'react';
import { LatchSDK } from "@latch/sdk-js"

const latch = new LatchSDK({
  baseUrl: 'http://localhost:3000',
  tenant: 'project1',
});

export default function BiometricLoginPage() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [devices, setDevices] = useState([]);

  const registerDevice = async () => {
    setLoading(true);
    setMessage('');
    try {
      const options = await latch.startWebAuthnRegistration();
      const credential = await navigator.credentials.create({
        publicKey: options.publicKey,
      });
      const result = await latch.verifyWebAuthnRegistration(credential);
      setMessage('Device registered successfully!');
      loadDevices();
    } catch (err) {
      setMessage('Failed to register device: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const loginWithBiometrics = async () => {
    setLoading(true);
    setMessage('');
    try {
      const options = await latch.startWebAuthnAuthentication();
      const assertion = await navigator.credentials.get({
        publicKey: options.publicKey,
      });
      const result = await latch.verifyWebAuthnAuthentication(assertion);
      setMessage('Login successful!');
      // Redirect or update auth state
    } catch (err) {
      setMessage('Login failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadDevices = async () => {
    try {
      const devices = await latch.listWebAuthnDevices();
      setDevices(devices);
    } catch (err) {
      setMessage('Failed to load devices: ' + err.message);
    }
  };

  const revokeDevice = async (deviceId) => {
    try {
      await latch.revokeWebAuthnDevice(deviceId);
      loadDevices();
      setMessage('Device revoked successfully!');
    } catch (err) {
      setMessage('Failed to revoke device: ' + err.message);
    }
  };

  return (
    <div className="p-6 max-w-md mx-auto bg-white rounded-lg shadow">
      <h1 className="text-2xl font-bold mb-4">Biometric Login</h1>
      <button
        onClick={registerDevice}
        disabled={loading}
        className="w-full bg-blue-600 text-white py-2 px-4 rounded mb-4"
      >
        {loading ? 'Registering...' : 'Register Device'}
      </button>
      <button
        onClick={loginWithBiometrics}
        disabled={loading}
        className="w-full bg-green-600 text-white py-2 px-4 rounded mb-4"
      >
        {loading ? 'Logging in...' : 'Login with Biometrics'}
      </button>
      {message && <p className="mb-4 text-sm text-gray-600">{message}</p>}
      <div>
        <h2 className="text-lg font-semibold mb-2">Registered Devices</h2>
        <ul>
          {devices.map((device) => (
            <li key={device.id} className="flex justify-between items-center mb-2">
              <span>{device.label}</span>
              <button
                onClick={() => revokeDevice(device.id)}
                className="text-red-600 text-sm"
              >
                Revoke
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
