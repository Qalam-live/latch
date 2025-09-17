resource "alicloud_oss_bucket" "latch" {
  bucket = "latch-${var.env}-${var.region}-${random_id.suffix.hex}"
  acl    = "private"
  versioning {
    status = "Enabled"
  }
  server_side_encryption_rule {
    sse_algorithm = "AES256"
  }
  lifecycle_rule {
    id      = "auto-expire"
    prefix  = "tmp/"
    enabled = true
    expiration {
      days = 7
    }
  }
}
resource "random_id" "suffix" {
  byte_length = 4
}