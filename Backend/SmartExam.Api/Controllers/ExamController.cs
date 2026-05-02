using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartExam.Application.DTOs;
using SmartExam.Application.Services;
using System.Security.Claims;

namespace SmartExam.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ExamController : ControllerBase
{
    private readonly ExamService _examService;

    public ExamController(ExamService examService)
    {
        _examService = examService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        int userId = string.IsNullOrEmpty(userIdStr) ? 0 : int.Parse(userIdStr);

        var exams = await _examService.GetAllExamsAsync(userId, role);
        return Ok(exams);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        bool isTeacherOrAdmin = role == "Teacher" || role == "Admin";
        
        var exam = await _examService.GetExamByIdAsync(id, includeAnswers: isTeacherOrAdmin);
        if (exam == null) return NotFound();

        if (role == "Student")
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
            bool canAccess = await _examService.CanStudentAccessExamAsync(id, userId);
            if (!canAccess) return Forbid();
        }

        return Ok(exam);
    }

    [HttpPost]
    [Authorize(Roles = "Teacher,Admin")]
    public async Task<IActionResult> Create(ExamDto dto)
    {
        var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        var exam = await _examService.CreateExamAsync(dto, userId);
        return CreatedAtAction(nameof(GetById), new { id = exam.Id }, new { id = exam.Id });
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Teacher,Admin")]
    public async Task<IActionResult> Update(int id, ExamDto dto)
    {
        try
        {
            var exam = await _examService.UpdateExamAsync(id, dto);
            return Ok(new { id = exam.Id });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        try
        {
            await _examService.DeleteExamAsync(id);
            return NoContent();
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
