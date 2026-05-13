from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.models.database import init_db, SessionLocal, Admin, Transformer
from app.core.security import hash_password
from app.api import auth, transformers, ws
from app.api import readings, alerts
from app.ml.model import train_model, get_model
import os

app = FastAPI(title="TransGuard AI API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(transformers.router)
app.include_router(readings.router)
app.include_router(alerts.router)
app.include_router(ws.router)

@app.on_event("startup")
def startup():
    init_db()

    if not os.path.exists("app/ml/model_weights.pth"):
        train_model()
    else:
        get_model()

    db = SessionLocal()
    # Seed default users for each role
    default_users = [
        ("admin",    "admin123",    "admin",    "System Admin"),
        ("operator", "operator123", "operator", "Field Operator"),
    ]
    for uname, pwd, role, fname in default_users:
        if not db.query(Admin).filter(Admin.username == uname).first():
            db.add(Admin(username=uname, hashed_password=hash_password(pwd), role=role, full_name=fname))
    db.commit()

    if db.query(Transformer).count() < 50:
        existing_ids = {t.transformer_id for t in db.query(Transformer).all()}

        # 50 real Tamil Nadu substations with GPS coordinates
        tn_locations = [
            ("Chennai Central",       13.0827, 80.2707),
            ("Chennai North",         13.1500, 80.2800),
            ("Chennai South",         12.9500, 80.2500),
            ("Coimbatore Main",       11.0168, 76.9558),
            ("Coimbatore North",      11.0700, 76.9800),
            ("Madurai Central",       9.9252,  78.1198),
            ("Madurai East",          9.9400,  78.1600),
            ("Tiruchirappalli",       10.7905, 78.7047),
            ("Salem Main",            11.6643, 78.1460),
            ("Salem North",           11.7000, 78.1700),
            ("Tirunelveli",           8.7139,  77.7567),
            ("Vellore",               12.9165, 79.1325),
            ("Erode",                 11.3410, 77.7172),
            ("Tiruppur",              11.1085, 77.3411),
            ("Dindigul",              10.3673, 77.9803),
            ("Thanjavur",             10.7870, 79.1378),
            ("Cuddalore",             11.7480, 79.7714),
            ("Kanchipuram",           12.8342, 79.7036),
            ("Nagercoil",             8.1833,  77.4119),
            ("Kumbakonam",            10.9602, 79.3845),
            ("Hosur",                 12.7409, 77.8253),
            ("Ooty",                  11.4102, 76.6950),
            ("Pollachi",              10.6550, 77.0070),
            ("Karur",                 10.9601, 78.0766),
            ("Namakkal",              11.2189, 78.1674),
            ("Pudukkottai",           10.3797, 78.8201),
            ("Sivaganga",             9.8477,  78.4800),
            ("Virudhunagar",          9.5810,  77.9624),
            ("Thoothukudi",           8.7642,  78.1348),
            ("Ramanathapuram",        9.3762,  78.8309),
            ("Krishnagiri",           12.5186, 78.2137),
            ("Dharmapuri",            12.1277, 78.1580),
            ("Perambalur",            11.2333, 78.8833),
            ("Ariyalur",              11.1400, 79.0800),
            ("Nagapattinam",          10.7672, 79.8449),
            ("Tiruvarur",             10.7667, 79.6333),
            ("Villupuram",            11.9401, 79.4861),
            ("Kallakurichi",          11.7380, 78.9590),
            ("Ranipet",               12.9228, 79.3330),
            ("Tirupattur",            12.4960, 78.5730),
            ("Chengalpattu",          12.6921, 79.9762),
            ("Tenkasi",               8.9600,  77.3150),
            ("Tiruvannamalai",        12.2253, 79.0747),
            ("Nilgiris",              11.4916, 76.7337),
            ("Mayiladuthurai",        11.1035, 79.6510),
            ("Sivakasi",              9.4533,  77.7979),
            ("Paramakudi",            9.5167,  78.5833),
            ("Mettur",                11.7833, 77.8000),
            ("Bhavani",               11.4500, 77.6833),
            ("Gudiyatham",            12.9500, 78.8667),
        ]

        names = [
            "Alpha","Beta","Gamma","Delta","Epsilon","Zeta","Eta","Theta","Iota","Kappa",
            "Lambda","Mu","Nu","Xi","Omicron","Pi","Rho","Sigma","Tau","Upsilon",
            "Phi","Chi","Psi","Omega","Atlas","Orion","Vega","Sirius","Rigel","Altair",
            "Deneb","Spica","Antares","Pollux","Castor","Procyon","Achernar","Hadar","Acrux","Mimosa",
            "Aldebaran","Capella","Bellatrix","Alnath","Mintaka","Alnilam","Alnitak","Saiph","Meissa","Betelgeuse",
        ]

        sample = []
        for i, name in enumerate(names):
            tid = f"TRF-{str(i+1).zfill(3)}"
            if tid not in existing_ids:
                loc_name, lat, lng = tn_locations[i]
                sample.append(Transformer(
                    name=f"Transformer {name}",
                    transformer_id=tid,
                    location=f"{loc_name}, Tamil Nadu",
                    latitude=lat,
                    longitude=lng,
                ))

        db.add_all(sample)
        db.commit()

    else:
        # Update existing transformers with lat/lng if missing
        tn_locations = [
            ("Chennai Central",       13.0827, 80.2707),
            ("Chennai North",         13.1500, 80.2800),
            ("Chennai South",         12.9500, 80.2500),
            ("Coimbatore Main",       11.0168, 76.9558),
            ("Coimbatore North",      11.0700, 76.9800),
            ("Madurai Central",       9.9252,  78.1198),
            ("Madurai East",          9.9400,  78.1600),
            ("Tiruchirappalli",       10.7905, 78.7047),
            ("Salem Main",            11.6643, 78.1460),
            ("Salem North",           11.7000, 78.1700),
            ("Tirunelveli",           8.7139,  77.7567),
            ("Vellore",               12.9165, 79.1325),
            ("Erode",                 11.3410, 77.7172),
            ("Tiruppur",              11.1085, 77.3411),
            ("Dindigul",              10.3673, 77.9803),
            ("Thanjavur",             10.7870, 79.1378),
            ("Cuddalore",             11.7480, 79.7714),
            ("Kanchipuram",           12.8342, 79.7036),
            ("Nagercoil",             8.1833,  77.4119),
            ("Kumbakonam",            10.9602, 79.3845),
            ("Hosur",                 12.7409, 77.8253),
            ("Ooty",                  11.4102, 76.6950),
            ("Pollachi",              10.6550, 77.0070),
            ("Karur",                 10.9601, 78.0766),
            ("Namakkal",              11.2189, 78.1674),
            ("Pudukkottai",           10.3797, 78.8201),
            ("Sivaganga",             9.8477,  78.4800),
            ("Virudhunagar",          9.5810,  77.9624),
            ("Thoothukudi",           8.7642,  78.1348),
            ("Ramanathapuram",        9.3762,  78.8309),
            ("Krishnagiri",           12.5186, 78.2137),
            ("Dharmapuri",            12.1277, 78.1580),
            ("Perambalur",            11.2333, 78.8833),
            ("Ariyalur",              11.1400, 79.0800),
            ("Nagapattinam",          10.7672, 79.8449),
            ("Tiruvarur",             10.7667, 79.6333),
            ("Villupuram",            11.9401, 79.4861),
            ("Kallakurichi",          11.7380, 78.9590),
            ("Ranipet",               12.9228, 79.3330),
            ("Tirupattur",            12.4960, 78.5730),
            ("Chengalpattu",          12.6921, 79.9762),
            ("Tenkasi",               8.9600,  77.3150),
            ("Tiruvannamalai",        12.2253, 79.0747),
            ("Nilgiris",              11.4916, 76.7337),
            ("Mayiladuthurai",        11.1035, 79.6510),
            ("Sivakasi",              9.4533,  77.7979),
            ("Paramakudi",            9.5167,  78.5833),
            ("Mettur",                11.7833, 77.8000),
            ("Bhavani",               11.4500, 77.6833),
            ("Gudiyatham",            12.9500, 78.8667),
        ]
        all_t = db.query(Transformer).order_by(Transformer.id).all()
        for i, t in enumerate(all_t):
            if i < len(tn_locations) and (t.latitude is None or t.latitude == 0):
                loc_name, lat, lng = tn_locations[i]
                t.location = f"{loc_name}, Tamil Nadu"
                t.latitude = lat
                t.longitude = lng
        db.commit()
    db.close()

@app.get("/")
def root():
    return {"status": "TransGuard AI running"}
