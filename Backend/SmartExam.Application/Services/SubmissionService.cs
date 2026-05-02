using Microsoft.EntityFrameworkCore;
using SmartExam.Application.DTOs;
using SmartExam.Application.Interfaces;
using SmartExam.Domain.Entities;
using SmartExam.Domain.Enums;

namespace SmartExam.Application.Services;

public class SubmissionService
{
    private readonly IAppDbContext _context;
    private readonly MathExpressionService _mathService;

    public SubmissionService(IAppDbContext context, MathExpressionService mathService)
    {
        _context = context;
        _mathService = mathService;
    }

    public async Task<int> StartExamAsync(int studentId, int examId)
    {
        if (await _context.Submissions.AnyAsync(s => s.UserId == studentId && s.ExamId == examId))
            throw new Exception("You have already taken or started this exam.");

        var submission = new Submission
        {
            UserId = studentId,
            ExamId = examId,
            StartedAt = DateTime.UtcNow
        };

        _context.Submissions.Add(submission);
        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException ex)
        {
            var innerMessage = ex.InnerException?.Message ?? ex.Message;
            throw new Exception($"Failed to start exam: {innerMessage}");
        }
        return submission.Id;
    }

    public async Task SubmitExamAsync(int submissionId, int studentId, SubmissionDto dto)
    {
        var submission = await _context.Submissions
            .Include(s => s.Exam)
            .Include(s => s.Answers)
            .FirstOrDefaultAsync(s => s.Id == submissionId && s.UserId == studentId);

        if (submission == null || submission.SubmittedAt != null)
            throw new Exception("Invalid submission or already submitted.");

        var questions = await _context.Questions
            .Include(q => q.Options)
            .Where(q => q.ExamId == submission.ExamId)
            .ToListAsync();

        int totalScore = 0;

        foreach (var answerDto in dto.Answers)
        {
            var question = questions.FirstOrDefault(q => q.Id == answerDto.QuestionId);
            if (question == null) continue;

            var answer = new Answer
            {
                SubmissionId = submissionId,
                QuestionId = question.Id,
                SelectedOptionId = answerDto.SelectedOptionId,
                TextAnswer = answerDto.TextAnswer
            };

            // Auto-grade logic
            if (question.Type == QuestionType.MCQ && answerDto.SelectedOptionId.HasValue)
            {
                var option = question.Options.FirstOrDefault(o => o.Id == answerDto.SelectedOptionId);
                if (option != null && option.IsCorrect)
                {
                    answer.ScoreAwarded = question.Points;
                    totalScore += question.Points;
                }
                else
                {
                    answer.ScoreAwarded = 0;
                }
            }
            else if (question.Type == QuestionType.ShortAnswer && !string.IsNullOrWhiteSpace(answerDto.TextAnswer))
            {
                bool isCorrect = false;
                if (question.AllowMathInput && !string.IsNullOrEmpty(question.CorrectAnswer))
                {
                    isCorrect = _mathService.IsEqual(question.CorrectAnswer, answerDto.TextAnswer);
                }
                else if (!string.IsNullOrEmpty(question.CorrectAnswer))
                {
                    isCorrect = string.Equals(question.CorrectAnswer.Trim(), answerDto.TextAnswer.Trim(), StringComparison.OrdinalIgnoreCase);
                }

                if (isCorrect)
                {
                    answer.ScoreAwarded = question.Points;
                    totalScore += question.Points;
                }
                else
                {
                    answer.ScoreAwarded = 0;
                }
            }

            _context.Answers.Add(answer);
        }

        submission.SubmittedAt = DateTime.UtcNow;
        submission.Score = totalScore;
        
        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException ex)
        {
            var innerMessage = ex.InnerException?.Message ?? ex.Message;
            throw new Exception($"Failed to submit exam: {innerMessage}");
        }
    }

    public async Task<List<Submission>> GetSubmissionsForExamAsync(int examId)
    {
        return await _context.Submissions
            .Include(s => s.User)
            .Where(s => s.ExamId == examId)
            .ToListAsync();
    }
    
    public async Task<List<Submission>> GetStudentSubmissionsAsync(int studentId)
    {
        return await _context.Submissions
            .Include(s => s.Exam)
            .Where(s => s.UserId == studentId && s.SubmittedAt != null)
            .ToListAsync();
    }

    public async Task<Submission?> GetSubmissionDetailsAsync(int submissionId)
    {
        return await _context.Submissions
            .Include(s => s.Exam)
            .Include(s => s.Answers)
                .ThenInclude(a => a.Question)
                    .ThenInclude(q => q.Options)
            .FirstOrDefaultAsync(s => s.Id == submissionId);
    }

    public async Task GradeEssayAsync(int answerId, int scoreAwarded)
    {
        var answer = await _context.Answers
            .Include(a => a.Submission)
            .FirstOrDefaultAsync(a => a.Id == answerId);

        if (answer == null) throw new Exception("Answer not found.");

        answer.ScoreAwarded = scoreAwarded;
        
        // Recalculate total score
        var submission = answer.Submission;
        if (submission != null)
        {
            var allAnswers = await _context.Answers.Where(a => a.SubmissionId == submission.Id).ToListAsync();
            submission.Score = allAnswers.Sum(a => a.ScoreAwarded ?? 0);
        }

        await _context.SaveChangesAsync();
    }
}
