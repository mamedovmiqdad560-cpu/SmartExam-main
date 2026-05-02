namespace SmartExam.Application.DTOs;

public class SubmissionDto
{
    public int Id { get; set; }
    public int ExamId { get; set; }
    public DateTime StartedAt { get; set; }
    public DateTime? SubmittedAt { get; set; }
    public int? Score { get; set; }
    public List<AnswerDto> Answers { get; set; } = new();
}

public class AnswerDto
{
    public int QuestionId { get; set; }
    public int? SelectedOptionId { get; set; }
    public string? TextAnswer { get; set; }
}

public class GradeEssayRequest
{
    public int AnswerId { get; set; }
    public int ScoreAwarded { get; set; }
}
