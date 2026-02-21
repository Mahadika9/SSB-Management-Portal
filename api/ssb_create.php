<?php
require "db.php";
$nama = trim($_POST["nama_ssb"] ?? "");
$alamat = trim($_POST["alamat"] ?? "");
$kontak = trim($_POST["kontak"] ?? "");

if($nama === ""){
  http_response_code(400);
  echo json_encode(["error"=>"Nama SSB wajib"]);
  exit;
}

$sql = "INSERT INTO ssb (nama_ssb, alamat, kontak) VALUES ('$nama','$alamat','$kontak')";
if($conn->query($sql)){
  echo json_encode(["ok"=>true]);
}else{
  http_response_code(500);
  echo json_encode(["error"=>$conn->error]);
}
$conn->close();
?>