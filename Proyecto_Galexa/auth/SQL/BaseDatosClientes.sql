IF OBJECT_ID(N'dbo.Roles', N'U') IS NULL
CREATE TABLE Roles (
    IdRol INT IDENTITY(1,1) PRIMARY KEY,
    NombreRol NVARCHAR(30) NOT NULL UNIQUE -- 'cliente' | 'trabajador' | 'admin'
);

IF NOT EXISTS (SELECT 1 FROM Roles WHERE NombreRol = 'cliente')
    INSERT INTO Roles (NombreRol) VALUES ('cliente');
IF NOT EXISTS (SELECT 1 FROM Roles WHERE NombreRol = 'admin')
    INSERT INTO Roles (NombreRol) VALUES ('admin');
IF NOT EXISTS (SELECT 1 FROM Roles WHERE NombreRol = 'trabajador')
    INSERT INTO Roles (NombreRol) VALUES ('trabajador');

IF NOT EXISTS (
    SELECT 1
    FROM sys.check_constraints
    WHERE name = 'CK_Roles_NombreRol_Valido'
      AND parent_object_id = OBJECT_ID('dbo.Roles')
)
    ALTER TABLE dbo.Roles
    ADD CONSTRAINT CK_Roles_NombreRol_Valido
    CHECK (NombreRol IN ('cliente', 'trabajador', 'admin'));

IF OBJECT_ID(N'dbo.Usuarios', N'U') IS NULL
CREATE TABLE Usuarios (
    IdUsuario INT IDENTITY(1,1) PRIMARY KEY,
    NombreCompleto NVARCHAR(120) NOT NULL,
    Correo NVARCHAR(150) NOT NULL UNIQUE,
    PasswordHash NVARCHAR(255) NOT NULL,
    IdRol INT NOT NULL FOREIGN KEY REFERENCES Roles(IdRol),
    Activo BIT NOT NULL DEFAULT 1,
    FechaCreacion DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Usuarios_Correo' AND object_id = OBJECT_ID('dbo.Usuarios'))
    CREATE INDEX IX_Usuarios_Correo ON Usuarios(Correo);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Usuarios_IdRol' AND object_id = OBJECT_ID('dbo.Usuarios'))
    CREATE INDEX IX_Usuarios_IdRol ON Usuarios(IdRol);