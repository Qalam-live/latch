// apps/admin-dashboard/app/api/admin/tenants/route.ts
// Use 'next/headers' to get request headers in App Router
import { headers } from 'next/headers';

// Named export for the GET method
export async function GET(request: Request) {
  // 1. Get the token from the request headers using next/headers
  const headerList = headers();
  const authHeader = (await headerList).get('authorization');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    // Return a Response object directly in App Router API routes
    return new Response(JSON.stringify({ message: 'Missing or invalid Authorization header' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  const token = authHeader.substring(7); // Remove 'Bearer ' prefix

  // 2. Define the backend URL (use an environment variable in production)
  // Consider using NEXT_PUBLIC_ prefix if this needs to be available client-side too,
  // but for server-side API routes, process.env is sufficient.
  const backendUrl = process.env.LATCH_BACKEND_URL || 'http://localhost:3000';
  // Adjust the backend endpoint as needed. /v1/users/me gets the current user's profile.
  // If you have a specific admin endpoint for listing tenants, use that instead.
  const backendEndpoint = `${backendUrl}/v1/users/me`;

  try {
    // 3. Forward the request to the backend with the token
    const backendResponse = await fetch(backendEndpoint, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    // 4. Get the response status and data from the backend
    const data = await backendResponse.json();

    // 5. Send the backend's response back to the frontend dashboard
    // Use the Response constructor to create the response
    if (backendResponse.ok) {
      // Success: Return data
      return new Response(JSON.stringify(data), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    } else {
      // Error from backend: Forward the status and error message
      console.error(`Backend error (${backendResponse.status}):`, data);
      return new Response(JSON.stringify(data), {
        status: backendResponse.status,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  } catch (error) {
    // Network error or other issue during fetch
    console.error('Error proxying request to backend:', error);
    // Return a 500 error response
    return new Response(JSON.stringify({ message: 'Failed to fetch data from backend' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

// If you need to support POST, PUT, DELETE, etc., you would export those functions similarly:
// export async function POST(request: Request) { ... }
// export async function PUT(request: Request) { ... }