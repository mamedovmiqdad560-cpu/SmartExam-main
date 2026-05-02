namespace SmartExam.Domain.Entities;

public class Submission
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User? User { get; set; }
    
    public int ExamId { get; set; }
    public Exam? Exam { get; set; }
    
    public DateTime StartedAt { get; set; }
    public DateTime? SubmittedAt { get; set; }
    public int? Score { get; set; }
    
    public ICollection<Answer> Answers { get; set; } = new List<Answer>();
}
