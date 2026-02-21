<?php
header('Content-Type: application/json');

require_once __DIR__ . '/koneksi.php'; // sesuaikan file koneksi kamu

$nama  = $_POST['nama'] ?? '';
$umur  = $_POST['umur'] ?? '';
$posisi = $_POST['posisi'] ?? '';
$ssb_id = $_POST['ssb_id'] ?? null;
$status_aktif = $_POST['status_aktif'] ?? 1;

if ($nama === '' || $umur === '' || $posisi === '' || $ssb_id === null) {
  http_response_code(400);
  echo json_encode(["error" => "Field wajib: nama, umur, posisi, ssb_id"]);
  exit;
}

$fotoPath = ""; // default kosong

// --- handle upload foto ---
if (!empty($_FILES['foto']) && $_FILES['foto']['error'] === UPLOAD_ERR_OK) {
  $ext = strtolower(pathinfo($_FILES['foto']['name'], PATHINFO_EXTENSION));
  $allowed = ['jpg','jpeg','png','webp'];

  if (!in_array($ext, $allowed)) {
    http_response_code(400);
    echo json_encode(["error" => "Format foto harus jpg/jpeg/png/webp"]);
    exit;
  }

  $uploadDir = __DIR__ . '/../uploads/';
  if (!is_dir($uploadDir)) mkdir($uploadDir, 0777, true);

  $filename = time() . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
  $target = $uploadDir . $filename;

  if (!move_uploaded_file($_FILES['foto']['tmp_name'], $target)) {
    http_response_code(500);
    echo json_encode(["error" => "Gagal upload foto"]);
    exit;
  }

  // simpan path relatif ke web
  $fotoPath = "uploads/" . $filename;
}

$stmt = $conn->prepare("INSERT INTO siswa (ssb_id, nama, umur, posisi, foto, status_aktif) VALUES (?,?,?,?,?,?)");
$stmt->bind_param("isissi", $ssb_id, $nama, $umur, $posisi, $fotoPath, $status_aktif);

if (!$stmt->execute()) {
  http_response_code(500);
  echo json_encode(["error" => "Gagal simpan siswa: " . $stmt->error]);
  exit;
}

echo json_encode(["ok" => true, "id" => $stmt->insert_id, "foto" => $fotoPath]);