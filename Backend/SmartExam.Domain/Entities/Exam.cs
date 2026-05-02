namespace SmartExam.Domain.Entities;

public class Exam
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public int Duration { get; set; } // in minutes
    public int CreatedById { get; set; }
    public User? CreatedBy { get; set; }
    
    public bool IsPublic { get; set; } = true;
    public ICollection<Question> Questions { get; set; } = new List<Question>();
    public ICollection<ExamGroup> ExamGroups { get; set; } = new List<ExamGroup>();
}
