namespace SmartExam.Domain.Entities;

public class Group
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public int TeacherId { get; set; }
    public User? Teacher { get; set; }
    
    public ICollection<StudentGroup> StudentGroups { get; set; } = new List<StudentGroup>();
    public ICollection<ExamGroup> ExamGroups { get; set; } = new List<ExamGroup>();
}
