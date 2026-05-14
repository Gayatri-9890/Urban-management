import requests, json
url='http://localhost:8000/api/v1/auth/register'
payload={'email':'nettest.user@example.com','password':'TestPass123!','name':'Net Test'}
try:
    r=requests.post(url,json=payload,timeout=10)
    print(r.status_code)
    try:
        print(json.dumps(r.json(),indent=2))
    except Exception:
        print(r.text)
except Exception as e:
    print('REQUEST_ERROR',str(e))
