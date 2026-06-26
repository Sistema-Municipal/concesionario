<?php
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'POST') {

    // -----------------------------------------------------
    // 1. Captura y sanitización de campos
    // -----------------------------------------------------
    $nombre      = isset($_POST['nombre'])      ? trim(strip_tags($_POST['nombre'])) : '';
    $dni         = isset($_POST['dni'])         ? trim(strip_tags($_POST['dni']))    : '';
    $vehiculo_id = isset($_POST['vehiculo_id']) ? intval($_POST['vehiculo_id'])      : 0;
    $fecha       = isset($_POST['fecha'])       ? trim($_POST['fecha'])              : '';
    $hora        = isset($_POST['hora'])        ? trim($_POST['hora'])               : '';
    $asesor_id   = isset($_POST['asesor_id'])   ? intval($_POST['asesor_id'])        : 0;

    // Validación básica de campos obligatorios
    if ($nombre === '' || $dni === '' || $vehiculo_id <= 0 || $fecha === '' || $hora === '') {
        echo json_encode([
            'status'  => 'error',
            'mensaje' => 'Por favor completá todos los campos obligatorios.'
        ]);
        exit;
    }

    // Conexión
    $host    = 'localhost';
    $db      = 'concesionario';
    $user    = 'root';
    $pass    = '';
    $charset = 'utf8mb4';
    $dsn     = "mysql:host=$host;dbname=$db;charset=$charset";

    try {
        $pdo = new PDO($dsn, $user, $pass, [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
    } catch (\PDOException $e) {
        echo json_encode(['status' => 'error', 'mensaje' => 'Error de conexión: ' . $e->getMessage()]);
        exit;
    }

    try {
        // -------------------------------------------------
        // VALIDACIÓN 1: VEHÍCULO DISPONIBLE
        // -------------------------------------------------
        $stmtVehiculoOcupado = $pdo->prepare(
            "SELECT COUNT(*) FROM reservas
             WHERE vehiculo_id = :vehiculo_id
               AND fecha = :fecha
               AND hora = :hora
               AND estado = 'confirmada'"
        );
        $stmtVehiculoOcupado->execute([
            ':vehiculo_id' => $vehiculo_id,
            ':fecha'       => $fecha,
            ':hora'        => $hora,
        ]);

        if ($stmtVehiculoOcupado->fetchColumn() > 0) {
            echo json_encode([
                'status'  => 'error',
                'mensaje' => 'El vehículo seleccionado ya está reservado en ese horario. Elegí otra fecha/hora o auto.'
            ]);
            exit;
        }

        // Verificar que el vehículo exista y obtener su modelo
        $stmtVehiculo = $pdo->prepare("SELECT id, modelo FROM vehiculos WHERE id = :id");
        $stmtVehiculo->execute([':id' => $vehiculo_id]);
        $vehiculo = $stmtVehiculo->fetch();

        if (!$vehiculo) {
            echo json_encode(['status' => 'error', 'mensaje' => 'El vehículo seleccionado no existe.']);
            exit;
        }

        // -------------------------------------------------
        // VALIDACIÓN 2: ASESOR DISPONIBLE / REASIGNACIÓN AUTOMÁTICA
        // -------------------------------------------------
        $asesorAsignado = null;

        if ($asesor_id > 0) {
            // El cliente eligió un asesor específico: verificar si está libre
            $stmtAsesorOcupado = $pdo->prepare(
                "SELECT COUNT(*) FROM reservas
                 WHERE asesor_id = :asesor_id
                   AND fecha = :fecha
                   AND hora = :hora
                   AND estado = 'confirmada'"
            );
            $stmtAsesorOcupado->execute([
                ':asesor_id' => $asesor_id,
                ':fecha'     => $fecha,
                ':hora'      => $hora,
            ]);

            if ($stmtAsesorOcupado->fetchColumn() == 0) {
                $stmtAsesorElegido = $pdo->prepare(
                    "SELECT id, nombre FROM asesores WHERE id = :id AND estado = 'activo'"
                );
                $stmtAsesorElegido->execute([':id' => $asesor_id]);
                $asesorAsignado = $stmtAsesorElegido->fetch();
            }
        }

        // Si no se eligió asesor, o el elegido estaba ocupado/inactivo -> reasignación automática
        if (!$asesorAsignado) {
            $stmtAsesorLibre = $pdo->prepare(
                "SELECT a.id, a.nombre
                 FROM asesores a
                 WHERE a.estado = 'activo'
                   AND a.id NOT IN (
                       SELECT r.asesor_id FROM reservas r
                       WHERE r.fecha = :fecha
                         AND r.hora = :hora
                         AND r.estado = 'confirmada'
                   )
                 ORDER BY a.id ASC
                 LIMIT 1"
            );
            $stmtAsesorLibre->execute([
                ':fecha' => $fecha,
                ':hora'  => $hora,
            ]);
            $asesorAsignado = $stmtAsesorLibre->fetch();
        }

        if (!$asesorAsignado) {
            echo json_encode([
                'status'  => 'error',
                'mensaje' => 'No hay asesores disponibles para ese horario. Probá con otra fecha u hora.'
            ]);
            exit;
        }

        // -------------------------------------------------
        // PROCESAMIENTO: GENERAR TURNO E INSERTAR RESERVA
        // -------------------------------------------------
        $numero_turno = 'TD-' . date('Ymd') . '-' . strtoupper(bin2hex(random_bytes(3)));

        $stmtInsert = $pdo->prepare(
            "INSERT INTO reservas
                (nombre_cliente, dni_cliente, vehiculo_id, asesor_id, fecha, hora, numero_turno, estado)
             VALUES
                (:nombre, :dni, :vehiculo_id, :asesor_id, :fecha, :hora, :numero_turno, 'confirmada')"
        );

        $stmtInsert->execute([
            ':nombre'       => $nombre,
            ':dni'          => $dni,
            ':vehiculo_id'  => $vehiculo_id,
            ':asesor_id'    => $asesorAsignado['id'],
            ':fecha'        => $fecha,
            ':hora'         => $hora,
            ':numero_turno' => $numero_turno,
        ]);

        echo json_encode([
            'status'         => 'success',
            'numero_turno'   => $numero_turno,
            'modelo'         => $vehiculo['modelo'],
            'asesor'         => $asesorAsignado['nombre'],
            'fecha'          => $fecha,
            'hora'           => $hora,
            'nombre_cliente' => $nombre,
        ]);

    } catch (\PDOException $e) {
        echo json_encode([
            'status'  => 'error',
            'mensaje' => 'Ocurrió un error al procesar la reserva en la base de datos: ' . $e->getMessage()
        ]);
    }

} else {
    echo json_encode(['status' => 'error', 'mensaje' => 'Método de petición no válido.']);
}
