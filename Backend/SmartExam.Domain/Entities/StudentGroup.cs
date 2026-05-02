namespace SmartExam.Domain.Entities;

public class StudentGroup
{
    public int GroupId { get; set; }
    public Group? Group { get; set; }

    public int StudentId { get; set; }
    public User? Student { get; set; }
}
