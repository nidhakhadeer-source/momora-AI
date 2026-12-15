export interface ApiBaseResponse {
  success: boolean
  message: string
}

export interface ApiDataResponse<T> extends ApiBaseResponse {
  data: T
  total?: number
  count?: number
  page?: number
  limit?: number
  totalPages?: number
}
