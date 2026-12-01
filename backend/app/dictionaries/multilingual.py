"""Multilingual keyword, synonym, city, and numeral dictionaries (EN / HI / MR / Mixed)."""

from typing import Dict, List, Tuple

# Devanagari digits to ASCII digits
DEVANAGARI_DIGITS = str.maketrans("०१२३४५६७८९", "0123456789")

# Common Hindi/Marathi number words
NUMBER_WORDS: Dict[str, int] = {
    "one": 1, "two": 2, "three": 3, "four": 4, "five": 5,
    "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10,
    "एक": 1, "दो": 2, "दोन": 2, "तीन": 3, "चार": 4,
    "पांच": 5, "पाँच": 5, "पाच": 5, "छह": 6, "सहा": 6,
    "सात": 7, "आठ": 8, "नौ": 9, "नऊ": 9, "दस": 10, "दहा": 10,
    "ek": 1, "do": 2, "don": 2, "teen": 3, "tin": 3, "char": 4, "paanch": 5, "pach": 5,
}

# Category canonical IDs -> multilingual keywords, synonyms, and transliterations
CATEGORY_KEYWORDS: Dict[str, List[str]] = {
    "construction": [
        "construction", "labour", "labor", "labourer", "laborer", "helper", "mason", "mistry",
        "rajmistri", "majdoor", "mazdoor", "majduri", "mazduri", "bandhkam", "kadiya",
        "मजदूर", "मजदूरी", "मज़दूर", "मज़दूरी", "निर्माण", "राजमिस्त्री", "मिस्त्री", "हेल्पर",
        "बांधकाम", "मजूर", "गवंडी", "सेंट्रिंग",
    ],
    "electrician": [
        "electrician", "electrical", "wiring", "wireman", "bijli", "bijali", "light",
        "बिजली", "इलेक्ट्रीशियन", "इलेक्ट्रिशियन", "वायरमन", "वीज", "इलेक्ट्रिक",
    ],
    "plumber": [
        "plumber", "plumbing", "pipe", "nal", "tap", "fitting",
        "प्लंबर", "प्लम्बर", "नल", "पाइप", "फिटिंग",
    ],
    "carpenter": [
        "carpenter", "carpentry", "wood", "furniture", "sutar", "badhai",
        "बढ़ई", "कारपेंटर", "सुतार", "फर्नीचर", "लकड़ी", "लाकूड",
    ],
    "domestic_help": [
        "domestic", "domestic help", "domestic helper", "maid", "housemaid", "cleaning",
        "safai", "gharelu", "gharkam", "kamwali", "bhandi", "jhadu", "pocha",
        "घरेलू काम", "घरेलू", "घरकाम", "सफाई", "साफसफाई", "झाड़ू", "पोछा", "कामवाली", "बाई",
    ],
    "delivery": [
        "delivery", "courier", "parcel", "rider", "bike delivery", "food delivery",
        "डिलीवरी", "डिलिव्हरी", "पार्सल", "कूरियर", "डिलीवरी बॉय",
    ],
    "warehouse": [
        "warehouse", "godown", "packing", "loader", "loading", "unloading", "sorting", "stock",
        "गोदाम", "वेयरहाउस", "पैकिंग", "लोडिंग", "अनलोडिंग", "माल",
    ],
    "driver": [
        "driver", "driving", "tempo", "truck", "car driver", "auto", "chalan",
        "ड्राइवर", "चालक", "टेम्पो", "गाड़ी", "गाडी", "ड्रायव्हर",
    ],
    "security_guard": [
        "security", "guard", "watchman", "chowkidar", "rakshak",
        "सिक्योरिटी", "गार्ड", "चौकीदार", "वॉचमैन", "सुरक्षा", "सुरक्षा रक्षक",
    ],
    "shop_assistant": [
        "shop", "shop assistant", "sales", "retail", "store", "dukan", "counter", "bill",
        "दुकान", "सेल्स", "शॉप", "काउंटर", "स्टोर", "दुकानदार",
    ],
    "agriculture": [
        "agriculture", "farm", "farming", "kheti", "sheti", "harvest", "kisan", "shekari",
        "खेती", "कृषि", "शेती", "शेतमजूर", "फसल", "किसान",
    ],
    "painter": [
        "painter", "painting", "whitewash", "putty", "rang", "rangai",
        "पेंटर", "पेंटिंग", "रंगाई", "पुताई", "रंगकाम",
    ],
    "cook": [
        "cook", "cooking", "kitchen", "chef", "rasoi", "khana", "swayampak", "dhaba",
        "रसोइया", "खाना", "कुक", "किचन", "स्वयंपाक", "आचारी", "ढाबा",
    ],
    "general_labour": [
        "general", "any work", "kaam", "kam", "helper", "daily wage", "rojgar",
        "काम", "रोजगार", "रोजंदारी", "दैनिक",
    ],
}

# Canonical titles for display when inferred
CATEGORY_DEFAULT_TITLES: Dict[str, str] = {
    "construction": "Construction Worker",
    "electrician": "Electrician",
    "plumber": "Plumber",
    "carpenter": "Carpenter",
    "domestic_help": "Domestic Helper",
    "delivery": "Delivery Worker",
    "warehouse": "Warehouse Helper",
    "driver": "Driver",
    "security_guard": "Security Guard",
    "shop_assistant": "Shop Assistant",
    "agriculture": "Agricultural Worker",
    "painter": "Painter",
    "cook": "Kitchen Helper / Cook",
    "general_labour": "Daily-Wage Helper",
}

# City catalog with coordinates and multilingual aliases
CITY_ALIASES: Dict[str, Tuple[str, float, float, List[str]]] = {
    "Pune": ("Pune", 18.5204, 73.8567, ["pune", "पुणे", "पुना", "poona", "pimpri", "chinchwad", "hadapsar", "kothrud"]),
    "Mumbai": ("Mumbai", 19.0760, 72.8777, ["mumbai", "मुंबई", "बंबई", "bombay", "andheri", "thane", "bandra", "dadar", "kurla"]),
    "Nashik": ("Nashik", 19.9975, 73.7898, ["nashik", "nasik", "नाशिक", "नासिक", "satpur", "ambad"]),
    "Shirpur": ("Shirpur", 21.3489, 74.8806, ["shirpur", "शिरपूर", "शिरपुर", "shirpur-warwade"]),
    "Dhule": ("Dhule", 20.9042, 74.7749, ["dhule", "धुळे", "धुले", "dhulia"]),
    "Nagpur": ("Nagpur", 21.1458, 79.0882, ["nagpur", "नागपूर", "नागपुर", "sitabuldi", "hingna"]),
    "Bengaluru": ("Bengaluru", 12.9716, 77.5946, ["bengaluru", "bangalore", "बेंगलुरु", "बंगलोर", "बेंगळुरू", "whitefield", "electronic city"]),
}

DAILY_WAGE_TERMS = [
    "per day", "/day", "daily", "roj", "roz", "din", "प्रतिदिन", "रोज", "दररोज", "रोजंदारी", "दिहाड़ी", "एका दिवसाचे",
]

MONTHLY_WAGE_TERMS = [
    "per month", "/month", "monthly", "mahina", "mahine", "महीना", "महीने", "महिन्याला", "मासिक", "दरमहा",
]

HOURLY_WAGE_TERMS = [
    "per hour", "/hour", "hourly", "ghanta", "घंटा", "तास",
]

EMPLOYMENT_TYPE_TERMS: Dict[str, List[str]] = {
    "daily": ["daily", "roj", "roz", "dihadi", "रोज", "दैनिक", "रोजंदारी", "दिहाड़ी"],
    "temporary": ["temporary", "temp", "contract", "few days", "अस्थायी", "तात्पुरते", "ठेका", "सप्ताह"],
    "permanent": ["permanent", "full time", "full-time", "regular", "monthly", "स्थायी", "कायमस्वरूपी", "पक्का", "नियमित"],
}

AVAILABILITY_TODAY_TERMS = ["today", "immediately", "urgent", "abhi", "aaj", "आज", "अभी", "तुरंत", "आत्ता", "तातडीने"]
AVAILABILITY_TOMORROW_TERMS = ["tomorrow", "kal", "udya", "कल", "उद्या"]

EMPLOYER_INTENT_MARKERS = [
    "chahiye", "need workers", "hiring", "looking for", "required", "vacancies", "vacancy",
    "doonga", "dunga", "denge", "dega", "पाहिजेत", "हवे आहेत", "देईन", "दूंगा", "कामगार चाहिए", "मजदूर चाहिए",
]

WORKER_INTENT_MARKERS = [
    "mujhe kaam", "chahiye kaam", "find", "search", "looking for work", "kaam chahiye",
    "मजदूरी का काम", "काम चाहिए", "काम पाहिजे", "काम हवा", "काम शोधा", "near me", "आसपास", "जवळ",
]
