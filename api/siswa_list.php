<?php
require "db.php";
$res = $conn->query("SELECT id, ssb_id, nama, umur, posisi, foto, status_aktif FROM siswa");
$data = [];
while($row = $res->fetch_assoc()){ $data[] = $row; }
echo json_encode($data);
$conn->close();
?>