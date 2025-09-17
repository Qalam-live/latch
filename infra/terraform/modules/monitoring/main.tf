resource "alicloud_arms_prometheus" "latch" {
  cluster_type        = "remote"
  grafana_instance_id = alicloud_cms_grafana.latch.id
  vpc_id              = var.vpc_id
  vswitch_id          = var.vswitch_id
  security_group_id   = var.security_group_id
}
resource "alicloud_cms_grafana" "latch" {
  instance_name = "latch-grafana-${var.env}"
  vpc_id        = var.vpc_id
  vswitch_id    = var.vswitch_id
}