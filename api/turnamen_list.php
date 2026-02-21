<?php
require "db.php";
$res = $conn->query("SELECT * FROM jadwal_turnamen ORDER BY tanggal ASC");
$data = [];
while($row = $res->fetch_assoc()){ $data[] = $row; }
echo json_encode($data);
$conn->close();
?>