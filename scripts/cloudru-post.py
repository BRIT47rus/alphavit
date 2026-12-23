"""POST-запрос к Cloud.ru Foundation Models (через urllib, без openai/requests).

Использование: cloudru-post.py <request.json> <response.json>
Ключ берётся из переменной окружения CLOUD_RU_API_KEY.
"""
import os
import sys
import urllib.error
import urllib.request

req_path, resp_path = sys.argv[1], sys.argv[2]
with open(req_path, 'rb') as f:
    body = f.read()
api_key = os.environ.get('CLOUD_RU_API_KEY', '')
req = urllib.request.Request(
    'https://foundation-models.api.cloud.ru/v1/chat/completions',
    data=body,
    headers={
        'Authorization': f'Bearer {api_key}',
        'Content-Type': 'application/json',
    },
)
try:
    with urllib.request.urlopen(req, timeout=90) as r:
        data = r.read()
        status = r.status
except urllib.error.HTTPError as e:
    data = e.read()
    status = e.code
with open(resp_path, 'wb') as f:
    f.write(data)
print(status)
sys.exit(0 if 200 <= status < 300 else 1)
