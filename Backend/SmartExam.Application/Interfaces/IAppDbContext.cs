using Microsoft.EntityFrameworkCore;
using SmartExam.Domain.Entities;

namespace SmartExam.Application.Interfaces;

public interface IAppDbContext
{
    DbSet<User> Users { get; set; }
    DbSet<Exam> Exams { get; set; }
    DbSet<Question> Questions { get; set; }
    DbSet<Option> Options { get; set; }
    DbSet<Submission> Submissions { get; set; }
    DbSet<Answer> Answers { get; set; }
    DbSet<Group> Groups { get; set; }
    DbSet<StudentGroup> StudentGroups { get; set; }
    DbSet<ExamGroup> ExamGroups { get; set; }
    
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
