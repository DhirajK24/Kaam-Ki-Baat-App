"""Idempotent demo database seeding for KaamKiBaat."""

from datetime import date, timedelta
from typing import Dict, List, Tuple

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Application, EmployerProfile, Job, SavedJob, User, WorkerProfile


EMPLOYERS_DATA: List[Dict[str, object]] = [
    {"name": "Suresh Patil", "business": "Sahyadri Infra Builders (Demo)", "type": "Construction Contractor", "city": "Pune", "lat": 18.5284, "lon": 73.8487, "desc": "Residential and commercial site work across Pune."},
    {"name": "Meena Deshmukh", "business": "Shree Ganesh Electricals (Demo)", "type": "Electrical Services", "city": "Shirpur", "lat": 21.3512, "lon": 74.8825, "desc": "House wiring, shop fitting, and maintenance."},
    {"name": "Vikram Sharma", "business": "Metro Swift Logistics (Demo)", "type": "Warehouse & Logistics", "city": "Mumbai", "lat": 19.1136, "lon": 72.8697, "desc": "Sorting, packing, and dispatch hub in Andheri East."},
    {"name": "Kiran Agarwal", "business": "Khandesh Kirana Mart (Demo)", "type": "Retail Shop", "city": "Dhule", "lat": 20.9022, "lon": 74.7772, "desc": "Wholesale and retail grocery store."},
    {"name": "Anjali Kulkarni", "business": "Kulkarni Household (Demo)", "type": "Household", "city": "Pune", "lat": 18.5074, "lon": 73.8077, "desc": "Family home in Kothrud looking for reliable help."},
    {"name": "Rajeshwar Nair", "business": "Godavari Parcel Express (Demo)", "type": "Delivery Fleet", "city": "Nashik", "lat": 19.9942, "lon": 73.7921, "desc": "Local parcel and grocery last-mile delivery."},
    {"name": "Prakash Choudhary", "business": "Orange City Decor & Paints (Demo)", "type": "Painting & Renovation", "city": "Nagpur", "lat": 21.1498, "lon": 79.0806, "desc": "Interior and exterior building painting contractor."},
    {"name": "Harish Vishwakarma", "business": "Narmada Woodcraft (Demo)", "type": "Carpentry Workshop", "city": "Shirpur", "lat": 21.3455, "lon": 74.8768, "desc": "Custom doors, cupboards, and furniture fitting."},
    {"name": "Deepak Gowda", "business": "Nandi Facility Guards (Demo)", "type": "Facility & Security", "city": "Bengaluru", "lat": 12.9698, "lon": 77.7499, "desc": "Apartment and commercial gate security services."},
    {"name": "Savita Jadhav", "business": "Tapi Agro & Cold Store (Demo)", "type": "Agriculture & Storage", "city": "Nashik", "lat": 20.0059, "lon": 73.7604, "desc": "Seasonal sorting, loading, and farm support."},
]

WORKERS_DATA: List[Dict[str, object]] = [
    {"name": "Ramesh Pawar", "lang": "hi-IN", "city": "Pune", "lat": 18.5204, "lon": 73.8567, "skills": "construction,helper,loading,masonry", "exp": 3, "wage": 750, "freq": "daily", "desc": "Experienced site helper and cement mixing worker."},
    {"name": "Sunita More", "lang": "mr-IN", "city": "Pune", "lat": 18.5112, "lon": 73.8155, "skills": "domestic_help,cleaning,cooking", "exp": 4, "wage": 600, "freq": "daily", "desc": "Dependable house cleaning and kitchen assistant."},
    {"name": "Mahesh Sonawane", "lang": "mr-IN", "city": "Shirpur", "lat": 21.3489, "lon": 74.8806, "skills": "electrician,wiring,fan_repair", "exp": 5, "wage": 950, "freq": "daily", "desc": "ITI wireman skilled in domestic and shop wiring."},
    {"name": "Imran Shaikh", "lang": "hi-IN", "city": "Mumbai", "lat": 19.1075, "lon": 72.8781, "skills": "warehouse,packing,delivery", "exp": 2, "wage": 700, "freq": "daily", "desc": "Fast parcel sorter and godown helper."},
    {"name": "Ganesh Bhosale", "lang": "mr-IN", "city": "Nashik", "lat": 19.9975, "lon": 73.7898, "skills": "delivery,driver,two_wheeler", "exp": 3, "wage": 850, "freq": "daily", "desc": "Valid license holder for city parcel delivery."},
    {"name": "Kavita Salve", "lang": "mr-IN", "city": "Dhule", "lat": 20.9042, "lon": 74.7749, "skills": "shop_assistant,packing,billing", "exp": 2, "wage": 11500, "freq": "monthly", "desc": "Friendly retail helper familiar with Hindi and Marathi."},
    {"name": "Santosh Verma", "lang": "hi-IN", "city": "Nagpur", "lat": 21.1458, "lon": 79.0882, "skills": "painter,putty,whitewash", "exp": 6, "wage": 850, "freq": "daily", "desc": "Wall putty, primer, and exterior paint specialist."},
    {"name": "Kailash Mistri", "lang": "hi-IN", "city": "Shirpur", "lat": 21.3461, "lon": 74.8790, "skills": "carpenter,furniture,door_fitting", "exp": 7, "wage": 1100, "freq": "daily", "desc": "Door frame and wooden wardrobe craftsman."},
    {"name": "Manoj Kumar", "lang": "en-IN", "city": "Bengaluru", "lat": 12.9716, "lon": 77.5946, "skills": "security_guard,night_shift", "exp": 4, "wage": 16000, "freq": "monthly", "desc": "Alert gate security guard for apartments and offices."},
    {"name": "Laxmi Ahire", "lang": "mr-IN", "city": "Nashik", "lat": 20.0010, "lon": 73.7712, "skills": "agriculture,sorting,harvesting", "exp": 5, "wage": 550, "freq": "daily", "desc": "Seasonal crop grading and farm support worker."},
]


def _jobs_catalog(today_str: str, tomorrow_str: str) -> List[Tuple[int, Dict[str, object]]]:
    """40 realistic demo jobs mapped by employer index (0..9)."""
    return [
        # Pune (Employer 0 & 4)
        (0, {"title": "Construction Helper", "category": "construction", "city": "Pune", "locality": "Shivajinagar", "lat": 18.5308, "lon": 73.8475, "wage": 800, "freq": "daily", "type": "daily", "vac": 5, "skills": "construction,helper,cement", "exp": "No prior experience needed", "start": today_str, "t1": "09:00 AM", "t2": "06:00 PM", "desc": "Assist masons with material shifting, sand sieving, and site cleanup at Shivajinagar residential project."}),
        (0, {"title": "Mason / Rajmistri", "category": "construction", "city": "Pune", "locality": "Hadapsar", "lat": 18.5089, "lon": 73.9259, "wage": 1150, "freq": "daily", "type": "temporary", "vac": 2, "skills": "masonry,brickwork,plaster", "exp": "2+ years", "start": tomorrow_str, "t1": "08:30 AM", "t2": "05:30 PM", "desc": "Brickwork and wall plastering for commercial complex in Hadapsar."}),
        (0, {"title": "Centering & Steel Helper", "category": "construction", "city": "Pune", "locality": "Hinjewadi", "lat": 18.5913, "lon": 73.7389, "wage": 850, "freq": "daily", "type": "daily", "vac": 4, "skills": "construction,centering,bar_bending", "exp": "1 year", "start": today_str, "t1": "09:00 AM", "t2": "06:00 PM", "desc": "Support slab shuttering and steel rod tying team."}),
        (0, {"title": "Plumber Assistant", "category": "plumber", "city": "Pune", "locality": "Wakad", "lat": 18.5987, "lon": 73.7688, "wage": 750, "freq": "daily", "type": "daily", "vac": 2, "skills": "plumber,pipe,fitting", "exp": "6 months", "start": tomorrow_str, "t1": "09:30 AM", "t2": "06:30 PM", "desc": "PVC bathroom pipe fitting and leak inspection support."}),
        (4, {"title": "Domestic Helper (Cleaning & Dishes)", "category": "domestic_help", "city": "Pune", "locality": "Kothrud", "lat": 18.5074, "lon": 73.8077, "wage": 600, "freq": "daily", "type": "permanent", "vac": 1, "skills": "domestic_help,cleaning", "exp": "1+ year", "start": tomorrow_str, "t1": "08:00 AM", "t2": "12:00 PM", "desc": "Morning sweeping, mopping, and utensil cleaning in a 2BHK home."}),
        (4, {"title": "Home Cook (Morning & Evening)", "category": "cook", "city": "Pune", "locality": "Karve Nagar", "lat": 18.4910, "lon": 73.8211, "wage": 9500, "freq": "monthly", "type": "permanent", "vac": 1, "skills": "cook,khana,rotis", "exp": "2+ years", "start": tomorrow_str, "t1": "07:30 AM", "t2": "10:30 AM", "desc": "Prepare simple vegetarian Maharashtrian meals for a family of four."}),
        (0, {"title": "Site Painter Helper", "category": "painter", "city": "Pune", "locality": "Baner", "lat": 18.5590, "lon": 73.7868, "wage": 780, "freq": "daily", "type": "temporary", "vac": 3, "skills": "painter,sanding,putty", "exp": "Fresher welcome", "start": today_str, "t1": "09:00 AM", "t2": "06:00 PM", "desc": "Wall scraping, primer coat, and exterior roll painting."}),
        (4, {"title": "Apartment Night Security Guard", "category": "security_guard", "city": "Pune", "locality": "Kothrud", "lat": 18.5091, "lon": 73.8124, "wage": 14000, "freq": "monthly", "type": "permanent", "vac": 2, "skills": "security_guard,gate_register", "exp": "1+ year", "start": tomorrow_str, "t1": "08:00 PM", "t2": "08:00 AM", "desc": "Gate monitoring and visitor log entry for residential society."}),

        # Shirpur (Employer 1 & 7)
        (1, {"title": "Electrician", "category": "electrician", "city": "Shirpur", "locality": "Main Road", "lat": 21.3498, "lon": 74.8812, "wage": 1000, "freq": "daily", "type": "daily", "vac": 2, "skills": "electrician,wiring,switchboard", "exp": "2+ years", "start": today_str, "t1": "09:00 AM", "t2": "06:30 PM", "desc": "House and commercial shop wiring, MCB box installation, and fault repair."}),
        (1, {"title": "Electrical Wireman Helper", "category": "electrician", "city": "Shirpur", "locality": "Karvand Naka", "lat": 21.3530, "lon": 74.8860, "wage": 650, "freq": "daily", "type": "daily", "vac": 3, "skills": "electrician,helper,conduit", "exp": "Fresher welcome", "start": tomorrow_str, "t1": "09:00 AM", "t2": "06:00 PM", "desc": "Assist senior electrician with wall chasing, conduit pipes, and tool handling."}),
        (1, {"title": "Solar Panel Installation Helper", "category": "electrician", "city": "Shirpur", "locality": "MIDC Area", "lat": 21.3390, "lon": 74.8720, "wage": 750, "freq": "daily", "type": "temporary", "vac": 4, "skills": "electrician,mounting,solar", "exp": "6 months", "start": tomorrow_str, "t1": "08:30 AM", "t2": "05:30 PM", "desc": "Rooftop solar frame mounting and DC cable routing support."}),
        (7, {"title": "Carpenter (Door & Cupboard)", "category": "carpenter", "city": "Shirpur", "locality": "Nimzari Naka", "lat": 21.3455, "lon": 74.8768, "wage": 1200, "freq": "daily", "type": "temporary", "vac": 2, "skills": "carpenter,furniture,wood", "exp": "3+ years", "start": today_str, "t1": "09:00 AM", "t2": "06:30 PM", "desc": "Plywood wardrobe assembly, hinge fitting, and laminate work."}),
        (7, {"title": "Woodshop Polish Helper", "category": "carpenter", "city": "Shirpur", "locality": "Nimzari Naka", "lat": 21.3460, "lon": 74.8775, "wage": 650, "freq": "daily", "type": "daily", "vac": 2, "skills": "carpenter,polishing,sanding", "exp": "Fresher welcome", "start": tomorrow_str, "t1": "09:00 AM", "t2": "06:00 PM", "desc": "Wood sanding and varnish preparation in carpentry workshop."}),
        (7, {"title": "Building Construction Labour", "category": "construction", "city": "Shirpur", "locality": "Shirpur Bus Stand", "lat": 21.3480, "lon": 74.8801, "wage": 650, "freq": "daily", "type": "daily", "vac": 6, "skills": "construction,labour,loading", "exp": "No prior experience needed", "start": today_str, "t1": "08:30 AM", "t2": "05:30 PM", "desc": "Daily brick shifting and mortar mixing for local shop construction."}),

        # Mumbai (Employer 2)
        (2, {"title": "Warehouse Helper", "category": "warehouse", "city": "Mumbai", "locality": "Andheri East", "lat": 19.1136, "lon": 72.8697, "wage": 700, "freq": "daily", "type": "daily", "vac": 8, "skills": "warehouse,packing,sorting", "exp": "Fresher welcome", "start": today_str, "t1": "09:00 AM", "t2": "06:00 PM", "desc": "Scan, pack, and stack FMCG cartons inside Andheri East fulfillment hub."}),
        (2, {"title": "Godown Loader & Unloader", "category": "warehouse", "city": "Mumbai", "locality": "Bhiwandi Road", "lat": 19.2813, "lon": 73.0483, "wage": 800, "freq": "daily", "type": "daily", "vac": 6, "skills": "warehouse,loading,unloading", "exp": "6 months", "start": today_str, "t1": "08:00 AM", "t2": "05:00 PM", "desc": "Load and unload tempo consignments safely with trolley support."}),
        (2, {"title": "Tempo Delivery Driver", "category": "driver", "city": "Mumbai", "locality": "Kurla West", "lat": 19.0726, "lon": 72.8794, "wage": 18000, "freq": "monthly", "type": "permanent", "vac": 2, "skills": "driver,tempo,license", "exp": "2+ years + LMV license", "start": tomorrow_str, "t1": "07:30 AM", "t2": "05:30 PM", "desc": "Commercial mini-tempo route delivery across central Mumbai hubs."}),
        (2, {"title": "Courier Parcel Rider", "category": "delivery", "city": "Mumbai", "locality": "Dadar", "lat": 19.0178, "lon": 72.8478, "wage": 950, "freq": "daily", "type": "daily", "vac": 5, "skills": "delivery,two_wheeler,parcel", "exp": "Two-wheeler license", "start": today_str, "t1": "08:30 AM", "t2": "06:30 PM", "desc": "Local e-commerce parcel drops within a 5 km Dadar beat."}),
        (2, {"title": "Warehouse Housekeeping Cleaner", "category": "domestic_help", "city": "Mumbai", "locality": "Andheri East", "lat": 19.1155, "lon": 72.8715, "wage": 650, "freq": "daily", "type": "permanent", "vac": 2, "skills": "cleaning,safai,housekeeping", "exp": "Fresher welcome", "start": tomorrow_str, "t1": "07:00 AM", "t2": "03:00 PM", "desc": "Keep warehouse floors, packing bays, and office rooms clean."}),

        # Dhule (Employer 3)
        (3, {"title": "Shop Assistant", "category": "shop_assistant", "city": "Dhule", "locality": "Agra Road", "lat": 20.9022, "lon": 74.7772, "wage": 12000, "freq": "monthly", "type": "permanent", "vac": 2, "skills": "shop_assistant,customer_service,packing", "exp": "Fresher welcome", "start": tomorrow_str, "t1": "09:30 AM", "t2": "08:30 PM", "desc": "Assist customers, weigh grocery items, and restock shelves at retail mart."}),
        (3, {"title": "Kirana Delivery Boy (Cycle/Bike)", "category": "delivery", "city": "Dhule", "locality": "Deopur", "lat": 20.9132, "lon": 74.7695, "wage": 600, "freq": "daily", "type": "daily", "vac": 3, "skills": "delivery,local_routes", "exp": "No prior experience needed", "start": today_str, "t1": "09:00 AM", "t2": "07:00 PM", "desc": "Deliver neighborhood grocery orders in Deopur and Agra Road."}),
        (3, {"title": "Store Stock Packer", "category": "warehouse", "city": "Dhule", "locality": "Sakri Road", "lat": 20.8965, "lon": 74.7690, "wage": 550, "freq": "daily", "type": "daily", "vac": 3, "skills": "packing,sorting,warehouse", "exp": "Fresher welcome", "start": tomorrow_str, "t1": "09:00 AM", "t2": "06:00 PM", "desc": "Pack grain and pulse bags in 1kg and 5kg retail packs."}),
        (3, {"title": "Commercial Shop Electrician", "category": "electrician", "city": "Dhule", "locality": "Station Road", "lat": 20.9010, "lon": 74.7820, "wage": 900, "freq": "daily", "type": "temporary", "vac": 1, "skills": "electrician,led_lights,wiring", "exp": "1+ year", "start": tomorrow_str, "t1": "10:00 AM", "t2": "06:00 PM", "desc": "Install LED tube fixtures and inverter backup line for retail counter."}),

        # Nashik (Employer 5 & 9)
        (5, {"title": "Delivery Worker", "category": "delivery", "city": "Nashik", "locality": "College Road", "lat": 20.0052, "lon": 73.7654, "wage": 900, "freq": "daily", "type": "daily", "vac": 6, "skills": "delivery,parcel,bike", "exp": "Valid driving license", "start": today_str, "t1": "08:30 AM", "t2": "06:00 PM", "desc": "Same-day parcel delivery across College Road and Gangapur Road."}),
        (5, {"title": "Hub Sorting Helper", "category": "warehouse", "city": "Nashik", "locality": "Satpur MIDC", "lat": 20.0040, "lon": 73.7320, "wage": 700, "freq": "daily", "type": "daily", "vac": 4, "skills": "warehouse,sorting,loading", "exp": "Fresher welcome", "start": today_str, "t1": "07:00 AM", "t2": "03:30 PM", "desc": "Morning parcel sorting by pin code and route bags."}),
        (5, {"title": "Light Van Driver", "category": "driver", "city": "Nashik", "locality": "Ambad MIDC", "lat": 19.9560, "lon": 73.7495, "wage": 16500, "freq": "monthly", "type": "permanent", "vac": 1, "skills": "driver,van,license", "exp": "2+ years", "start": tomorrow_str, "t1": "08:00 AM", "t2": "06:00 PM", "desc": "Pickup parcels from Nashik industrial estate and drop at main hub."}),
        (9, {"title": "Agricultural Grading & Farm Helper", "category": "agriculture", "city": "Nashik", "locality": "Panchavati", "lat": 20.0085, "lon": 73.7950, "wage": 600, "freq": "daily", "type": "temporary", "vac": 8, "skills": "agriculture,grading,crates", "exp": "Fresher welcome", "start": today_str, "t1": "07:30 AM", "t2": "04:30 PM", "desc": "Grade onions and grapes into export crates at cold store."}),
        (9, {"title": "Cold Storage Loader", "category": "general_labour", "city": "Nashik", "locality": "Adgaon", "lat": 20.0365, "lon": 73.8460, "wage": 700, "freq": "daily", "type": "daily", "vac": 4, "skills": "loading,general_labour,crates", "exp": "No prior experience needed", "start": tomorrow_str, "t1": "08:00 AM", "t2": "05:00 PM", "desc": "Move produce crates between weighing area and cold storage chambers."}),

        # Nagpur (Employer 6)
        (6, {"title": "Painter", "category": "painter", "city": "Nagpur", "locality": "Dharampeth", "lat": 21.1422, "lon": 79.0598, "wage": 850, "freq": "daily", "type": "temporary", "vac": 4, "skills": "painter,putty,brush", "exp": "1+ year", "start": today_str, "t1": "09:00 AM", "t2": "06:00 PM", "desc": "Interior wall putty, sanding, and emulsion painting for 3 flats."}),
        (6, {"title": "Waterproofing & Exterior Painter", "category": "painter", "city": "Nagpur", "locality": "Sitabuldi", "lat": 21.1458, "lon": 79.0882, "wage": 950, "freq": "daily", "type": "temporary", "vac": 2, "skills": "painter,exterior,waterproofing", "exp": "2+ years", "start": tomorrow_str, "t1": "08:30 AM", "t2": "05:30 PM", "desc": "Terrace waterproof coat and exterior wall weather-coat painting."}),
        (6, {"title": "Renovation Plumbing Technician", "category": "plumber", "city": "Nagpur", "locality": "Hingna Road", "lat": 21.1180, "lon": 79.0150, "wage": 950, "freq": "daily", "type": "daily", "vac": 2, "skills": "plumber,bathroom_fitting,cpvc", "exp": "2+ years", "start": tomorrow_str, "t1": "09:00 AM", "t2": "06:00 PM", "desc": "Replace taps, shower mixers, and washbasin drain lines."}),
        (6, {"title": "Site Daily Helper", "category": "construction", "city": "Nagpur", "locality": "Manish Nagar", "lat": 21.0890, "lon": 79.0670, "wage": 650, "freq": "daily", "type": "daily", "vac": 5, "skills": "construction,helper,cleanup", "exp": "Fresher welcome", "start": today_str, "t1": "09:00 AM", "t2": "06:00 PM", "desc": "Material carrying and debris clearing during flat renovation."}),

        # Bengaluru (Employer 8)
        (8, {"title": "Security Guard (Day Shift)", "category": "security_guard", "city": "Bengaluru", "locality": "Whitefield", "lat": 12.9698, "lon": 77.7499, "wage": 17000, "freq": "monthly", "type": "permanent", "vac": 3, "skills": "security_guard,visitor_log", "exp": "1+ year", "start": tomorrow_str, "t1": "08:00 AM", "t2": "08:00 PM", "desc": "Main gate entry verification and parcel desk coordination for tech park apartment."}),
        (8, {"title": "Facility Cleaning Helper", "category": "domestic_help", "city": "Bengaluru", "locality": "Indiranagar", "lat": 12.9784, "lon": 77.6408, "wage": 700, "freq": "daily", "type": "permanent", "vac": 3, "skills": "cleaning,housekeeping,safai", "exp": "Fresher welcome", "start": today_str, "t1": "07:30 AM", "t2": "03:30 PM", "desc": "Common corridor sweeping, lift wiping, and lobby maintenance."}),
        (8, {"title": "Office Pantry & Kitchen Helper", "category": "cook", "city": "Bengaluru", "locality": "Electronic City", "lat": 12.8452, "lon": 77.6602, "wage": 15000, "freq": "monthly", "type": "permanent", "vac": 2, "skills": "cook,tea_coffee,kitchen", "exp": "6 months", "start": tomorrow_str, "t1": "08:30 AM", "t2": "05:30 PM", "desc": "Prepare tea/coffee and assist canteen cook with vegetable chopping."}),
        (8, {"title": "Personal Car Driver", "category": "driver", "city": "Bengaluru", "locality": "Koramangala", "lat": 12.9352, "lon": 77.6245, "wage": 20000, "freq": "monthly", "type": "permanent", "vac": 1, "skills": "driver,car,automatic", "exp": "3+ years + valid DL", "start": tomorrow_str, "t1": "09:00 AM", "t2": "07:00 PM", "desc": "Office commute and family errands within Bengaluru city."}),

        # Additional cross-city jobs to reach 40
        (0, {"title": "Road & Trench Daily Labour", "category": "general_labour", "city": "Pune", "locality": "Pimpri", "lat": 18.6298, "lon": 73.7997, "wage": 750, "freq": "daily", "type": "daily", "vac": 6, "skills": "general_labour,digging,loading", "exp": "No prior experience needed", "start": today_str, "t1": "08:30 AM", "t2": "05:30 PM", "desc": "Cable trenching support and backfilling along Pimpri road stretch."}),
        (1, {"title": "Shop Counter Assistant", "category": "shop_assistant", "city": "Shirpur", "locality": "Subhash Chowk", "lat": 21.3490, "lon": 74.8835, "wage": 10500, "freq": "monthly", "type": "permanent", "vac": 1, "skills": "shop_assistant,hardware,inventory", "exp": "Fresher welcome", "start": tomorrow_str, "t1": "09:30 AM", "t2": "08:00 PM", "desc": "Hand over electrical switches, wires, and fans to walk-in customers."}),
        (5, {"title": "Restaurant Kitchen Helper", "category": "cook", "city": "Nashik", "locality": "CBS", "lat": 19.9975, "lon": 73.7898, "wage": 650, "freq": "daily", "type": "permanent", "vac": 2, "skills": "cook,cutting,dishwashing", "exp": "Fresher welcome", "start": today_str, "t1": "10:00 AM", "t2": "09:00 PM", "desc": "Assist main cook with prep work and kitchen hygiene; meals provided."}),
        (9, {"title": "Farm Harvest Daily Worker", "category": "agriculture", "city": "Shirpur", "locality": "Tande Road", "lat": 21.3610, "lon": 74.8910, "wage": 550, "freq": "daily", "type": "temporary", "vac": 10, "skills": "agriculture,harvesting,weeding", "exp": "Fresher welcome", "start": today_str, "t1": "07:00 AM", "t2": "03:00 PM", "desc": "Cotton and banana field cleaning and harvest support."}),
    ]


def seed_demo_data(db: Session) -> Dict[str, int]:
    """Seed fictional demo users, profiles, jobs, and sample applications idempotently."""
    existing_jobs = db.execute(select(Job.id).limit(1)).first()
    if existing_jobs is not None:
        return {"seeded": 0}

    today_str = date.today().isoformat()
    tomorrow_str = (date.today() + timedelta(days=1)).isoformat()

    employer_users: List[User] = []
    for idx, emp in enumerate(EMPLOYERS_DATA, start=1):
        user = User(
            role="employer",
            name=str(emp["name"]),
            phone=f"00000-100{idx:02d}",
            preferred_language="mr-IN" if emp["city"] in {"Shirpur", "Dhule", "Nashik", "Pune"} else "hi-IN",
            city=str(emp["city"]),
            latitude=float(emp["lat"]),  # type: ignore[arg-type]
            longitude=float(emp["lon"]),  # type: ignore[arg-type]
            is_demo=True,
        )
        db.add(user)
        db.flush()
        db.add(
            EmployerProfile(
                user_id=user.id,
                business_name=str(emp["business"]),
                business_type=str(emp["type"]),
                description=str(emp["desc"]),
                city=str(emp["city"]),
            )
        )
        employer_users.append(user)

    worker_users: List[User] = []
    for idx, wrk in enumerate(WORKERS_DATA, start=1):
        user = User(
            role="worker",
            name=str(wrk["name"]),
            phone=f"00000-200{idx:02d}",
            preferred_language=str(wrk["lang"]),
            city=str(wrk["city"]),
            latitude=float(wrk["lat"]),  # type: ignore[arg-type]
            longitude=float(wrk["lon"]),  # type: ignore[arg-type]
            is_demo=True,
        )
        db.add(user)
        db.flush()
        db.add(
            WorkerProfile(
                user_id=user.id,
                skills=str(wrk["skills"]),
                experience_years=int(wrk["exp"]),  # type: ignore[arg-type]
                expected_wage=int(wrk["wage"]),  # type: ignore[arg-type]
                wage_frequency=str(wrk["freq"]),
                availability_date=today_str,
                profile_description=str(wrk["desc"]),
            )
        )
        worker_users.append(user)

    jobs_created: List[Job] = []
    for emp_idx, jdata in _jobs_catalog(today_str, tomorrow_str):
        emp_user = employer_users[emp_idx]
        job = Job(
            employer_id=emp_user.id,
            title=str(jdata["title"]),
            category=str(jdata["category"]),
            description=str(jdata["desc"]),
            city=str(jdata["city"]),
            locality=str(jdata["locality"]),
            latitude=float(jdata["lat"]),  # type: ignore[arg-type]
            longitude=float(jdata["lon"]),  # type: ignore[arg-type]
            wage_amount=int(jdata["wage"]),  # type: ignore[arg-type]
            wage_frequency=str(jdata["freq"]),
            employment_type=str(jdata["type"]),
            vacancies=int(jdata["vac"]),  # type: ignore[arg-type]
            skills_required=str(jdata["skills"]),
            experience_required=str(jdata["exp"]),
            start_date=str(jdata["start"]),
            work_start_time=str(jdata["t1"]),
            work_end_time=str(jdata["t2"]),
            contact_info=f"Demo Desk ({emp_user.phone})",
            status="open",
            is_demo=True,
        )
        db.add(job)
        jobs_created.append(job)

    db.flush()

    # Seed realistic sample applications across statuses
    sample_apps = [
        (jobs_created[0], worker_users[0], "applied", "I live nearby and can start from tomorrow morning."),
        (jobs_created[2], worker_users[0], "under_review", "3 years experience in slab and site helper work."),
        (jobs_created[4], worker_users[1], "accepted", "Available 8 AM to 12 PM daily."),
        (jobs_created[8], worker_users[2], "applied", "ITI certified wireman from Shirpur."),
        (jobs_created[14], worker_users[3], "under_review", "Worked in Bhiwandi godown earlier."),
        (jobs_created[23], worker_users[4], "accepted", "Own bike and valid DL available."),
        (jobs_created[28], worker_users[6], "rejected", "Available for Nagpur painting contract."),
    ]
    for job, worker, status, msg in sample_apps:
        db.add(
            Application(
                job_id=job.id,
                worker_id=worker.id,
                message=msg,
                availability_date=today_str,
                status=status,
            )
        )

    # Seed a couple saved jobs for default demo worker
    db.add(SavedJob(worker_id=worker_users[0].id, job_id=jobs_created[1].id))
    db.add(SavedJob(worker_id=worker_users[0].id, job_id=jobs_created[6].id))

    db.commit()
    return {
        "employers": len(employer_users),
        "workers": len(worker_users),
        "jobs": len(jobs_created),
        "applications": len(sample_apps),
    }
