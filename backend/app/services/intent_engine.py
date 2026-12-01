"""Deterministic multilingual intent extraction engine (EN / HI / MR / Mixed)."""

from dataclasses import dataclass, field
from datetime import date, timedelta
from difflib import SequenceMatcher
import re
from typing import Any, Dict, List, Optional, Set, Tuple
import unicodedata

from app.dictionaries.multilingual import (
    AVAILABILITY_TODAY_TERMS,
    AVAILABILITY_TOMORROW_TERMS,
    CATEGORY_DEFAULT_TITLES,
    CATEGORY_KEYWORDS,
    CITY_ALIASES,
    DAILY_WAGE_TERMS,
    DEVANAGARI_DIGITS,
    EMPLOYER_INTENT_MARKERS,
    EMPLOYMENT_TYPE_TERMS,
    HOURLY_WAGE_TERMS,
    MONTHLY_WAGE_TERMS,
    NUMBER_WORDS,
    WORKER_INTENT_MARKERS,
)


STOPWORDS: Set[str] = {
    "i", "me", "my", "need", "want", "work", "job", "jobs", "for", "in", "at", "from", "to", "and",
    "the", "a", "an", "is", "are", "with", "near", "per", "rs", "inr", "rupees", "rupaye",
    "मुझे", "मुझको", "मेरा", "मेरी", "को", "में", "से", "तक", "का", "की", "के", "है", "हैं", "चाहिए",
    "काम", "रुपये", "रुपए", "बजे", "सुबह", "शाम", "वाला", "वाली", "दे", "दूंगा", "देंगे",
    "मला", "माझा", "माझी", "मध्ये", "पासून", "ते", "साठी", "आहे", "आहेत", "पाहिजे", "पाहिजेत", "हवे", "हवा",
    "रुपये", "वाजता", "सकाळी", "संध्याकाळी", "देईन", "चे", "ची", "चा",
    "mujhe", "chahiye", "kaam", "mein", "me", "se", "tak", "rupaye", "baje", "hai", "ka", "ke", "ki",
}


def normalize_text(text: str) -> str:
    """Normalize Unicode (NFKC), convert Devanagari digits, lowercase, and collapse whitespace."""
    normalized = unicodedata.normalize("NFKC", text or "")
    normalized = normalized.translate(DEVANAGARI_DIGITS)
    normalized = normalized.lower()
    normalized = re.sub(r"[।.,!?;:\"'()\[\]{}]+", " ", normalized)
    normalized = re.sub(r"\s+", " ", normalized).strip()
    return normalized


def _tokenize(text: str) -> List[str]:
    return [t for t in re.split(r"[\s,/|]+", text) if t]


def _fuzzy_match(token: str, candidates: List[str], threshold: float = 0.84) -> bool:
    if len(token) < 4:
        return False
    for cand in candidates:
        if len(cand) >= 4 and SequenceMatcher(None, token, cand).ratio() >= threshold:
            return True
    return False


def _extract_category(norm_text: str, tokens: List[str]) -> Tuple[Optional[str], List[str]]:
    """Return best matching canonical category and matched keywords."""
    scores: Dict[str, int] = {}
    matched_terms: List[str] = []

    for category, keywords in CATEGORY_KEYWORDS.items():
        cat_score = 0
        for kw in keywords:
            if " " in kw:
                if kw in norm_text:
                    cat_score += 3
                    matched_terms.append(kw)
            else:
                if kw in norm_text:
                    # Prefer whole-token or Devanagari prefix match (e.g., इलेक्ट्रिशियनचे)
                    if any(t == kw or t.startswith(kw) for t in tokens):
                        cat_score += 3
                    else:
                        cat_score += 2
                    matched_terms.append(kw)
                elif any(_fuzzy_match(tok, [kw]) for tok in tokens):
                    cat_score += 1
                    matched_terms.append(kw)
        if cat_score > 0:
            scores[category] = cat_score

    if not scores:
        return None, []
    # Prefer specific category over general_labour if another category matched
    specific = {k: v for k, v in scores.items() if k != "general_labour"}
    chosen_pool = specific if specific else scores
    best_cat = max(chosen_pool.items(), key=lambda item: item[1])[0]
    return best_cat, matched_terms


def _extract_city(norm_text: str, tokens: List[str]) -> Tuple[Optional[str], List[str]]:
    matched: List[str] = []
    for canonical, (_, _, _, aliases) in CITY_ALIASES.items():
        for alias in aliases:
            if alias in norm_text:
                if any(t == alias or t.startswith(alias) for t in tokens) or " " in alias:
                    matched.append(alias)
                    return canonical, matched
                matched.append(alias)
                return canonical, matched
        for tok in tokens:
            if _fuzzy_match(tok, aliases, threshold=0.85):
                matched.append(tok)
                return canonical, matched
    return None, []


def _extract_wage_and_frequency(norm_text: str) -> Tuple[Optional[int], Optional[str], List[str]]:
    matched: List[str] = []
    freq: Optional[str] = None
    if any(t in norm_text for t in MONTHLY_WAGE_TERMS):
        freq = "monthly"
    elif any(t in norm_text for t in HOURLY_WAGE_TERMS):
        freq = "hourly"
    elif any(t in norm_text for t in DAILY_WAGE_TERMS):
        freq = "daily"

    # Match numbers near currency/wage words first
    currency_patterns = [
        r"(?:₹|rs\.?|inr)\s*(\d{2,6})",
        r"(\d{2,6})\s*(?:₹|rs\.?|inr|rupees|rupaye|रुपये|रुपए|रोज|दररोज|प्रतिदिन|महीना|महीने|mahine)",
        r"(?:रोज|प्रतिदिन|daily|wage|salary|पगार)\s*(\d{2,6})",
    ]
    for pat in currency_patterns:
        m = re.search(pat, norm_text)
        if m:
            val = int(m.group(1))
            matched.append(m.group(0).strip())
            if not freq:
                freq = "monthly" if val >= 4000 else "daily"
            return val, freq, matched

    # Support spoken "12000" or "700" standalone when >= 150 and not a time/distance
    for m in re.finditer(r"\b(\d{3,6})\b", norm_text):
        start, end = m.span()
        ctx = norm_text[max(0, start - 10):min(len(norm_text), end + 12)]
        if any(unit in ctx for unit in ["km", "किमी", "baje", "बजे", "am", "pm"]):
            continue
        val = int(m.group(1))
        if val >= 150:
            matched.append(m.group(1))
            if not freq:
                freq = "monthly" if val >= 4000 else "daily"
            return val, freq, matched

    return None, freq, matched


def _extract_vacancies(norm_text: str, tokens: List[str]) -> Tuple[Optional[int], List[str]]:
    matched: List[str] = []
    worker_nouns = (
        r"(?:workers?|helpers?|people|persons?|staff|vacancies|vacancy|labourers?|laborers?|"
        r"मजदूर|मज़दूर|मजूर|कामगार|लोग|हेल्पर|इलेक्ट्रीशियन|इलेक्ट्रिशियन|प्लंबर|पेंटर|ड्राइवर|गार्ड)"
    )
    m_digit = re.search(rf"\b(\d{{1,2}})\s+{worker_nouns}", norm_text)
    if m_digit:
        matched.append(m_digit.group(0))
        return max(1, int(m_digit.group(1))), matched

    # Word numbers before worker noun
    for idx, tok in enumerate(tokens[:-1]):
        if tok in NUMBER_WORDS:
            next_tok = tokens[idx + 1]
            if re.match(worker_nouns, next_tok) or any(
                next_tok.startswith(kw)
                for kws in CATEGORY_KEYWORDS.values()
                for kw in kws
                if len(kw) >= 3
            ):
                matched.append(f"{tok} {next_tok}")
                return NUMBER_WORDS[tok], matched
    return None, matched


def _format_hour(hour: int, meridiem_hint: Optional[str]) -> str:
    if meridiem_hint in ("pm", "evening", "night", "शाम", "संध्याकाळी", "दोपहर", "रात"):
        if hour < 12:
            hour += 12
    elif meridiem_hint in ("am", "morning", "सुबह", "सकाळी"):
        if hour == 12:
            hour = 0
    period = "PM" if hour >= 12 else "AM"
    display_h = hour % 12 or 12
    return f"{display_h:02d}:00 {period}"


def _extract_timings(norm_text: str) -> Tuple[Optional[str], Optional[str], List[str]]:
    matched: List[str] = []
    # Pattern: सुबह 9 बजे से शाम 6 बजे  OR  9 am to 6 pm
    hi_mr_pat = re.search(
        r"(सुबह|सकाळी|दोपहर|शाम|संध्याकाळी)?\s*(\d{1,2})\s*(?:बजे|वाजता|am|pm)?\s*(?:से|ते|to|-)\s*(सुबह|सकाळी|दोपहर|शाम|संध्याकाळी)?\s*(\d{1,2})\s*(?:बजे|वाजता|am|pm)?",
        norm_text,
    )
    if hi_mr_pat:
        h1_hint, h1_raw, h2_hint, h2_raw = hi_mr_pat.groups()
        h1, h2 = int(h1_raw), int(h2_raw)
        if 1 <= h1 <= 23 and 1 <= h2 <= 23:
            # Check explicit am/pm inside slice
            slice_text = hi_mr_pat.group(0)
            if not h1_hint and "am" in slice_text[: len(slice_text) // 2]:
                h1_hint = "am"
            if not h2_hint and "pm" in slice_text[len(slice_text) // 2 :]:
                h2_hint = "pm"
            if not h2_hint and h2 < h1 and h1 <= 12:
                h2_hint = "pm"
            matched.append(slice_text.strip())
            return _format_hour(h1, h1_hint), _format_hour(h2, h2_hint), matched

    en_pat = re.search(r"\b(\d{1,2})\s*(am|pm)\s*(?:to|-)\s*(\d{1,2})\s*(am|pm)\b", norm_text)
    if en_pat:
        h1, m1, h2, m2 = en_pat.groups()
        matched.append(en_pat.group(0))
        return _format_hour(int(h1), m1), _format_hour(int(h2), m2), matched

    return None, None, matched


def _extract_distance(norm_text: str) -> Tuple[Optional[int], bool, List[str]]:
    matched: List[str] = []
    near_me = any(p in norm_text for p in ["near me", "nearby", "आसपास", "पास में", "जवळ", "माझ्या जवळ"])
    if near_me:
        matched.append("near_me")
    m = re.search(r"(\d{1,3})\s*(?:km|kms|kilometer|kilometers|किमी|किलोमीटर)", norm_text)
    if m:
        matched.append(m.group(0))
        return int(m.group(1)), True, matched
    return None, near_me, matched


def _extract_availability(norm_text: str) -> Tuple[Optional[str], Optional[str], List[str]]:
    today = date.today()
    if any(t in norm_text for t in AVAILABILITY_TOMORROW_TERMS):
        return (today + timedelta(days=1)).isoformat(), "tomorrow", ["tomorrow"]
    if any(t in norm_text for t in AVAILABILITY_TODAY_TERMS):
        return today.isoformat(), "today", ["today"]
    return None, None, []


def _extract_employment_type(norm_text: str) -> Tuple[Optional[str], List[str]]:
    for emp_type, terms in EMPLOYMENT_TYPE_TERMS.items():
        for t in terms:
            if t in norm_text:
                return emp_type, [t]
    return None, []


@dataclass
class IntentResult:
    intent: str
    extracted: Dict[str, Any]
    unrecognized_tokens: List[str] = field(default_factory=list)
    confidence: float = 0.0
    missing_fields: List[str] = field(default_factory=list)
    warnings: List[str] = field(default_factory=list)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "intent": self.intent,
            "extracted": self.extracted,
            "unrecognized_tokens": self.unrecognized_tokens,
            "confidence": self.confidence,
            "missing_fields": self.missing_fields,
            "warnings": self.warnings,
        }


def extract_intent(text: str, mode_hint: str = "search", language: str = "hi-IN") -> IntentResult:
    """
    Extract structured search or job-post fields from EN/HI/MR/mixed natural language.

    mode_hint: "search" (worker) or "post_job" (employer).
    """
    norm_text = normalize_text(text)
    if not norm_text:
        missing = ["category", "city"] if mode_hint == "search" else ["title", "category", "city", "wage_amount"]
        return IntentResult(
            intent="post_job" if mode_hint == "post_job" else "search_jobs",
            extracted={"raw_query": text, "language": language},
            unrecognized_tokens=[],
            confidence=0.0,
            missing_fields=missing,
            warnings=["empty_input"],
        )

    tokens = _tokenize(norm_text)

    # Determine intent
    intent = "post_job" if mode_hint == "post_job" else "search_jobs"
    if mode_hint == "auto":
        if any(m in norm_text for m in EMPLOYER_INTENT_MARKERS) and not any(m in norm_text for m in WORKER_INTENT_MARKERS):
            intent = "post_job"

    matched_fragments: List[str] = []

    category, cat_matches = _extract_category(norm_text, tokens)
    matched_fragments.extend(cat_matches)

    city, city_matches = _extract_city(norm_text, tokens)
    matched_fragments.extend(city_matches)

    wage_amount, wage_freq, wage_matches = _extract_wage_and_frequency(norm_text)
    matched_fragments.extend(wage_matches)

    vacancies, vac_matches = _extract_vacancies(norm_text, tokens)
    matched_fragments.extend(vac_matches)

    start_time, end_time, time_matches = _extract_timings(norm_text)
    matched_fragments.extend(time_matches)

    max_dist_km, near_me, dist_matches = _extract_distance(norm_text)
    matched_fragments.extend(dist_matches)

    avail_date, avail_label, avail_matches = _extract_availability(norm_text)
    matched_fragments.extend(avail_matches)

    employment_type, emp_matches = _extract_employment_type(norm_text)
    matched_fragments.extend(emp_matches)
    if not employment_type and wage_freq == "daily":
        employment_type = "daily"

    title = CATEGORY_DEFAULT_TITLES.get(category) if category else None
    skills = [category] if category else []

    if intent == "post_job":
        extracted: Dict[str, Any] = {
            "title": title,
            "category": category,
            "city": city,
            "vacancies": vacancies,
            "wage_amount": wage_amount,
            "wage_frequency": wage_freq or ("daily" if wage_amount else None),
            "employment_type": employment_type,
            "work_start_time": start_time,
            "work_end_time": end_time,
            "start_date": avail_date,
            "skills_required": skills,
            "description": text.strip(),
        }
        required_fields = ["title", "category", "city", "wage_amount", "vacancies"]
        missing_fields = [f for f in required_fields if not extracted.get(f)]
        signals = sum(
            1
            for k in ("category", "city", "wage_amount", "vacancies", "work_start_time")
            if extracted.get(k) is not None
        )
        confidence = round(min(1.0, signals / 4.0), 2)
        warnings = []
        if missing_fields:
            warnings.append("confirm_missing_fields")
    else:
        extracted = {
            "raw_query": text.strip(),
            "category": category,
            "title": title,
            "city": city,
            "min_wage": wage_amount,
            "wage_frequency": wage_freq,
            "max_distance_km": max_dist_km,
            "near_me": near_me,
            "availability_date": avail_date,
            "availability_label": avail_label,
            "employment_type": employment_type,
            "skills": skills,
        }
        signals = sum(
            1
            for k in ("category", "city", "min_wage", "availability_date", "max_distance_km", "employment_type")
            if extracted.get(k) is not None
        ) + (1 if near_me else 0)
        confidence = round(min(1.0, signals / 2.5), 2) if signals > 0 else 0.15
        missing_fields = []
        if not category and not city and not wage_amount:
            missing_fields.append("query_topic")
        warnings = ["low_confidence_query"] if confidence < 0.4 else []

    # Identify meaningful unrecognized tokens
    matched_blob = " ".join(matched_fragments).lower()
    unrecognized: List[str] = []
    for tok in tokens:
        if tok in STOPWORDS or tok.isdigit():
            continue
        if tok in matched_blob or any(tok in m or m in tok for m in matched_fragments):
            continue
        if tok in NUMBER_WORDS:
            continue
        if any(tok in t for t in (AVAILABILITY_TODAY_TERMS + AVAILABILITY_TOMORROW_TERMS + DAILY_WAGE_TERMS + MONTHLY_WAGE_TERMS + EMPLOYER_INTENT_MARKERS + WORKER_INTENT_MARKERS)):
            continue
        unrecognized.append(tok)

    return IntentResult(
        intent=intent,
        extracted=extracted,
        unrecognized_tokens=unrecognized[:8],
        confidence=confidence,
        missing_fields=missing_fields,
        warnings=warnings,
    )
