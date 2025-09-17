provider "aws" {
  region = "us-east-1"
}

module "vpc" {
  source = "./modules/vpc"
}

module "rds" {
  source = "./modules/rds"
  vpc_id = module.vpc.vpc_id
}

module "redis" {
  source = "./modules/redis"
  vpc_id = module.vpc.vpc_id
}

module "eks" {
  source = "./modules/eks"
  vpc_id = module.vpc.vpc_id
  subnet_ids = module.vpc.private_subnets
}

module "kms" {
  source = "./modules/kms"
}

module "s3" {
  source = "./modules/s3"
}