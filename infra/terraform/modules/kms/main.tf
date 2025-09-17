resource "alicloud_kms_key" "latch" {
  description             = "Latch Encryption Key"
  pending_window_in_days  = 7
  deletion_window_in_days = 30
  is_enabled              = true
  protection_level        = "HSM"
}