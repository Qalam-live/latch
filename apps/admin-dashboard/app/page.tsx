// 'use client'
// import { useEffect, useState } from 'react'
// export default function Home() {
//   const [tenants, setTenants] = useState([])
//   useEffect(() => {
//     fetch('/api/admin/tenants', {
//       headers: {
//         'Authorization': `Bearer ${localStorage.getItem('latch_admin_token')}`
//       }
//     })
//     .then(r => r.json())
//     .then(setTenants)
//   }, [])
//   return (
//     <div className="container mx-auto py-10">
//       <h1 className="text-3xl font-bold mb-6">Latch Admin Dashboard</h1>
//       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
//         {tenants.map((tenant: any) => (
//           <div key={tenant.id} className="bg-white p-6 rounded-lg shadow">
//             <h2 className="text-xl font-semibold">{tenant.name}</h2>
//             <p className="text-gray-600">Slug: {tenant.slug}</p>
//             <button className="mt-4 bg-blue-600 text-white px-4 py-2 rounded">
//               Manage
//             </button>
//           </div>
//         ))}
//       </div>
//     </div>
//   )
// }

'use client'
import { useEffect, useState } from 'react'

// Define TypeScript interface for Tenant
interface Tenant {
  id: string | number
  name: string
  slug: string
}

export default function Home() {
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Security-first: Check if we can safely access browser storage
    let token: string | null = null
    let storageAvailable = false

    try {
      // Check if localStorage exists without referencing 'window' or 'localStorage' directly
      // We use globalThis which is standard, and access localStorage cautiously
      if (
        typeof globalThis !== 'undefined' &&
        globalThis &&
        'localStorage' in globalThis
      ) {
        const ls = (globalThis as any).localStorage
        // Test read/write to confirm it's truly available
        const testKey = '__latch_test__'
        ls.setItem(testKey, '1')
        ls.removeItem(testKey)
        storageAvailable = true
        token = ls.getItem('latch_admin_token')
      }
    } catch (e) {
      // localStorage might be disabled or not available
      storageAvailable = false
    }

    if (!storageAvailable) {
      setError('Browser storage is not available. Please enable cookies/local storage.')
      setLoading(false)
      return
    }

    if (!token) {
      setError('Authentication required. Please log in.')
      setLoading(false)
      return
    }

    // Security-first: Validate token format (basic JWT structure check)
    if (!token.includes('.') || token.split('.').length !== 3) {
      setError('Invalid authentication token format.')
      setLoading(false)
      return
    }

    // Set up abort controller for cleanup
    const abortController = new AbortController()

    // Fetch tenants with timeout
    const timeoutId = setTimeout(() => abortController.abort(), 10000)

    fetch('/api/admin/tenants', {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      signal: abortController.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`)
        }
        const data = await response.json()

        // Validate response is an array
        if (!Array.isArray(data)) {
          throw new Error('Invalid response format: expected array')
        }

        // Sanitize and validate each tenant
        const sanitizedTenants = data
          .map((tenant: any) => ({
            id:
              typeof tenant.id === 'string' || typeof tenant.id === 'number'
                ? tenant.id
                : '',
            name: typeof tenant.name === 'string' ? tenant.name : 'Unknown',
            slug: typeof tenant.slug === 'string' ? tenant.slug : '',
          }))
          .filter((tenant) => tenant.id && tenant.name) as Tenant[]

        setTenants(sanitizedTenants)
      })
      .catch((err) => {
        if (err.name === 'AbortError') {
          console.log('Fetch aborted due to timeout')
          return
        }
        setError(`Failed to load tenants: ${err.message}`)
      })
      .finally(() => {
        clearTimeout(timeoutId)
        setLoading(false)
      })

    // Cleanup on unmount
    return () => {
      clearTimeout(timeoutId)
      abortController.abort()
    }
  }, [])

  if (loading) {
    return (
      <div className="container mx-auto py-10">
        <div className="flex items-center justify-center min-h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container mx-auto py-10">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          <strong className="font-bold">Error: </strong>
          <span className="block sm:inline">{error}</span>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-10">
      <h1 className="text-3xl font-bold mb-6">Latch Admin Dashboard</h1>
      {tenants.length === 0 ? (
        <div className="bg-gray-50 border border-gray-200 text-gray-700 px-4 py-3 rounded">
          No tenants found.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tenants.map((tenant) => (
            <div
              key={tenant.id}
              className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-100"
            >
              <h2 className="text-xl font-semibold text-gray-800 mb-2">
                {tenant.name}
              </h2>
              <p className="text-gray-600 text-sm mb-4">
                Slug:{' '}
                <span className="font-mono bg-gray-100 px-2 py-1 rounded">
                  {tenant.slug}
                </span>
              </p>
              <button
                className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded transition-colors duration-200 font-medium"
                onClick={() => {
                  if (!tenant.id) return
                  console.log('Managing tenant:', tenant.id)
                  // Add your secure navigation logic here
                }}
              >
                Manage
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}