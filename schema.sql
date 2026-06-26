-- =========================================================
--  Base de datos: concesionario
--  Sistema de Reservas de Test Drive
-- =========================================================

CREATE DATABASE IF NOT EXISTS concesionario
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE concesionario;

-- ---------------------------------------------------------
-- Tabla: vehiculos
-- ---------------------------------------------------------
DROP TABLE IF EXISTS reservas;
DROP TABLE IF EXISTS vehiculos;
DROP TABLE IF EXISTS asesores;

CREATE TABLE vehiculos (
    id      INT AUTO_INCREMENT PRIMARY KEY,
    modelo  VARCHAR(100) NOT NULL,
    patente VARCHAR(20)  NOT NULL UNIQUE
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- Tabla: asesores
-- ---------------------------------------------------------
CREATE TABLE asesores (
    id      INT AUTO_INCREMENT PRIMARY KEY,
    nombre  VARCHAR(100) NOT NULL,
    estado  ENUM('activo', 'inactivo') NOT NULL DEFAULT 'activo'
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- Tabla: reservas
-- ---------------------------------------------------------
CREATE TABLE reservas (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    nombre_cliente  VARCHAR(150) NOT NULL,
    dni_cliente     VARCHAR(20)  NOT NULL,
    vehiculo_id     INT NOT NULL,
    asesor_id       INT NOT NULL,
    fecha           DATE NOT NULL,
    hora            TIME NOT NULL,
    numero_turno    VARCHAR(50) NOT NULL UNIQUE,
    estado          ENUM('confirmada', 'cancelada') NOT NULL DEFAULT 'confirmada',
    creado_en       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_reserva_vehiculo FOREIGN KEY (vehiculo_id) REFERENCES vehiculos(id),
    CONSTRAINT fk_reserva_asesor   FOREIGN KEY (asesor_id)   REFERENCES asesores(id),
    INDEX idx_vehiculo_fecha_hora (vehiculo_id, fecha, hora),
    INDEX idx_asesor_fecha_hora   (asesor_id, fecha, hora)
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- Datos de prueba
-- ---------------------------------------------------------
INSERT INTO vehiculos (modelo, patente) VALUES
('Toyota Corolla Cross', 'AB123CD'),
('Volkswagen T-Cross',   'AC456EF'),
('Chevrolet Tracker',    'AD789GH'),
('Ford Territory',       'AE012IJ'),
('Fiat Pulse',           'AF345KL');

INSERT INTO asesores (nombre, estado) VALUES
('Martina Gómez',    'activo'),
('Lucas Fernández',  'activo'),
('Carolina Pérez',   'activo'),
('Diego Sánchez',    'inactivo');
