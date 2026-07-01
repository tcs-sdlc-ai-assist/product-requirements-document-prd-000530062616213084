using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace UserManagementApi.Models;

public enum LogAction
{
    LoginSuccess,
    LoginFailure,
    CreateUser,
    UpdateUser,
    DeleteUser,
    RestoreUser,
    UpdateProfile,
    ChangePassword
}

public enum LogStatus
{
    Success,
    Failure
}

public class LogEntry
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = string.Empty;

    [BsonElement("userId")]
    [BsonRepresentation(BsonType.ObjectId)]
    public string UserId { get; set; } = string.Empty;

    [BsonElement("action")]
    [BsonRepresentation(BsonType.String)]
    public LogAction Action { get; set; }

    [BsonElement("timestamp")]
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;

    [BsonElement("status")]
    [BsonRepresentation(BsonType.String)]
    public LogStatus Status { get; set; }

    [BsonElement("details")]
    public string? Details { get; set; }
}
