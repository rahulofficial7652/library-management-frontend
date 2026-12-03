import { apiFetch } from "@/services/api-client";
import type {
  CategoriesResponseDTO,
  CategoryRequestDTO,
} from "@/types/category";

export const categoriesService = {
  getAllCategories(signal?: AbortSignal): Promise<CategoriesResponseDTO[]> {
    return apiFetch<CategoriesResponseDTO[]>("/api/v1/getAllCategories", {
      method: "GET",
      skipAuth: true,
      signal,
    });
  },

  addCategory(payload: CategoryRequestDTO): Promise<CategoriesResponseDTO> {
    return apiFetch<CategoriesResponseDTO>("/api/v1/addCategory", {
      method: "POST",
      body: payload,
    });
  },

  updateCategory(
    categoriesId: string,
    payload: CategoryRequestDTO
  ): Promise<CategoriesResponseDTO> {
    return apiFetch<CategoriesResponseDTO>(
      `/api/v1/updateCategories/${categoriesId}`,
      {
        method: "PATCH",
        body: payload,
      }
    );
  },

  deleteCategory(categoriesId: string): Promise<string> {
    return apiFetch<string>(`/api/v1/deleteCategories/${categoriesId}`, {
      method: "DELETE",
    });
  },
};
