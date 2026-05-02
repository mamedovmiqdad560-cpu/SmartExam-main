namespace SmartExam.Domain.Entities;

public class Answer
{
    public int Id { get; set; }
    public int SubmissionId { get; set; }
    public Submission? Submission { get; set; }
    
    public int QuestionId { get; set; }
    public Question? Question { get; set; }
    
    public int? SelectedOptionId { get; set; }
    public Option? SelectedOption { get; set; }
    
    public string? TextAnswer { get; set; }
    public int? ScoreAwarded { get; set; }
}
