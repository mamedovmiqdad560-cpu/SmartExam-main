using SmartExam.Domain.Enums;

namespace SmartExam.Domain.Entities;

public class Question
{
    public int Id { get; set; }
    public int ExamId { get; set; }
    public Exam? Exam { get; set; }
    
    public string Text { get; set; } = string.Empty;
    public string? ImageUrl { get; set; }
    public QuestionType Type { get; set; }
    public int Points { get; set; }
    public bool AllowMathInput { get; set; }
    
    // For ShortAnswer types
    public string? CorrectAnswer { get; set; }
    
    public ICollection<Option> Options { get; set; } = new List<Option>();
}
