#!/usr/bin/env python3
"""Install a disabled payment service; preserve existing vhosts and secret configuration."""
import datetime
import os
import pathlib
import shutil
import subprocess

def run(*args):
    subprocess.run(args, check=True)

os.umask(0o077)
source = pathlib.Path(__file__).resolve().parent.parent
stamp = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ')
backup = pathlib.Path('/var/backups/chrisora') / (stamp+'-payments')
backup.mkdir(parents=True, mode=0o700)
site = pathlib.Path('/var/www/chrisora.com/current')
vhost = pathlib.Path('/etc/nginx/conf.d/chrisora.com.conf')
before = vhost.read_text()
assert '/var/www/chrisora.com/current' in before
run('tar', '-czf', str(backup/'nginx.tgz'), '-C', '/etc', 'nginx')
run('tar', '-czf', str(backup/'site.tgz'), '-C', str(site), '.')
database=pathlib.Path('/var/lib/chrisora-payments/orders.sqlite')
if database.exists():
    run('/usr/bin/node','-e',"const {DatabaseSync,backup}=require('node:sqlite'); const db=new DatabaseSync(process.argv[1],{readOnly:true}); backup(db,process.argv[2]).then(()=>db.close()).catch(()=>{process.stderr.write('Database backup failed\\n');process.exitCode=1;});",str(database),str(backup/'orders.sqlite'))
    (backup/'orders.sqlite').chmod(0o600)
service = pathlib.Path('/etc/systemd/system/chrisora-payments.service')
if service.exists():
    shutil.copy2(service, backup/'chrisora-payments.service')
try:
    import pwd
    pwd.getpwnam('chrisora-payments')
except KeyError:
    run('useradd','--system','--no-create-home','--shell','/sbin/nologin','chrisora-payments')
data = pathlib.Path('/var/lib/chrisora-payments')
data.mkdir(exist_ok=True, mode=0o700)
run('chown','chrisora-payments:chrisora-payments',str(data))
release = pathlib.Path('/opt/chrisora-payments/releases') / stamp
release.mkdir(parents=True, mode=0o755)
release.chmod(0o755)
for parent in [release.parent,release.parent.parent]:
    parent.chmod(0o755)
shutil.copytree(source/'server', release/'server')
for entry in release.rglob('*'):
    entry.chmod(0o755 if entry.is_dir() else 0o644)
current = pathlib.Path('/opt/chrisora-payments/current')
if current.is_symlink():
    (backup/'previous-release.txt').write_text(os.readlink(current))
    current.unlink()
elif current.exists():
    raise RuntimeError('Unexpected existing deployment directory')
current.symlink_to(release)
env = pathlib.Path('/etc/chrisora-payments.env')
if not env.exists():
    shutil.copy2(source/'deploy/payments.env.example',env)
    env.chmod(0o600)
shutil.copy2(source/'deploy/chrisora-payments.service',service)
service.chmod(0o644)
run('systemctl','daemon-reload')
run('systemctl','enable','--now','chrisora-payments')
run('systemctl','restart','chrisora-payments')
run('systemctl','is-active','--quiet','chrisora-payments')
for filename in [p.name for p in source.glob('*.html')] + ['assets/js/checkout.js','assets/js/api.js','assets/css/checkout.css','assets/images/icons/chrisora.svg']:
    target=site/filename
    shutil.copy2(source/filename,target)
    target.chmod(0o644)
snippets=pathlib.Path('/etc/nginx/snippets')
snippets.mkdir(exist_ok=True,mode=0o755)
for src,dst in [('payments-locations.conf','chrisora-payments-locations.conf'),('checkout-headers.conf','chrisora-checkout-headers.conf'),('payments-realip.conf','chrisora-payments-realip.conf')]:
    shutil.copy2(source/'deploy'/src,snippets/dst)
    (snippets/dst).chmod(0o644)
rate=pathlib.Path('/etc/nginx/conf.d/chrisora-payments-rate.conf')
rate.write_text('limit_req_zone $binary_remote_addr zone=chrisora_payments:10m rate=5r/s;\n')
rate.chmod(0o644)
assert vhost.read_text() == before, 'Vhost changed during deployment'
blocks=before.split('server {')
for i,block in enumerate(blocks):
    if 'listen 443 ssl' in block and 'root /var/www/chrisora.com/current;' in block and 'chrisora-payments-locations' not in block:
        blocks[i]=block.replace('root /var/www/chrisora.com/current;', 'root /var/www/chrisora.com/current;\n    include /etc/nginx/snippets/chrisora-payments-locations.conf;',1)
vhost.write_text('server {'.join(blocks))
try:
    run('nginx','-t')
except Exception:
    vhost.write_text(before)
    raise
run('systemctl','reload','nginx')
print('Backup:',backup)
print('Installed payment API; live payments remain governed by server environment.')
