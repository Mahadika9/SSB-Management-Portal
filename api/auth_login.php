<?php
require "db.php";

$username = trim($_POST["username"] ?? "");
$password = trim($_POST["password"] ?? "");

if($username === "" || $password === ""){
  http_response_code(400);
  echo json_encode(["error" => "Username & password wajib"]);
  exit;
}

$sql = "SELECT id, username FROM users WHERE username='$username' AND password='$password' LIMIT 1";
$res = $conn->query($sql);

if($res && $res->num_rows > 0){
  $user = $res->fetch_assoc();
  echo json_encode(["ok"=>true, "user"=>$user]);
} else {
  http_response_code(401);
  echo json_encode(["error"=>"Login gagal"]);
}
$conn->close();
?>