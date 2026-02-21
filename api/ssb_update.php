<?php
require "db.php";
$id = (int)($_POST["id"] ?? 0);
$nama = trim($_POST["nama_ssb"] ?? "");
$alamat = trim($_POST["alamat"] ?? "");
$kontak = trim($_POST["kontak"] ?? "");

if($id<=0 || $nama===""){
  http_response_code(400);
  echo json_encode(["error"=>"Data tidak valid"]);
  exit;
}

$sql="UPDATE ssb SET nama_ssb='$nama', alamat='$alamat', kontak='$kontak' WHERE id=$id";
if($conn->query($sql)){
  echo json_encode(["ok"=>true]);
}else{
  http_response_code(500);
  echo json_encode(["error"=>$conn->error]);
}
$conn->close();
?>