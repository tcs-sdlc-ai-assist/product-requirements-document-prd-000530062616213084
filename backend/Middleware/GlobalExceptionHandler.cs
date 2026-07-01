using System.Net;
using System.Text.Json;
using MongoDB.Driver;
using UserManagementApi.Dtos;

namespace UserManagementApi.Middleware;

public class GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger) : IMiddleware
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    public async Task InvokeAsync(HttpContext context, RequestDelegate next)
    {
        try
        {
            await next(context);
        }
        catch (MongoWriteException ex) when (ex.WriteError.Category == ServerErrorCategory.DuplicateKey)
        {
            logger.LogWarning(ex, "Duplicate key error: {Message}", ex.Message);
            await WriteErrorResponseAsync(context, HttpStatusCode.Conflict, "A record with the same unique key already exists.");
        }
        catch (InvalidOperationException ex)
        {
            logger.LogWarning(ex, "Conflict error: {Message}", ex.Message);
            await WriteErrorResponseAsync(context, HttpStatusCode.Conflict, ex.Message);
        }
        catch (ArgumentException ex)
        {
            logger.LogWarning(ex, "Bad request error: {Message}", ex.Message);
            await WriteErrorResponseAsync(context, HttpStatusCode.BadRequest, ex.Message);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Unhandled exception occurred");

            var message = context.RequestServices.GetRequiredService<IWebHostEnvironment>().IsDevelopment()
                ? ex.Message
                : "An unexpected error occurred. Please try again later.";

            await WriteErrorResponseAsync(context, HttpStatusCode.InternalServerError, message);
        }
    }

    private static async Task WriteErrorResponseAsync(HttpContext context, HttpStatusCode statusCode, string message)
    {
        context.Response.ContentType = "application/json";
        context.Response.StatusCode = (int)statusCode;

        var errorResponse = new ErrorResponse((int)statusCode, message);
        var json = JsonSerializer.Serialize(errorResponse, JsonOptions);

        await context.Response.WriteAsync(json);
    }
}
