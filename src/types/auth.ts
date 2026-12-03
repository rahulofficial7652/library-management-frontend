export type UserRole = "USER" | "ADMIN";

export interface RegisterRequestDTO {
  userName: string;
  email: string;
  password: string;
}

export interface RegisterResponseDTO {
  id: string;
  userName: string;
  email: string;
  token: string;
}

export interface LoginRequestDTO {
  email: string;
  password: string;
}

export interface LoginResponseDTO {
  id: string;
  email: string;
  token: string;
}

export interface AuthUser {
  id: string;
  email: string;
  userName?: string;
  role: UserRole | null;
}
