namespace SmartExam.Domain.Entities;

public class ExamGroup
{
    public int GroupId { get; set; }
    public Group? Group { get; set; }

    public int ExamId { get; set; }
    public Exam? Exam { get; set; }
}
