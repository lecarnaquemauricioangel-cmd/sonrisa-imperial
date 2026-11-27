<?php
/**
 * Sonrisa Imperial — registro de solicitudes de cita.
 * Guarda cada solicitud en data/citas.csv y responde en JSON.
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

// ---- Configuración -------------------------------------------------------
$NOTIFICAR_EMAIL = '';                 // p. ej. 'citas@sonrisaimperial.com' para recibir aviso por correo
$ARCHIVO         = __DIR__ . '/data/citas.csv';

// ---- Utilidades ----------------------------------------------------------
function responder(array $data, int $code = 200): void {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function limpiar(string $valor, int $max = 500): string {
    $valor = strip_tags(trim($valor));
    $valor = preg_replace('/[\r\n]+/', ' ', $valor);
    return mb_substr($valor, 0, $max);
}

// ---- Método --------------------------------------------------------------
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    responder(['ok' => false, 'error' => 'Método no permitido.'], 405);
}

// ---- Anti-spam (honeypot) ------------------------------------------------
if (!empty($_POST['website'])) {
    responder(['ok' => true]); // silencioso: el bot cree que funcionó
}

// ---- Datos ---------------------------------------------------------------
$nombre     = limpiar((string)($_POST['nombre']   ?? ''), 120);
$telefono   = limpiar((string)($_POST['telefono'] ?? ''), 30);
$email      = limpiar((string)($_POST['email']    ?? ''), 120);
$servicio   = limpiar((string)($_POST['servicio'] ?? ''), 60);
$fecha      = limpiar((string)($_POST['fecha']    ?? ''), 10);
$horario    = limpiar((string)($_POST['horario']  ?? ''), 40);
$mensaje    = limpiar((string)($_POST['mensaje']  ?? ''), 800);
$privacidad = isset($_POST['privacidad']);

// ---- Validación ----------------------------------------------------------
$errores = [];

if (mb_strlen($nombre) < 3)                                   $errores[] = 'nombre';
if (strlen(preg_replace('/\D/', '', $telefono)) < 8)          $errores[] = 'telefono';
if (!filter_var($email, FILTER_VALIDATE_EMAIL))               $errores[] = 'email';
if ($servicio === '')                                         $errores[] = 'servicio';
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $fecha) || $fecha < date('Y-m-d')) $errores[] = 'fecha';
if (!$privacidad)                                             $errores[] = 'privacidad';

if ($errores) {
    responder([
        'ok'      => false,
        'error'   => 'Algunos datos no son válidos.',
        'campos'  => $errores,
    ], 422);
}

// ---- Guardado ------------------------------------------------------------
$dir = dirname($ARCHIVO);
if (!is_dir($dir) && !mkdir($dir, 0775, true) && !is_dir($dir)) {
    responder(['ok' => false, 'error' => 'No se pudo guardar la solicitud.'], 500);
}

$nuevo = !file_exists($ARCHIVO);
$fh    = @fopen($ARCHIVO, 'a');

if ($fh === false) {
    responder(['ok' => false, 'error' => 'No se pudo guardar la solicitud.'], 500);
}

flock($fh, LOCK_EX);

if ($nuevo) {
    fwrite($fh, "\xEF\xBB\xBF"); // BOM para que Excel lea bien los acentos
    fputcsv($fh, ['Recibido', 'Nombre', 'Teléfono', 'Email', 'Servicio', 'Fecha preferida', 'Horario', 'Comentarios', 'IP']);
}

fputcsv($fh, [
    date('Y-m-d H:i:s'),
    $nombre,
    $telefono,
    $email,
    $servicio,
    $fecha,
    $horario,
    $mensaje,
    $_SERVER['REMOTE_ADDR'] ?? '',
]);

flock($fh, LOCK_UN);
fclose($fh);

// ---- Aviso por correo (opcional) ----------------------------------------
if ($NOTIFICAR_EMAIL !== '') {
    $asunto = 'Nueva solicitud de cita — ' . $nombre;
    $cuerpo = "Nombre: $nombre\nTeléfono: $telefono\nEmail: $email\n"
            . "Servicio: $servicio\nFecha preferida: $fecha\nHorario: $horario\n"
            . "Comentarios: $mensaje\n";
    @mail($NOTIFICAR_EMAIL, $asunto, $cuerpo, "From: web@sonrisaimperial.com\r\nReply-To: $email");
}

responder(['ok' => true, 'mensaje' => 'Solicitud registrada.']);
