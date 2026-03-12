export interface AuthResponse {
  token: string;
  userId: string;
  email: string;
  role: string;
}

export interface LoginRequest {
  email: string;
  passwordHash: string;
}