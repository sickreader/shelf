import { createClient } from '@base44/sdk';
// import { getAccessToken } from '@base44/sdk/utils/auth-utils';

// Create a client with authentication required
export const base44 = createClient({
  appId: "68f315922ee65f20c3e40f90", 
  requiresAuth: true // Ensure authentication is required for all operations
});
