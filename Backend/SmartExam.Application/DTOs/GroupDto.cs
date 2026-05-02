using System.Text.Json.Serialization;

namespace SmartExam.Application.DTOs;

public class CreateGroupRequest
{
    [JsonPropertyName("name")]
    public string Name { get; set; } = string.Empty;
}

public class GroupDto
{
    [JsonPropertyName("id")]
    public int Id { get; set; }
    [JsonPropertyName("name")]
    public string Name { get; set; } = string.Empty;
    [JsonPropertyName("teacherId")]
    public int TeacherId { get; set; }
    [JsonPropertyName("studentCount")]
    public int StudentCount { get; set; }
    [JsonPropertyName("examCount")]
    public int ExamCount { get; set; }
    [JsonPropertyName("assignedExams")]
    public List<NamedIdDto> AssignedExams { get; set; } = new();
}

public class AddStudentsRequest
{
    public List<int> StudentIds { get; set; } = new List<int>();
}

public class AssignExamRequest
{
    public int ExamId { get; set; }
}

public class NamedIdDto
{
    [JsonPropertyName("id")]
    public int Id { get; set; }
    [JsonPropertyName("name")]
    public string Name { get; set; } = string.Empty;
}
