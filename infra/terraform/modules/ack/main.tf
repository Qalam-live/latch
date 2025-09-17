resource "alicloud_cs_managed_kubernetes" "cluster" {
  name                      = "latch-${var.env}"
  cluster_spec              = "ack.pro.small"
  version                   = "1.28.8-aliyun.1"
  worker_vswitch_ids        = var.vswitch_ids
  new_nat_gateway           = true
  proxy_mode                = "iptables"
  service_cidr              = "172.21.0.0/20"
  pod_cidr                  = "10.244.0.0/16"
  slb_internet_enabled      = false
  install_cloud_monitor     = true
  cpu_policy                = "static"
  platform                  = "AliyunLinux"
  os_type                   = "linux"
  runtime                   = "containerd"
  is_enterprise_security_group = true
}