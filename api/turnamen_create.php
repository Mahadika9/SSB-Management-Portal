<?php
require "db.php";
$ssb_id = (int)($_POST["ssb_id"] ?? 0);
$nama = trim($_POST["nama_turnamen"] ?? "");
$tanggal = $_POST["tanggal"] ?? "";
$lokasi = trim($_POST["lokasi"] ?? "");

if($ssb_id<=0 || $nama==="" || $tanggal==="" || $lokasi===""){
  http_response_code(400);
  echo json_encode(["error"=>"Data wajib lengkap"]);
  exit;
}

$sql="INSERT INTO jadwal_turnamen (ssb_id,nama_turnamen,tanggal,lokasi)
      VALUES ($ssb_id,'$nama','$tanggal','$lokasi')";
if($conn->query($sql)) echo json_encode(["ok"=>true]);
else { http_response_code(500); echo json_encode(["error"=>$conn->error]); }
$conn->close();
?>