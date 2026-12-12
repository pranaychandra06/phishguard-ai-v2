
import re
import math
import ipaddress
from urllib.parse import urlparse
from collections import Counter


def calculate_entropy(text):
    if not text:
        return 0.0

    counts = Counter(text)
    length = len(text)

    return -sum(
        (count / length) * math.log2(count / length)
        for count in counts.values()
    )


def extract_features(url):
    url = str(url).strip()

    if "://" not in url:
        url = "https://" + url

    parsed = urlparse(url)
    domain = parsed.hostname or ""
    path = parsed.path
    query = parsed.query

    try:
        ipaddress.ip_address(domain)
        has_ip = 1
    except ValueError:
        has_ip = 0

    suspicious_words = [
        "login", "verify", "secure", "update",
        "account", "banking", "password",
        "confirm", "wallet", "signin",
        "free", "bonus", "urgent"
    ]

    features = {
        "url_length": len(url),
        "domain_length": len(domain),
        "path_length": len(path),
        "query_length": len(query),
        "dot_count": url.count("."),
        "hyphen_count": url.count("-"),
        "at_count": url.count("@"),
        "question_count": url.count("?"),
        "equal_count": url.count("="),
        "underscore_count": url.count("_"),
        "percent_count": url.count("%"),
        "slash_count": url.count("/"),
        "digit_count": sum(c.isdigit() for c in url),
        "special_char_count": len(
            re.findall(r"[^a-zA-Z0-9]", url)
        ),
        "has_ip_address": has_ip,
        "uses_https": int(parsed.scheme == "https"),
        "subdomain_count": max(0, domain.count(".") - 1),
        "suspicious_word_count": sum(
            word in url.lower()
            for word in suspicious_words
        ),
        "url_entropy": calculate_entropy(url),
        "has_punycode": int("xn--" in domain)
    }

    return features
