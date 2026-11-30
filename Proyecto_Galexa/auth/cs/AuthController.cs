using System.Data;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.IdentityModel.Tokens;

namespace GalexaApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IConfiguration _config;

    public AuthController(IConfiguration config)
    {
        _config = config;
    }

    public record RegistroDto(string Nombre, string Correo, string Password);
    public record LoginDto(string Correo, string Password, string TipoAcceso);

    [HttpPost("registro")]
    public IActionResult Registro([FromBody] RegistroDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Nombre) ||
            string.IsNullOrWhiteSpace(dto.Correo) ||
            string.IsNullOrWhiteSpace(dto.Password) ||
            dto.Password.Length < 8)
        {
            return BadRequest(new { mensaje = "Completa todos los campos (contraseña mínima de 8 caracteres)." });
        }

        var connStr = _config.GetConnectionString("DefaultConnection");
        if (string.IsNullOrWhiteSpace(connStr))
        {
            return StatusCode(500, new { mensaje = "La conexión con la base de datos no está configurada." });
        }
        var passwordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password);

        using var conn = new SqlConnection(connStr);
        conn.Open();

        // Verificar si el correo ya existe
        using (var checkCmd = new SqlCommand("SELECT COUNT(1) FROM Usuarios WHERE Correo = @Correo", conn))
        {
            checkCmd.Parameters.Add("@Correo", SqlDbType.NVarChar, 150).Value = dto.Correo.Trim().ToLower();
            int existe = (int)checkCmd.ExecuteScalar();
            if (existe > 0)
            {
                return Conflict(new { mensaje = "Ese correo electrónico ya está registrado." });
            }
        }

        // Siempre se registra como 'cliente' (IdRol = 1 según tabla Roles)
        const string insertSql = @"
            INSERT INTO Usuarios (NombreCompleto, Correo, PasswordHash, IdRol)
            SELECT @Nombre, @Correo, @PasswordHash, IdRol
            FROM Roles WHERE NombreRol = 'cliente';";

        using var insertCmd = new SqlCommand(insertSql, conn);
        insertCmd.Parameters.Add("@Nombre", SqlDbType.NVarChar, 120).Value = dto.Nombre.Trim();
        insertCmd.Parameters.Add("@Correo", SqlDbType.NVarChar, 150).Value = dto.Correo.Trim().ToLower();
        insertCmd.Parameters.Add("@PasswordHash", SqlDbType.NVarChar, 255).Value = passwordHash;
        insertCmd.ExecuteNonQuery();

        return StatusCode(201, new { mensaje = "Usuario registrado correctamente." });
    }

    [HttpPost("login")]
    public IActionResult Login([FromBody] LoginDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Correo) ||
            string.IsNullOrWhiteSpace(dto.Password) ||
            string.IsNullOrWhiteSpace(dto.TipoAcceso))
        {
            return BadRequest(new { mensaje = "Ingresa tu correo, contraseña y tipo de cuenta." });
        }

        string tipoAcceso = dto.TipoAcceso.Trim().ToLowerInvariant();
        if (tipoAcceso is not ("cliente" or "admin" or "trabajador"))
        {
            return BadRequest(new { mensaje = "Selecciona un tipo de cuenta válido." });
        }

        var connStr = _config.GetConnectionString("DefaultConnection");
        if (string.IsNullOrWhiteSpace(connStr))
        {
            return StatusCode(500, new { mensaje = "La conexión con la base de datos no está configurada." });
        }

        using var conn = new SqlConnection(connStr);
        conn.Open();

        const string querySql = @"
            SELECT u.IdUsuario, u.NombreCompleto, u.Correo, u.PasswordHash, u.Activo, r.NombreRol
            FROM Usuarios u
            INNER JOIN Roles r ON u.IdRol = r.IdRol
            WHERE u.Correo = @Correo;";

        using var cmd = new SqlCommand(querySql, conn);
        cmd.Parameters.Add("@Correo", SqlDbType.NVarChar, 150).Value = dto.Correo.Trim().ToLower();

        using var reader = cmd.ExecuteReader();
        if (!reader.Read())
        {
            return Unauthorized(new { mensaje = "Credenciales inválidas." });
        }

        bool activo = reader.GetBoolean(reader.GetOrdinal("Activo"));
        if (!activo)
        {
            return Unauthorized(new { mensaje = "Esta cuenta se encuentra desactivada." });
        }

        string hashGuardado = reader.GetString(reader.GetOrdinal("PasswordHash"));
        if (!BCrypt.Net.BCrypt.Verify(dto.Password, hashGuardado))
        {
            return Unauthorized(new { mensaje = "Credenciales inválidas." });
        }

        int idUsuario = reader.GetInt32(reader.GetOrdinal("IdUsuario"));
        string nombre = reader.GetString(reader.GetOrdinal("NombreCompleto"));
        string correo = reader.GetString(reader.GetOrdinal("Correo"));
        string rol = reader.GetString(reader.GetOrdinal("NombreRol"));

        if (!rol.Equals(tipoAcceso, StringComparison.OrdinalIgnoreCase))
        {
            return Unauthorized(new { mensaje = "El correo o la contraseña no coinciden con el tipo de cuenta seleccionado." });
        }

        string token = GenerarJwt(idUsuario, nombre, correo, rol);

        Response.Cookies.Append("galexa_auth", token, new CookieOptions
        {
            HttpOnly = true,
            Secure = true,
            SameSite = SameSiteMode.Strict,
            Expires = DateTimeOffset.UtcNow.AddHours(8),
            IsEssential = true
        });

        var redirectUrl = rol.Equals("admin", StringComparison.OrdinalIgnoreCase)
            ? "../../admin/html/dashboard.html"
            : rol.Equals("trabajador", StringComparison.OrdinalIgnoreCase)
                ? "../../admin/html/control_ventas.html"
                : "../../public/html/galexa.html";

        return Ok(new
        {
            token,
            rol,
            nombre,
            redirectUrl
        });
    }

    [HttpPost("logout")]
    public IActionResult Logout()
    {
        Response.Cookies.Delete("galexa_auth");
        return Ok(new { mensaje = "Sesión cerrada correctamente." });
    }

    private string GenerarJwt(int idUsuario, string nombre, string correo, string rol)
    {
        var jwtKey = _config["Jwt:Key"] ?? "ClaveSecretaSuperLargaDeEjemploCambiala123456";
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, idUsuario.ToString()),
            new Claim(ClaimTypes.Name, nombre),
            new Claim(ClaimTypes.Email, correo),
            new Claim(ClaimTypes.Role, rol)
        };

        var token = new JwtSecurityToken(
            issuer: _config["Jwt:Issuer"] ?? "GalexaApi",
            audience: _config["Jwt:Audience"] ?? "GalexaWeb",
            claims: claims,
            expires: DateTime.UtcNow.AddHours(8),
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}