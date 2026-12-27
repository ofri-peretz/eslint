import * as ec2 from 'aws-cdk-lib/aws-ec2';

export function ssh(securityGroup) {
  securityGroup.addIngressRule(ec2.Peer.anyIpv4(), ec2.Port.tcp(22));
}
