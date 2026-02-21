<?php
header('Content-Type: application/json');
require_once __DIR__ . '/koneksi.php';

$id = $_POST['id'] ?? '';
$nama  = $_POST['nama'] ?? '';
$umur  = $_POST['umur'] ?? '';
$posisi = $_POST['posisi'] ?? '';
$ssb_id = $_POST['ssb_id'] ?? null;
$status_aktif = $_POST['status_aktif'] ?? 1;

if ($id === '') {
  http_response_code(400);
  echo json_encode(["error" => "ID wajib"]);
  exit;
}

// ambil foto lama
$q = $conn->prepare("SELECT foto FROM siswa WHERE id=?");
$q->bind_param("i", $id);
$q->execute();
$old = $q->get_result()->fetch_assoc();
$fotoPath = $old['foto'] ?? "";

// kalau ada upload baru, replace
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

  $fotoPath = "uploads/" . $filename;
}

$stmt = $conn->prepare("UPDATE siswa SET ssb_id=?, nama=?, umur=?, posisi=?, foto=?, status_aktif=? WHERE id=?");
$stmt->bind_param("isissii", $ssb_id, $nama, $umur, $posisi, $fotoPath, $status_aktif, $id);

if (!$stmt->execute()) {
  http_response_code(500);
  echo json_encode(["error" => "Gagal update: " . $stmt->error]);
  exit;
}

echo json_encode(["ok" => true, "foto" => $fotoPath]);