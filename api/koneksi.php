<?php
$host = "localhost";
$user = "root";
$pass = "";        // default XAMPP kosong
$db   = "ssb_portal";  // pastikan sama dengan database kamu

$conn = new mysqli($host, $user, $pass, $db);

if ($conn->connect_error) {
    http_response_code(500);
    die("Koneksi database gagal: " . $conn->connect_error);
}

$conn->set_charset("utf8mb4");