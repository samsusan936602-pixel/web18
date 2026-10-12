#!/usr/bin/env python3
"""Run interactively on the server. Secret prompts never echo or enter shell history.
Only authenticates and registers notifications; it NEVER submits a transaction.
"""
import base64
import datetime
import getpass
import json
import os
import pathlib
import re
import shutil
import urllib.request

def main():
    if os.geteuid() != 0:
        raise RuntimeError('Run as root')
    os.umask(0o077)
    login = input('API Login ID: ').strip()
    transaction = getpass.getpass('Transaction Key (hidden): ').strip()
    signature = getpass.getpass('Webhook Signature Key (hidden): ').strip()
    public = input('Public Client Key: ').strip()
    values = [login, transaction, signature, public]
    if not all(re.fullmatch(r'[A-Za-z0-9_-]+', value) for value in values) or not re.fullmatch(r'[A-Fa-f0-9]{128}', signature):
        raise RuntimeError('Invalid credential format')
    def request(url, body=None, basic=False):
        headers = {'Content-Type': 'application/json'}
        if basic:
            headers['Authorization'] = 'Basic ' + base64.b64encode((login+':'+transaction).encode()).decode()
        req = urllib.request.Request(url, data=None if body is None else json.dumps(body).encode(), headers=headers)
        with urllib.request.urlopen(req, timeout=25) as response:
            return json.loads(response.read().decode('utf-8-sig'))
    def merchant(operation):
        return request('https://api.authorize.net/xml/v1/request.api', {operation: {'merchantAuthentication': {'name':login, 'transactionKey':transaction}}})
    auth = merchant('authenticateTestRequest')
    if auth.get('messages', {}).get('resultCode') != 'Ok':
        raise RuntimeError('Merchant authentication failed')
    details = merchant('getMerchantDetailsRequest')
    if details.get('messages', {}).get('resultCode') != 'Ok' or details.get('isTestMode') is not False or details.get('publicClientKey') != public:
        raise RuntimeError('Merchant live mode or Public Client Key check failed')
    print('Authentication OK; live mode and public client key match.')
    print('Merchant currencies:', details.get('currencies', []))
    print('Merchant card types:', details.get('paymentMethods', []))
    print('Processor configuration present:', bool(details.get('processors')))
    env = pathlib.Path('/etc/chrisora-payments.env')
    backup = pathlib.Path('/var/backups/chrisora') / datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ-credentials')
    backup.mkdir(parents=True, mode=0o700)
    if env.exists():
        shutil.copy2(env, backup / 'payments.env')
    data = {'PAYMENTS_ENABLED':'false','PAYMENT_ENV':'production','PORT':'4200',
      'PAYMENT_ORIGINS':'https://chrisora.com,https://scan.chrisora.com',
      'PAYMENT_DATA_DIR':'/var/lib/chrisora-payments',
      'PAYMENT_CATALOG':'/var/www/chrisora.com/current/assets/data/products.json',
      'AUTHORIZENET_API_LOGIN_ID':login,'AUTHORIZENET_TRANSACTION_KEY':transaction,
      'AUTHORIZENET_WEBHOOK_SIGNATURE_KEY':signature,'AUTHORIZENET_PUBLIC_CLIENT_KEY':public}
    temporary = env.with_suffix('.env.new')
    temporary.write_text(''.join(k+'='+v+'\n' for k,v in data.items()))
    temporary.chmod(0o600)
    temporary.replace(env)
    endpoint = 'https://api.authorize.net/rest/v1/webhooks'
    hooks = request(endpoint, basic=True)
    matches = [h for h in hooks if h.get('url') == 'https://chrisora.com/api/payments/webhook']
    if not matches:
        request(endpoint, {'name':'CHRISORA payments','url':'https://chrisora.com/api/payments/webhook','status':'inactive',
          'eventTypes':['net.authorize.payment.authcapture.created','net.authorize.payment.void.created','net.authorize.payment.refund.created','net.authorize.payment.fraud.held','net.authorize.payment.fraud.approved','net.authorize.payment.fraud.declined']}, basic=True)
    print('Credentials saved with mode 600. Payment remains disabled pending webhook ping, merchant review and final checks.')

if __name__ == '__main__':
    try:
        main()
    except Exception:
        # Never print exception request objects, credential values or merchant response payloads.
        print('Configuration was not completed. Check credentials and merchant account access; no charge was made.')
        raise SystemExit(1)
