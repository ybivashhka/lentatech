/**
 * Authentication API client
 */

const API_BASE_URL = import.meta.env.VITE_API_URL ?? '';

export interface RegisterData {
  email: string;
  username: string;
  password: string;
  full_name?: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export interface UserResponse {
  id: number;
  email: string;
  username: string;
  full_name?: string;
  is_active: boolean;
  is_superuser: boolean;
  email_verified: boolean;
  created_at: string;
  last_login?: string;
}

export interface PasswordChangeData {
  old_password: string;
  new_password: string;
}

function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!error || typeof error !== 'object') {
    return fallback;
  }

  const detail = (error as { detail?: unknown }).detail;
  if (typeof detail === 'string' && detail.trim()) {
    return detail;
  }

  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => {
        if (typeof item === 'string') {
          return item;
        }

        if (item && typeof item === 'object') {
          const typedItem = item as { msg?: unknown; loc?: unknown };
          const msg = typeof typedItem.msg === 'string' ? typedItem.msg : '';
          if (!msg) {
            return '';
          }
          if (Array.isArray(typedItem.loc)) {
            const location = typedItem.loc.join('.');
            return location ? `${location}: ${msg}` : msg;
          }
          return msg;
        }

        return '';
      })
      .filter((message) => message.length > 0);

    if (messages.length > 0) {
      return messages.join('; ');
    }
  }

  return fallback;
}

/**
 * Register a new user
 */
export async function register(data: RegisterData): Promise<UserResponse> {
  const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(getApiErrorMessage(error, 'Registration failed'));
  }

  return response.json();
}

/**
 * Login with email and password
 */
export async function login(data: LoginData): Promise<TokenResponse> {
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(getApiErrorMessage(error, 'Login failed'));
  }

  const tokens = await response.json();
  
  // Store tokens in localStorage
  localStorage.setItem('access_token', tokens.access_token);
  localStorage.setItem('refresh_token', tokens.refresh_token);
  
  return tokens;
}

/**
 * Refresh access token
 */
export async function refreshToken(): Promise<TokenResponse> {
  const refresh_token = localStorage.getItem('refresh_token');
  
  if (!refresh_token) {
    throw new Error('No refresh token available');
  }

  const response = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ refresh_token }),
  });

  if (!response.ok) {
    // Clear tokens if refresh fails
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    throw new Error('Token refresh failed');
  }

  const tokens = await response.json();
  
  // Update stored tokens
  localStorage.setItem('access_token', tokens.access_token);
  localStorage.setItem('refresh_token', tokens.refresh_token);
  
  return tokens;
}

/**
 * Logout user
 */
export async function logout(): Promise<void> {
  const refresh_token = localStorage.getItem('refresh_token');
  const access_token = localStorage.getItem('access_token');
  
  if (refresh_token && access_token) {
    try {
      await fetch(`${API_BASE_URL}/api/auth/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${access_token}`,
        },
        body: JSON.stringify({ refresh_token }),
      });
    } catch (error) {
      console.error('Logout request failed:', error);
    }
  }
  
  // Clear tokens from localStorage
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
}

/**
 * Get current user information
 */
export async function getCurrentUser(): Promise<UserResponse> {
  const access_token = localStorage.getItem('access_token');
  
  if (!access_token) {
    throw new Error('No access token available');
  }

  const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${access_token}`,
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      // Try to refresh token
      try {
        await refreshToken();
        return getCurrentUser(); // Retry with new token
      } catch {
        throw new Error('Authentication failed');
      }
    }
    throw new Error('Failed to get user information');
  }

  return response.json();
}

/**
 * Change user password
 */
export async function changePassword(data: PasswordChangeData): Promise<void> {
  const access_token = localStorage.getItem('access_token');
  
  if (!access_token) {
    throw new Error('No access token available');
  }

  const response = await fetch(`${API_BASE_URL}/api/auth/change-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${access_token}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(getApiErrorMessage(error, 'Password change failed'));
  }
}

/**
 * Verify email with token
 */
export async function verifyEmail(token: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/auth/verify-email`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ token }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(getApiErrorMessage(error, 'Email verification failed'));
  }
}

/**
 * Check if user is authenticated
 */
export function isAuthenticated(): boolean {
  return !!localStorage.getItem('access_token');
}

/**
 * Get access token
 */
export function getAccessToken(): string | null {
  return localStorage.getItem('access_token');
}
