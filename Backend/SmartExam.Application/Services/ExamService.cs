using Microsoft.EntityFrameworkCore;
using SmartExam.Application.DTOs;
using SmartExam.Application.Interfaces;
using SmartExam.Domain.Entities;
using SmartExam.Domain.Enums;

namespace SmartExam.Application.Services;

public class ExamService
{
    private readonly IAppDbContext _context;

    public ExamService(IAppDbContext context)
    {
        _context = context;
    }

    public async Task<List<ExamDto>> GetAllExamsAsync(int userId = 0, string? role = null)
    {
        var query = _context.Exams.AsQueryable();

        if (role == "Student")
        {
            query = query.Where(e => e.IsPublic || e.ExamGroups.Any(eg => eg.Group!.StudentGroups.Any(sg => sg.StudentId == userId)));
        }

        return await query
            .Select(e => new ExamDto
            {
                Id = e.Id,
                Title = e.Title,
                Duration = e.Duration,
                Questions = e.Questions.Select(q => new QuestionDto
                {
                    Id = q.Id,
                    Text = q.Text,
                    ImageUrl = q.ImageUrl,
                    Type = q.Type,
                    Points = q.Points,
                    AllowMathInput = q.AllowMathInput
                }).ToList()
            }).ToListAsync();
    }

    public async Task<ExamDto?> GetExamByIdAsync(int id, bool includeAnswers = false)
    {
        var exam = await _context.Exams
            .Include(e => e.Questions)
            .ThenInclude(q => q.Options)
            .FirstOrDefaultAsync(e => e.Id == id);

        if (exam == null) return null;

        return new ExamDto
        {
            Id = exam.Id,
            Title = exam.Title,
            Duration = exam.Duration,
            Questions = exam.Questions.Select(q => new QuestionDto
            {
                Id = q.Id,
                Text = q.Text,
                ImageUrl = q.ImageUrl,
                Type = q.Type,
                Points = q.Points,
                AllowMathInput = q.AllowMathInput,
                CorrectAnswer = includeAnswers ? q.CorrectAnswer : null,
                Options = q.Options.Select(o => new OptionDto
                {
                    Id = o.Id,
                    Text = o.Text,
                    ImageUrl = o.ImageUrl,
                    IsCorrect = includeAnswers ? o.IsCorrect : false
                }).ToList()
            }).ToList()
        };
    }

    public async Task<bool> CanStudentAccessExamAsync(int examId, int studentId)
    {
        var exam = await _context.Exams
            .Include(e => e.ExamGroups)
            .ThenInclude(eg => eg.Group!)
            .ThenInclude(g => g.StudentGroups)
            .FirstOrDefaultAsync(e => e.Id == examId);

        if (exam == null) return false;
        if (exam.IsPublic) return true;

        return exam.ExamGroups.Any(eg => eg.Group!.StudentGroups.Any(sg => sg.StudentId == studentId));
    }

    public async Task<Exam> CreateExamAsync(ExamDto dto, int teacherId)
    {
        var exam = new Exam
        {
            Title = dto.Title,
            Duration = dto.Duration,
            CreatedById = teacherId,
            Questions = dto.Questions.Select(q => new Question
            {
                Text = q.Text,
                ImageUrl = q.ImageUrl,
                Type = q.Type,
                Points = q.Points,
                AllowMathInput = q.AllowMathInput,
                CorrectAnswer = q.CorrectAnswer,
                Options = q.Options.Select(o => new Option
                {
                    Text = o.Text,
                    ImageUrl = o.ImageUrl,
                    IsCorrect = o.IsCorrect
                }).ToList()
            }).ToList()
        };

        _context.Exams.Add(exam);
        await _context.SaveChangesAsync();
        return exam;
    }

    public async Task<Exam> UpdateExamAsync(int id, ExamDto dto)
    {
        var exam = await _context.Exams
            .Include(e => e.Questions)
            .ThenInclude(q => q.Options)
            .FirstOrDefaultAsync(e => e.Id == id);

        if (exam == null) throw new Exception("Exam not found");

        // Check if anyone took the exam. Changing questions now will break things.
        var hasSubmissions = await _context.Submissions.AnyAsync(s => s.ExamId == id);
        
        exam.Title = dto.Title;
        exam.Duration = dto.Duration;

        if (!hasSubmissions)
        {
            // If no one took the exam, we can re-create the questions.
            _context.Questions.RemoveRange(exam.Questions);
            exam.Questions = dto.Questions.Select(q => new Question
            {
                Text = q.Text,
                ImageUrl = q.ImageUrl,
                Type = q.Type,
                Points = q.Points,
                AllowMathInput = q.AllowMathInput,
                CorrectAnswer = q.CorrectAnswer,
                Options = q.Options.Select(o => new Option
                {
                    Text = o.Text,
                    ImageUrl = o.ImageUrl,
                    IsCorrect = o.IsCorrect
                }).ToList()
            }).ToList();
        }

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException ex)
        {
            var innerMessage = ex.InnerException?.Message ?? ex.Message;
            throw new Exception($"Database update failed: {innerMessage}. Ensure all relationships are valid and no constraints are violated.");
        }
        
        return exam;
    }

    public async Task DeleteExamAsync(int id)
    {
        var exam = await _context.Exams
            .Include(e => e.ExamGroups)
            .FirstOrDefaultAsync(e => e.Id == id);
        if (exam == null) return;

        var hasSubmissions = await _context.Submissions.AnyAsync(s => s.ExamId == id);
        if (hasSubmissions)
        {
            throw new Exception("Cannot delete exam because it already has student submissions. Consider unassigning it from groups instead.");
        }

        try
        {
            if (exam.ExamGroups.Any())
            {
                _context.ExamGroups.RemoveRange(exam.ExamGroups);
            }
            _context.Exams.Remove(exam);
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException ex)
        {
            var innerMessage = ex.InnerException?.Message ?? ex.Message;
            throw new Exception($"Failed to delete exam: {innerMessage}");
        }
    }
}
