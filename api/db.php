<?php
header("Content-Type: application/json; charset=UTF-8");

$conn = new mysqli("localhost", "root", "", "ssb_portal");
if ($conn->connect_error) {
  http_response_code(500);
  echo json_encode(["error" => "Koneksi DB gagal: " . $conn->connect_error]);
  exit;
}
$conn->set_charset("utf8mb4");
?>