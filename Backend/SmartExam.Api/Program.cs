using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
// using Microsoft.OpenApi.Models;
using SmartExam.Application.Interfaces;
using SmartExam.Application.Services;
using SmartExam.Infrastructure.Data;
using System.Text;

var builder = WebApplication.CreateBuilder(args);


builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
/*
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "SmartExam.Api", Version = "v1" });
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "JWT Authorization header using the Bearer scheme.",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.Http
        Scheme = "bearer"
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            new string[] { }
        }
    });
});
*/

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection") ?? "Server=localhost;Database=SmartExamDb;Trusted_Connection=True;MultipleActiveResultSets=true;TrustServerCertificate=True",
        b => b.MigrationsAssembly("SmartExam.Infrastructure")));

builder.Services.AddScoped<IAppDbContext>(provider => provider.GetRequiredService<AppDbContext>());


builder.Services.AddSingleton<MathExpressionService>();
builder.Services.AddScoped<AuthService>();
builder.Services.AddScoped<UserService>();
builder.Services.AddScoped<ExamService>();
builder.Services.AddScoped<SubmissionService>();
builder.Services.AddScoped<GroupService>();


var key = Encoding.ASCII.GetBytes(builder.Configuration["Jwt:Key"] ?? "super_secret_key_that_needs_to_be_long_enough_for_hmac_sha256");
builder.Services.AddAuthentication(x =>
{
    x.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    x.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(x =>
{
    x.RequireHttpsMetadata = false;
    x.SaveToken = true;
    x.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(key),
        ValidateIssuer = false,
        ValidateAudience = false
    };
});


builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll",
        builder => builder.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader());
});

var app = builder.Build();



//if (app.Environment.IsDevelopment())
//{
//    app.UseSwagger();
//    app.UseSwaggerUI();
//}


app.UseCors("AllowAll");

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();


using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.Migrate();
    

    if (!db.Users.Any())
    {
        db.Users.AddRange(
            new SmartExam.Domain.Entities.User { FullName = "Admin User", Email = "admin@exam.com", Role = SmartExam.Domain.Enums.Role.Admin, PasswordHash = BCrypt.Net.BCrypt.HashPassword("admin123") },
            new SmartExam.Domain.Entities.User { FullName = "Teacher User", Email = "teacher@exam.com", Role = SmartExam.Domain.Enums.Role.Teacher, PasswordHash = BCrypt.Net.BCrypt.HashPassword("teacher123") },
            new SmartExam.Domain.Entities.User { FullName = "Student User", Email = "student@exam.com", Role = SmartExam.Domain.Enums.Role.Student, PasswordHash = BCrypt.Net.BCrypt.HashPassword("student123") }
        );
        db.SaveChanges();
    }
}

app.Run();
