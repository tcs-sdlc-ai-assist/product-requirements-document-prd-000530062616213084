namespace UserManagementApi.Dtos;

public record PaginatedResponse<T>(
    List<T> Items,
    int Total,
    int Page,
    int PageSize
);
