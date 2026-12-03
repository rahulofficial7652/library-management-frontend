export interface CategoriesResponseDTO {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
}

export interface CategoryRequestDTO {
  name: string;
  description: string | null;
}
