resource "alicloud_polardb_cluster" "postgres" {
  db_type               = "PostgreSQL"
  db_version            = "14.0"
  db_node_class         = var.instance_class
  pay_type              = "PostPaid"
  description           = "Latch PolarDB ${var.env}"
  vswitch_id            = var.vswitch_id
  security_group_ids    = [var.security_group_id]
  parameters {
    name  = "auto_increment_increment"
    value = "1"
  }
}