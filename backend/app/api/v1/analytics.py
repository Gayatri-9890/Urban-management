from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List
from app.api.v1.dependencies import get_db, require_roles, get_current_user
from app.models.user import User
from app.models.bin import Bin, CollectionHistory, CollectionAttempt, Anomaly
from app.models.complaint import Complaint
from datetime import datetime, timedelta
from app.core.broadcaster import register, unregister
from sqlalchemy import desc

router = APIRouter()

# --- Lightweight AI / rule-based heuristics ---


@router.get('/analytics/ai/overflow-prediction')
def overflow_prediction(db: Session = Depends(get_db), user: User = Depends(require_roles(['supervisor','admin']))):
    """Predict bins likely to overflow soon using recent fill_rate trends and collection gaps.
    Rule: bins with high fill_status (>70) and not collected in last 24h have higher risk.
    """
    cutoff_recent = datetime.utcnow() - timedelta(hours=24)
    rows = db.query(Bin.id, Bin.bin_id, Bin.fill_status, Bin.last_collected).filter(Bin.zone_id == user.zone_id, Bin.fill_status != None).all()
    preds = []
    for r in rows:
        id_, code, fill, last = r
        risk = 0
        if fill >= 90:
            risk = 0.95
        elif fill >= 75:
            risk = 0.8
        elif fill >= 60:
            risk = 0.5
        # increase risk if not collected recently
        if not last or last < cutoff_recent:
            risk = min(1.0, risk + 0.15)
        preds.append({'id': id_, 'bin_id': code, 'fill': fill, 'risk': round(risk,2)})
    preds.sort(key=lambda x: x['risk'], reverse=True)
    return preds[:200]


@router.get('/analytics/ai/worker-anomalies')
def worker_anomalies(db: Session = Depends(get_db), user: User = Depends(require_roles(['supervisor','admin']))):
    """Detect workers with suspicious activity using simple heuristics.
    Example rules:
      - high collections per minute in short window
      - many recent 'suspicious' attempts
    """
    since = datetime.utcnow() - timedelta(hours=2)
    attempts = db.query(CollectionAttempt).join(Bin, Bin.id == CollectionAttempt.bin_id).filter(Bin.zone_id == user.zone_id, CollectionAttempt.created_at >= since).all()
    by_worker = {}
    for a in attempts:
        w = a.attempted_by
        if w not in by_worker: by_worker[w] = {'count':0, 'suspicious':0, 'distances':[]}
        by_worker[w]['count'] += 1
        if a.suspicious: by_worker[w]['suspicious'] += 1
        if a.distance_m is not None: by_worker[w]['distances'].append(a.distance_m)

    res = []
    for w, info in by_worker.items():
        avg_dist = sum(info['distances'])/len(info['distances']) if info['distances'] else None
        score = 0
        if info['count'] > 30:
            score += 0.6
        if info['suspicious'] > 0:
            score += 0.3
        if avg_dist and avg_dist > 500:
            score += 0.2
        res.append({'worker_id': w, 'events': info['count'], 'suspicious': info['suspicious'], 'avg_distance_m': avg_dist, 'anomaly_score': round(min(1, score),2)})
    for r in res:
        u = db.query(User).filter(User.id == r['worker_id'], User.zone_id == user.zone_id).first()
        r['name'] = u.name if u else None
    res.sort(key=lambda x: x['anomaly_score'], reverse=True)
    return res[:100]


@router.get('/analytics/ai/skip-prediction')
def skip_prediction(db: Session = Depends(get_db), user: User = Depends(require_roles(['supervisor','admin']))):
    """Predict routes/bins likely to be skipped based on history and worker compliance.
    Simple rule: bins with repeated complaints or past skipped status and low assigned worker compliance.
    """
    cutoff = datetime.utcnow() - timedelta(days=14)
    complaint_counts = (
        db.query(Complaint.bin_id, func.count(Complaint.id))
        .filter(Complaint.zone_id == user.zone_id, Complaint.created_at >= cutoff)
        .group_by(Complaint.bin_id)
        .all()
    )
    candidates = []
    for row in complaint_counts:
        bin_id = row[0]
        count = row[1]
        b = db.query(Bin).filter(Bin.id == bin_id, Bin.zone_id == user.zone_id).first()
        if not b: continue
        worker = None
        if b.assigned_worker:
            worker = db.query(User).filter(User.id == b.assigned_worker).first()
        score = 0.3 + min(0.7, 0.2 * count)
        if worker and (worker.compliance_score or 0) < 50:
            score = min(1.0, score + 0.3)
        candidates.append({'bin_id': b.id, 'code': b.bin_id, 'complaints': count, 'skip_risk': round(score,2)})
    candidates.sort(key=lambda x: x['skip_risk'], reverse=True)
    return candidates[:200]


@router.get('/analytics/ai/route-efficiency')
def route_efficiency(db: Session = Depends(get_db), user: User = Depends(require_roles(['supervisor','admin']))):
    """Compute simple route efficiency metrics per worker/zone: avg collections per hour, avg travel distance between collections."""
    since = datetime.utcnow() - timedelta(days=7)
    rows = db.query(CollectionHistory).join(Bin, Bin.id == CollectionHistory.bin_id).filter(Bin.zone_id == user.zone_id, CollectionHistory.created_at >= since).order_by(desc(CollectionHistory.created_at)).all()
    by_worker = {}
    for h in rows:
        w = h.collected_by
        if w not in by_worker: by_worker[w] = {'count':0, 'times':[]}
        by_worker[w]['count'] += 1
        by_worker[w]['times'].append(h.created_at)
    res = []
    for w, info in by_worker.items():
        avg_per_hour = info['count'] / (7*24)
        u = db.query(User).filter(User.id == w, User.zone_id == user.zone_id).first()
        res.append({'worker_id': w, 'name': u.name if u else None, 'collections_7d': info['count'], 'avg_per_hour': round(avg_per_hour,3)})
    res.sort(key=lambda x: x['collections_7d'], reverse=True)
    return res[:200]


@router.get('/analytics/ai/collection-forecast')
def collection_forecast(db: Session = Depends(get_db), user: User = Depends(require_roles(['supervisor','admin']))):
    """Simple forecast: predict number of collections next 24h per zone using recent averages."""
    since = datetime.utcnow() - timedelta(days=14)
    rows = db.query(Bin.zone, func.count(CollectionHistory.id)).join(CollectionHistory, CollectionHistory.bin_id == Bin.id).filter(Bin.zone_id == user.zone_id, CollectionHistory.created_at >= since).group_by(Bin.zone).all()
    forecasts = []
    for r in rows:
        zone = r[0]
        count = r[1]
        avg_per_day = count / 14.0
        forecasts.append({'zone': zone, 'expected_next_24h': round(avg_per_day,1)})
    return forecasts

@router.get('/analytics/workers/activity')
def workers_activity(db: Session = Depends(get_db), user: User = Depends(require_roles(['supervisor','admin']))):
    # returns recent activity per worker
    cutoff = datetime.utcnow() - timedelta(hours=24)
    q = db.query(User.id, User.name, User.total_collections, User.compliance_score).filter(User.role == 'worker', User.zone_id == user.zone_id).all()
    return [{ 'id': r[0], 'name': r[1], 'total_collections': r[2] or 0, 'compliance': r[3] or 0 } for r in q]


@router.get('/analytics/zones/performance')
def zones_performance(db: Session = Depends(get_db), user: User = Depends(require_roles(['supervisor','admin']))):
    # simple aggregation: average fill and collections by zone
    rows = db.query(Bin.zone, func.count(Bin.id), func.avg(Bin.fill_status)).filter(Bin.zone_id == user.zone_id).group_by(Bin.zone).all()
    return [{ 'zone': r[0], 'bin_count': r[1], 'avg_fill': float(r[2] or 0) } for r in rows]


@router.get('/analytics/collections/flagged')
def flagged_collections(db: Session = Depends(get_db), user: User = Depends(require_roles(['supervisor','admin']))):
    rows = db.query(Anomaly).join(Bin, Bin.id == Anomaly.bin_id).filter(Bin.zone_id == user.zone_id).order_by(Anomaly.created_at.desc()).limit(200).all()
    return rows


@router.get('/analytics/collections/skipped')
def skipped_bins(db: Session = Depends(get_db), user: User = Depends(require_roles(['supervisor','admin']))):
    # bins not collected in > 48 hours
    cutoff = datetime.utcnow() - timedelta(hours=48)
    rows = db.query(Bin).filter(Bin.zone_id == user.zone_id, (Bin.last_collected == None) | (Bin.last_collected < cutoff)).all()
    return rows


@router.get('/analytics/compliance')
def compliance_overview(db: Session = Depends(get_db), user: User = Depends(require_roles(['supervisor','admin']))):
    rows = db.query(User.id, User.name, User.compliance_score).filter(User.role == 'worker', User.zone_id == user.zone_id).all()
    return [{ 'id': r[0], 'name': r[1], 'score': r[2] or 0 } for r in rows]


@router.get('/analytics/heatmap')
def heatmap_data(db: Session = Depends(get_db), user: User = Depends(require_roles(['supervisor','admin']))):
    # return lat/lon and weight (fill_status)
    rows = db.query(Bin.id, Bin.latitude, Bin.longitude, Bin.fill_status).filter(Bin.zone_id == user.zone_id, Bin.latitude != None, Bin.longitude != None).all()
    return [{ 'id': r[0], 'lat': r[1], 'lon': r[2], 'weight': r[3] or 0 } for r in rows]


@router.websocket('/analytics/ws/supervisor')
async def websocket_supervisor(ws: WebSocket):
    await register(ws)
    try:
        while True:
            # keepalive; we don't expect messages from client
            await ws.receive_text()
    except WebSocketDisconnect:
        unregister(ws)
