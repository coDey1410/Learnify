from app.services.heatmap_service import calculate_heatmap_level


def test_calculate_heatmap_level():
    assert calculate_heatmap_level(-1) == 0
    assert calculate_heatmap_level(0) == 0
    assert calculate_heatmap_level(1) == 1
    assert calculate_heatmap_level(2) == 2
    assert calculate_heatmap_level(3) == 2
    assert calculate_heatmap_level(4) == 3
    assert calculate_heatmap_level(5) == 3
    assert calculate_heatmap_level(6) == 4
    assert calculate_heatmap_level(10) == 4
    assert calculate_heatmap_level(100) == 4

