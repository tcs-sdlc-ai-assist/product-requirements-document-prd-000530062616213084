namespace UserManagementApi.Dtos;

public record ErrorResponse(
    int Status,
    string Message,
    List<string>? Errors = null
);
