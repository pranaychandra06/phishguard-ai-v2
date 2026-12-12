import math
import pytest

from utils.features import (
    extract_features,
    calculate_entropy
)


def test_feature_count():
    features = extract_features("https://google.com")
    assert len(features) == 20


def test_url_length():
    url = "https://google.com"
    assert extract_features(url)["url_length"] == len(url)


def test_domain_length():
    features = extract_features("https://google.com")
    assert features["domain_length"] == len("google.com")


def test_https_detection():
    assert extract_features(
        "https://google.com"
    )["uses_https"] == 1


def test_http_detection():
    assert extract_features(
        "http://example.com"
    )["uses_https"] == 0


def test_missing_protocol():
    features = extract_features("google.com")
    assert features["uses_https"] == 1
    assert features["url_length"] == len(
        "https://google.com"
    )


def test_ip_address_detection():
    features = extract_features("http://192.168.1.1")
    assert features["has_ip_address"] == 1


def test_normal_domain():
    features = extract_features("https://google.com")
    assert features["has_ip_address"] == 0


def test_suspicious_words():
    features = extract_features(
        "https://example.com/login/verify/password"
    )
    assert features["suspicious_word_count"] == 3


def test_case_insensitive_keywords():
    features = extract_features(
        "https://example.com/LOGIN/VERIFY"
    )
    assert features["suspicious_word_count"] == 2


def test_subdomain_count():
    features = extract_features(
        "https://mail.secure.example.com"
    )
    assert features["subdomain_count"] == 2


def test_special_characters():
    features = extract_features(
        "https://example.com/a_b?x=1"
    )
    assert features["underscore_count"] == 1
    assert features["question_count"] == 1
    assert features["equal_count"] == 1


def test_path_length():
    features = extract_features(
        "https://example.com/login"
    )
    assert features["path_length"] == len("/login")


def test_query_length():
    features = extract_features(
        "https://example.com?id=123"
    )
    assert features["query_length"] == len("id=123")


def test_digit_count():
    features = extract_features(
        "https://example.com/12345"
    )
    assert features["digit_count"] == 5


def test_punycode_detection():
    features = extract_features(
        "https://xn--bcher-kva.de"
    )
    assert features["has_punycode"] == 1


def test_entropy_empty():
    assert calculate_entropy("") == 0.0


def test_entropy_repeated_characters():
    assert calculate_entropy("aaaa") == 0.0


def test_entropy_unique_characters():
    assert calculate_entropy("abcd") == pytest.approx(2.0)


def test_url_entropy():
    features = extract_features(
        "https://example.com"
    )
    assert features["url_entropy"] > 0


def test_empty_input():
    features = extract_features("")
    assert len(features) == 20
    assert features["domain_length"] == 0


def test_whitespace_handling():
    assert extract_features(
        "  https://google.com  "
    ) == extract_features("https://google.com")


def test_numeric_feature_values():
    features = extract_features(
        "https://example.com/login?id=123"
    )

    for value in features.values():
        assert isinstance(value, (int, float))
        assert math.isfinite(value)
        assert value >= 0


def test_consistent_feature_extraction():
    url = "https://example.com/login"
    assert extract_features(url) == extract_features(url)