<?php
require "db.php";
$ssb_id = (int)($_POST["ssb_id"] ?? 0);
$tanggal = $_POST["tanggal"] ?? "";
$waktu = $_POST["waktu"] ?? "";
$lokasi = trim($_POST["lokasi"] ?? "");

if($ssb_id<=0 || $tanggal==="" || $waktu==="" || $lokasi===""){
  http_response_code(400);
  echo json_encode(["error"=>"Data wajib lengkap"]);
  exit;
}

$sql="INSERT INTO jadwal_latihan (ssb_id,tanggal,waktu,lokasi)
      VALUES ($ssb_id,'$tanggal','$waktu','$lokasi')";
if($conn->query($sql)) echo json_encode(["ok"=>true]);
else { http_response_code(500); echo json_encode(["error"=>$conn->error]); }
$conn->close();
?>