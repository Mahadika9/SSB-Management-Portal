<?php
require "db.php";
$id = (int)($_POST["id"] ?? 0);
if($id<=0){
  http_response_code(400);
  echo json_encode(["error"=>"ID tidak valid"]);
  exit;
}
if($conn->query("DELETE FROM ssb WHERE id=$id")){
  echo json_encode(["ok"=>true]);
}else{
  http_response_code(500);
  echo json_encode(["error"=>$conn->error]);
}
$conn->close();
?>