<?php
require "db.php";
$id = (int)($_POST["id"] ?? 0);
$ssb_id = (int)($_POST["ssb_id"] ?? 0);
$tanggal = $_POST["tanggal"] ?? "";
$waktu = $_POST["waktu"] ?? "";
$lokasi = trim($_POST["lokasi"] ?? "");

if($id<=0 || $ssb_id<=0 || $tanggal==="" || $waktu==="" || $lokasi===""){
  http_response_code(400);
  echo json_encode(["error"=>"Data wajib lengkap"]);
  exit;
}

$sql="UPDATE jadwal_latihan SET ssb_id=$ssb_id, tanggal='$tanggal', waktu='$waktu', lokasi='$lokasi' WHERE id=$id";
if($conn->query($sql)) echo json_encode(["ok"=>true]);
else { http_response_code(500); echo json_encode(["error"=>$conn->error]); }
$conn->close();
?>