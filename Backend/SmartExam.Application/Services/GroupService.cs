using Microsoft.EntityFrameworkCore;
using SmartExam.Application.DTOs;
using SmartExam.Application.Interfaces;
using SmartExam.Domain.Entities;
using SmartExam.Domain.Enums;

namespace SmartExam.Application.Services;

public class GroupService
{
    private readonly IAppDbContext _context;

    public GroupService(IAppDbContext context)
    {
        _context = context;
    }

    public async Task<GroupDto> CreateGroupAsync(CreateGroupRequest request, int teacherId)
    {
        var group = new Group
        {
            Name = request.Name,
            TeacherId = teacherId
        };

        _context.Groups.Add(group);
        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException ex)
        {
            var innerMessage = ex.InnerException?.Message ?? ex.Message;
            throw new Exception($"Failed to create group: {innerMessage}");
        }

        return new GroupDto
        {
            Id = group.Id,
            Name = group.Name,
            TeacherId = group.TeacherId,
            StudentCount = 0,
            ExamCount = 0
        };
    }

    public async Task<List<GroupDto>> GetTeacherGroupsAsync(int teacherId)
    {
        return await _context.Groups
            .Include(g => g.StudentGroups)
            .Include(g => g.ExamGroups)
                .ThenInclude(eg => eg.Exam)
            .Where(g => g.TeacherId == teacherId)
            .Select(g => new GroupDto
            {
                Id = g.Id,
                Name = g.Name,
                TeacherId = g.TeacherId,
                StudentCount = g.StudentGroups.Count,
                ExamCount = g.ExamGroups.Count,
                AssignedExams = g.ExamGroups.Select(eg => new NamedIdDto { Id = eg.ExamId, Name = eg.Exam != null ? eg.Exam.Title : "Unknown" }).ToList()
            })
            .ToListAsync();
    }

    public async Task<GroupDto?> GetGroupByIdAsync(int id)
    {
        return await _context.Groups
            .Include(g => g.StudentGroups)
            .Include(g => g.ExamGroups)
                .ThenInclude(eg => eg.Exam)
            .Where(g => g.Id == id)
            .Select(g => new GroupDto
            {
                Id = g.Id,
                Name = g.Name,
                TeacherId = g.TeacherId,
                StudentCount = g.StudentGroups.Count,
                ExamCount = g.ExamGroups.Count,
                AssignedExams = g.ExamGroups.Select(eg => new NamedIdDto { Id = eg.ExamId, Name = eg.Exam != null ? eg.Exam.Title : "Unknown" }).ToList()
            })
            .FirstOrDefaultAsync();
    }

    public async Task<bool> AddStudentsToGroupAsync(int groupId, List<int> studentIds)
    {
        var group = await _context.Groups
            .Include(g => g.StudentGroups)
            .FirstOrDefaultAsync(g => g.Id == groupId);

        if (group == null) return false;

        var existingStudentIds = group.StudentGroups.Select(sg => sg.StudentId).ToHashSet();

        foreach (var studentId in studentIds)
        {
            if (!existingStudentIds.Contains(studentId))
            {
                group.StudentGroups.Add(new StudentGroup { GroupId = groupId, StudentId = studentId });
            }
        }

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException ex)
        {
            var innerMessage = ex.InnerException?.Message ?? ex.Message;
            throw new Exception($"Failed to add students to group: {innerMessage}");
        }
        return true;
    }

    public async Task<List<UserDto>> GetGroupMembersAsync(int groupId)
    {
        return await _context.StudentGroups
            .Where(sg => sg.GroupId == groupId)
            .Select(sg => new UserDto
            {
                Id = sg.Student!.Id,
                FullName = sg.Student.FullName,
                Email = sg.Student.Email,
                Role = sg.Student.Role
            })
            .ToListAsync();
    }

    public async Task<bool> AssignExamToGroupAsync(int groupId, int examId)
    {
        var group = await _context.Groups.FindAsync(groupId);
        if (group == null) return false;

        var exam = await _context.Exams
            .Include(e => e.ExamGroups)
            .FirstOrDefaultAsync(e => e.Id == examId);
        
        if (exam == null) return false;

        if (!exam.ExamGroups.Any(eg => eg.GroupId == groupId))
        {
            exam.ExamGroups.Add(new ExamGroup { GroupId = groupId, ExamId = examId });
            // If it's explicitly assigned to a group, it might not be public anymore
            exam.IsPublic = false; 
            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateException ex)
            {
                var innerMessage = ex.InnerException?.Message ?? ex.Message;
                throw new Exception($"Failed to assign exam to group: {innerMessage}");
            }
        }

        return true;
    }
    public async Task<bool> DeleteGroupAsync(int groupId, int userId, bool isAdmin)
    {
        var group = await _context.Groups.FindAsync(groupId);
        if (group == null) return false;

        if (!isAdmin && group.TeacherId != userId)
            throw new UnauthorizedAccessException("You can only delete your own groups.");

        _context.Groups.Remove(group);
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> RemoveStudentFromGroupAsync(int groupId, int studentId, int userId, bool isAdmin)
    {
        var group = await _context.Groups
            .Include(g => g.StudentGroups)
            .FirstOrDefaultAsync(g => g.Id == groupId);

        if (group == null) throw new Exception("Group not found.");

        if (!isAdmin && group.TeacherId != userId)
            throw new UnauthorizedAccessException("You can only manage your own groups.");

        var studentGroup = group.StudentGroups.FirstOrDefault(sg => sg.StudentId == studentId);
        if (studentGroup == null) throw new Exception("Student is not in this group.");
        
        _context.StudentGroups.Remove(studentGroup);
        await _context.SaveChangesAsync();

        return true;
    }

    public async Task<List<GroupDto>> GetAllGroupsAsync()
    {
        return await _context.Groups
            .Include(g => g.StudentGroups)
            .Include(g => g.ExamGroups)
                .ThenInclude(eg => eg.Exam)
            .Select(g => new GroupDto
            {
                Id = g.Id,
                Name = g.Name,
                TeacherId = g.TeacherId,
                StudentCount = g.StudentGroups.Count,
                ExamCount = g.ExamGroups.Count,
                AssignedExams = g.ExamGroups.Select(eg => new NamedIdDto { Id = eg.ExamId, Name = eg.Exam != null ? eg.Exam.Title : "Unknown" }).ToList()
            })
            .ToListAsync();
    }

    public async Task<List<NamedIdDto>> GetGroupExamsAsync(int groupId)
    {
        return await _context.ExamGroups
            .Include(eg => eg.Exam)
            .Where(eg => eg.GroupId == groupId)
            .Select(eg => new NamedIdDto
            {
                Id = eg.ExamId,
                Name = eg.Exam != null ? eg.Exam.Title : "Unknown Exam"
            })
            .ToListAsync();
    }

    public async Task<List<NamedIdDto>> GetStudentGroupsAsync(int studentId)
    {
        return await _context.StudentGroups
            .Include(sg => sg.Group)
            .Where(sg => sg.StudentId == studentId)
            .Select(sg => new NamedIdDto
            {
                Id = sg.GroupId,
                Name = sg.Group != null ? sg.Group.Name : "Unknown Group"
            })
            .ToListAsync();
    }
}
