using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartExam.Application.DTOs;
using SmartExam.Application.Services;
using System.Security.Claims;

namespace SmartExam.Api.Controllers;

[ApiController]
[Route("api/groups")]
[Authorize(Roles = "Teacher,Admin")]
public class GroupController : ControllerBase
{
    private readonly GroupService _groupService;

    public GroupController(GroupService groupService)
    {
        _groupService = groupService;
    }

    [HttpPost]
    [Authorize(Roles = "Teacher")]
    public async Task<IActionResult> CreateGroup([FromBody] CreateGroupRequest request)
    {
        var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (string.IsNullOrEmpty(userIdStr)) return Unauthorized();
        
        var userId = int.Parse(userIdStr);
        var group = await _groupService.CreateGroupAsync(request, userId);
        return CreatedAtAction(nameof(GetGroup), new { id = group.Id }, group);
    }

    [HttpGet]
    public async Task<IActionResult> GetTeacherGroups()
    {
        var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        var isAdmin = User.IsInRole("Admin");
        
        var groups = isAdmin 
            ? await _groupService.GetAllGroupsAsync() 
            : await _groupService.GetTeacherGroupsAsync(userId);
            
        return Ok(groups);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteGroup(int id)
    {
        var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        var isAdmin = User.IsInRole("Admin");
        try
        {
            var success = await _groupService.DeleteGroupAsync(id, userId, isAdmin);
            if (!success) return NotFound(new { message = "Group not found" });
            return Ok(new { message = "Group deleted successfully" });
        }
        catch (UnauthorizedAccessException)
        {
            return Forbid();
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpDelete("{groupId}/students/{studentId}")]
    public async Task<IActionResult> RemoveStudent(int groupId, int studentId)
    {
        var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        var isAdmin = User.IsInRole("Admin");
        try
        {
            await _groupService.RemoveStudentFromGroupAsync(groupId, studentId, userId, isAdmin);
            return Ok(new { message = "Student removed from group" });
        }
        catch (UnauthorizedAccessException)
        {
            return Forbid();
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("{id}", Name = "GetGroup")]
    public async Task<IActionResult> GetGroup(int id)
    {
        var group = await _groupService.GetGroupByIdAsync(id);
        if (group == null) return NotFound();
        return Ok(group);
    }

    [HttpPost("{id}/students")]
    public async Task<IActionResult> AddStudents(int id, [FromBody] AddStudentsRequest request)
    {
        var success = await _groupService.AddStudentsToGroupAsync(id, request.StudentIds);
        if (!success) return NotFound();
        return Ok(new { message = "Students added successfully" });
    }

    [HttpGet("{id}/students")]
    public async Task<IActionResult> GetGroupMembers(int id)
    {
        var members = await _groupService.GetGroupMembersAsync(id);
        return Ok(members);
    }

    [HttpPost("{id}/assign-exam")]
    public async Task<IActionResult> AssignExam(int id, [FromBody] AssignExamRequest request)
    {
        var success = await _groupService.AssignExamToGroupAsync(id, request.ExamId);
        if (!success) return BadRequest(new { message = "Failed to assign exam" });
        return Ok(new { message = "Exam assigned successfully" });
    }

    [HttpGet("{id}/exams")]
    public async Task<IActionResult> GetGroupExams(int id)
    {
        var exams = await _groupService.GetGroupExamsAsync(id);
        return Ok(exams);
    }

    [HttpGet("/api/students/{studentId}/groups")]
    public async Task<IActionResult> GetStudentGroups(int studentId)
    {
        var groups = await _groupService.GetStudentGroupsAsync(studentId);
        return Ok(groups);
    }
}
