<?php
require "db.php";

$id = (int)($_POST["id"] ?? 0);
$ssb_id = $_POST["ssb_id"] ?? null;
$nama = trim($_POST["nama"] ?? "");
$umur = (int)($_POST["umur"] ?? 0);
$posisi = trim($_POST["posisi"] ?? "");
$foto = trim($_POST["foto"] ?? "");
$status = (int)($_POST["status_aktif"] ?? 1);

$ssb_id_sql = ($ssb_id === "" || $ssb_id === null) ? "NULL" : (int)$ssb_id;

if($id<=0 || $nama==="" || $umur<=0 || $posisi===""){
  http_response_code(400);
  echo json_encode(["error"=>"Data tidak valid"]);
  exit;
}

$sql="UPDATE siswa SET ssb_id=$ssb_id_sql, nama='$nama', umur=$umur, posisi='$posisi',
      foto='$foto', status_aktif=$status WHERE id=$id";

if($conn->query($sql)){
  echo json_encode(["ok"=>true]);
}else{
  http_response_code(500);
  echo json_encode(["error"=>$conn->error]);
}
$conn->close();
?>