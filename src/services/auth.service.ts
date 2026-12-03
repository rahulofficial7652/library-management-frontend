import { apiFetch } from "@/services/api-client";
import type {
  LoginRequestDTO,
  LoginResponseDTO,
  RegisterRequestDTO,
  RegisterResponseDTO,
} from "@/types/auth";

export const authService = {
  registerUser(payload: RegisterRequestDTO): Promise<RegisterResponseDTO> {
    return apiFetch<RegisterResponseDTO>("/api/v1/auth/registerUser", {
      method: "POST",
      body: payload,
      skipAuth: true,
    });
  },

  loginUser(payload: LoginRequestDTO): Promise<LoginResponseDTO> {
    return apiFetch<LoginResponseDTO>("/api/v1/auth/loginUser", {
      method: "POST",
      body: payload,
      skipAuth: true,
    });
  },
};
