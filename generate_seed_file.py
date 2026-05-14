import json, uuid, bcrypt
users = []
# Admin
pwd_admin = 'AdminPass!23'
users.append({
    'id': str(uuid.uuid4()),
    'name': 'Arjun Mehta',
    'email': 'arjun.mehta@example.com',
    'password_plain': pwd_admin,
    'password_hash': bcrypt.hashpw(pwd_admin.encode(), bcrypt.gensalt(rounds=12)).decode(),
    'role': 'admin',
    'metadata': {'system_access_level': 'super'}
})
# Supervisors
sup1_pwd = 'Supra1!Pass'
users.append({
    'id': str(uuid.uuid4()),
    'name': 'Sangeeta Rao',
    'email': 'sangeeta.rao@example.com',
    'password_plain': sup1_pwd,
    'password_hash': bcrypt.hashpw(sup1_pwd.encode(), bcrypt.gensalt(rounds=12)).decode(),
    'role': 'supervisor',
    'metadata': {'zone': 'Zone A', 'num_workers': 3}
})
sup2_pwd = 'Supra2!Pass'
users.append({
    'id': str(uuid.uuid4()),
    'name': 'Vikram Singh',
    'email': 'vikram.singh@example.com',
    'password_plain': sup2_pwd,
    'password_hash': bcrypt.hashpw(sup2_pwd.encode(), bcrypt.gensalt(rounds=12)).decode(),
    'role': 'supervisor',
    'metadata': {'zone': 'Zone B', 'num_workers': 2}
})
# Workers (5)
worker_pwds = ['Worker1!23','Worker2!23','Worker3!23','Worker4!23','Worker5!23']
worker_names = ['Ramesh Kumar','Priya Patel','Mohammed Irfan','Anita Desai','Karan Verma']
areas = ['Sector 12', 'Sector 7', 'Market Area', 'Railway Colony', 'Industrial Park']
for i in range(5):
    users.append({
        'id': str(uuid.uuid4()),
        'name': worker_names[i],
        'email': f"{worker_names[i].lower().replace(' ','.')}@example.com",
        'password_plain': worker_pwds[i],
        'password_hash': bcrypt.hashpw(worker_pwds[i].encode(), bcrypt.gensalt(rounds=12)).decode(),
        'role': 'worker',
        'metadata': {'assigned_area': areas[i], 'bins_count': 12 + i}
    })

seed = []
for u in users:
    seed.append({
        'id': u['id'],
        'name': u['name'],
        'email': u['email'],
        'password_hash': u['password_hash'],
        'role': u['role'],
        'metadata': u['metadata']
    })

out = {'seed': seed, 'credentials': {u['email']: u['password_plain'] for u in users}}
with open('seed_users.json','w',encoding='utf8') as f:
    f.write(json.dumps(out, indent=2))
