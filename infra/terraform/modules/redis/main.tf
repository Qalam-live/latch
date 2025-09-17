resource "alicloud_kvstore_instance" "redis" {
  instance_name           = "latch-redis-${var.env}"
  engine_version          = "5.0"
  instance_type           = "Redis"
  capacity                = var.capacity
  vswitch_id              = var.vswitch_id
  security_group_id       = var.security_group_id
  zone_id                 = var.zone_id
  password                = var.password
  ssl_enabled             = true
  private_ip_address      = var.private_ip
}