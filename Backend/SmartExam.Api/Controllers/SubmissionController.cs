using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartExam.Application.DTOs;
using SmartExam.Application.Services;
using System.Security.Claims;

namespace SmartExam.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class SubmissionController : ControllerBase
{
    private readonly SubmissionService _submissionService;

    public SubmissionController(SubmissionService submissionService)
    {
        _submissionService = submissionService;
    }

    [HttpPost("start/{examId}")]
    [Authorize(Roles = "Student")]
    public async Task<IActionResult> StartExam(int examId)
    {
        try
        {
            var studentId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
            var submissionId = await _submissionService.StartExamAsync(studentId, examId);
            return Ok(new { submissionId });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("submit/{submissionId}")]
    [Authorize(Roles = "Student")]
    public async Task<IActionResult> SubmitExam(int submissionId, SubmissionDto dto)
    {
        try
        {
            var studentId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
            await _submissionService.SubmitExamAsync(submissionId, studentId, dto);
            return Ok();
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("exam/{examId}")]
    [Authorize(Roles = "Teacher,Admin")]
    public async Task<IActionResult> GetSubmissionsForExam(int examId)
    {
        var submissions = await _submissionService.GetSubmissionsForExamAsync(examId);
        return Ok(submissions.Select(s => new { s.Id, s.UserId, UserFullName = s.User?.FullName, s.StartedAt, s.SubmittedAt, s.Score }));
    }
    
    [HttpGet("student")]
    [Authorize(Roles = "Student")]
    public async Task<IActionResult> GetStudentSubmissions()
    {
        var studentId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        var submissions = await _submissionService.GetStudentSubmissionsAsync(studentId);
        return Ok(submissions.Select(s => new { s.Id, ExamTitle = s.Exam?.Title, s.StartedAt, s.SubmittedAt, s.Score }));
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetSubmissionDetails(int id)
    {
        var submission = await _submissionService.GetSubmissionDetailsAsync(id);
        if (submission == null) return NotFound();

        // Security check: Student can only see own submission
        var studentId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        if (role == "Student" && submission.UserId != studentId) return Forbid();

        return Ok(new 
        {
            submission.Id,
            submission.ExamId,
            ExamTitle = submission.Exam?.Title,
            submission.StartedAt,
            submission.SubmittedAt,
            submission.Score,
            Answers = submission.Answers.Select(a => new 
            {
                a.Id,
                a.QuestionId,
                QuestionText = a.Question?.Text,
                QuestionType = a.Question?.Type.ToString(),
                a.SelectedOptionId,
                a.TextAnswer,
                a.ScoreAwarded,
                MaxPoints = a.Question?.Points
            })
        });
    }

    [HttpPost("grade")]
    [Authorize(Roles = "Teacher,Admin")]
    public async Task<IActionResult> GradeEssay(GradeEssayRequest request)
    {
        try
        {
            await _submissionService.GradeEssayAsync(request.AnswerId, request.ScoreAwarded);
            return Ok();
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
