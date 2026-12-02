using Microsoft.Extensions.FileProviders;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;

var contentRootPath = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "..", "..", "..", ".."));
var builder = WebApplication.CreateBuilder(new WebApplicationOptions
{
    Args = args,
    ContentRootPath = contentRootPath
});
builder.Configuration.AddJsonFile(
    Path.Combine(contentRootPath, "Properties", "appsettings.json"),
    optional: true,
    reloadOnChange: true);
builder.Configuration.AddJsonFile(
    Path.Combine(contentRootPath, "Properties", $"appsettings.{builder.Environment.EnvironmentName}.json"),
    optional: true,
    reloadOnChange: true);

builder.Services.AddControllers();
builder.Services.AddCors(options =>
{
    options.AddPolicy("GalexaWeb", policy =>
        policy.WithOrigins("https://localhost:7001", "http://localhost:5262")
            .AllowAnyHeader()
            .AllowAnyMethod());
});

var app = builder.Build();

app.UseHttpsRedirection();
app.UseCors("GalexaWeb");
var galexaFiles = new PhysicalFileProvider(builder.Environment.ContentRootPath);
var galexaImages = new PhysicalFileProvider(
    Path.GetFullPath(Path.Combine(builder.Environment.ContentRootPath, "..", "Imagenes")));
app.Use(async (context, next) =>
{
    var path = context.Request.Path.Value ?? "";
    if (path.StartsWith("/admin/html/", StringComparison.OrdinalIgnoreCase))
    {
        string? role = null;
        if (context.Request.Cookies.TryGetValue("galexa_auth", out var token))
        {
            try
            {
                var jwtKey = builder.Configuration["Jwt:Key"] ?? "";
                var validationParameters = new TokenValidationParameters
                {
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
                    ValidateIssuer = true,
                    ValidIssuer = builder.Configuration["Jwt:Issuer"] ?? "GalexaApi",
                    ValidateAudience = true,
                    ValidAudience = builder.Configuration["Jwt:Audience"] ?? "GalexaWeb",
                    ValidateLifetime = true,
                    ClockSkew = TimeSpan.Zero
                };
                var principal = new JwtSecurityTokenHandler().ValidateToken(token, validationParameters, out _);
                role = principal.FindFirst(ClaimTypes.Role)?.Value;
            }
            catch (SecurityTokenException)
            {
                role = null;
            }
        }

        var isInternal = role is "admin" or "trabajador";
        var isAdmin = role is "admin";
        var allowed =
            (path.EndsWith("/dashboard.html", StringComparison.OrdinalIgnoreCase) && isAdmin) ||
            (path.EndsWith("/control_ventas.html", StringComparison.OrdinalIgnoreCase) && isInternal) ||
            (path.EndsWith("/gestion_productos.html", StringComparison.OrdinalIgnoreCase) && isAdmin);

        if (!allowed)
        {
            if (role == "cliente")
            {
                context.Response.Redirect("/public/html/galexa.html");
            }
            else if (role == "trabajador")
            {
                context.Response.Redirect("/admin/html/control_ventas.html");
            }
            else
            {
                context.Response.Redirect("/auth/html/inicioSesion.html");
            }
            return;
        }
    }

    await next();
});
app.UseDefaultFiles(new DefaultFilesOptions
{
    FileProvider = galexaFiles,
    RequestPath = ""
});
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = galexaFiles,
    RequestPath = ""
});
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = galexaImages,
    RequestPath = "/Imagenes"
});
app.UseAuthorization();
app.MapControllers();

app.Run();
