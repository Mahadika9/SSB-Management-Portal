<?php
require "db.php";
$id = (int)($_POST["id"] ?? 0);
$ssb_id = (int)($_POST["ssb_id"] ?? 0);
$nama = trim($_POST["nama_turnamen"] ?? "");
$tanggal = $_POST["tanggal"] ?? "";
$lokasi = trim($_POST["lokasi"] ?? "");

if($id<=0 || $ssb_id<=0 || $nama==="" || $tanggal==="" || $lokasi===""){
  http_response_code(400);
  echo json_encode(["error"=>"Data wajib lengkap"]);
  exit;
}

$sql="UPDATE jadwal_turnamen SET ssb_id=$ssb_id, nama_turnamen='$nama', tanggal='$tanggal', lokasi='$lokasi' WHERE id=$id";
if($conn->query($sql)) echo json_encode(["ok"=>true]);
else { http_response_code(500); echo json_encode(["error"=>$conn->error]); }
$conn->close();
?>