import pytest
from app.services.content_verifier import _heuristic_rule_based_review


def test_heuristic_review_passes_substantive_post():
    title = "Understanding PostgreSQL Indexes & Query Execution Plans"
    topic = "PostgreSQL"
    content = """
    PostgreSQL provides a variety of index types including B-tree, Hash, GiST, SP-GiST, GIN, and BRIN.
    Understanding when to use each is critical for high-performance applications.
    In this post, we explore EXPLAIN ANALYZE output and understand buffer hits vs disk reads.
    ```sql
    EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM users WHERE email = 'test@example.com';
    ```
    Always check index selectivity before creating multicolumn composite indexes!
    """
    result = _heuristic_rule_based_review(title, topic, content)
    assert result["passed"] is True
    assert len(result["violated_criteria"]) == 0
    assert result["summary"] == ""
    assert len(result["actionable_fixes"]) == 0


def test_heuristic_review_flags_trivial_post():
    title = "Daily study"
    topic = "Python"
    content = "studied today"
    result = _heuristic_rule_based_review(title, topic, content)
    assert result["passed"] is False
    assert "SUBSTANTIVE_LEARNING" in result["violated_criteria"]
    assert len(result["actionable_fixes"]) > 0


def test_heuristic_review_flags_credential_leak():
    title = "My OpenAI integration"
    topic = "AI"
    content = """
    Here is how I connected to OpenAI in python:
    openai.api_key = "sk-1234567890abcdef1234567890abcdef"
    client = OpenAI()
    response = client.chat.completions.create(model="gpt-4o")
    """
    result = _heuristic_rule_based_review(title, topic, content)
    assert result["passed"] is False
    assert "CREDENTIAL_SAFETY" in result["violated_criteria"]
    assert any("private" in fix.lower() or "token" in fix.lower() or "key" in fix.lower() for fix in result["actionable_fixes"])

