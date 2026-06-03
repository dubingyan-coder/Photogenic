import pytest

from app.core.errors import AppError
from app.schemas.domain import TutorialCard
from app.services.external_content_service import (
    get_hair_tutorial_cards,
    get_makeup_tutorial_cards,
    validate_external_tutorial_cards,
)


def test_generated_tutorial_cards_only_expose_link_card_fields():
    cards = get_makeup_tutorial_cards("日常熟练") + get_hair_tutorial_cards("锁骨发")

    validated = validate_external_tutorial_cards(cards)

    assert len(validated) == 4
    for card in validated:
        assert card.title
        assert card.cover_url.startswith("data:image/svg+xml")
        assert card.platform in {"小红书", "Bilibili"}
        assert card.creator_name == "外部创作者"
        assert str(card.url).startswith("https://")
        assert not hasattr(card, "body")
        assert not hasattr(card, "video_url")


def test_invalid_external_tutorial_cards_are_rejected():
    invalid_url_card = TutorialCard(
        id="tutorial-invalid-url",
        title="不可用外部链接",
        cover_url="data:image/svg+xml;utf8,<svg></svg>",
        platform="小红书",
        creator_name="外部创作者",
        url="http://example.com/tutorial",
    )
    incomplete_card = TutorialCard(
        id="tutorial-incomplete",
        title="字段不完整",
        cover_url="data:image/svg+xml;utf8,<svg></svg>",
        platform="",
        creator_name="外部创作者",
        url="https://example.com/tutorial",
    )

    with pytest.raises(AppError) as invalid_url_error:
        validate_external_tutorial_cards([invalid_url_card])
    assert invalid_url_error.value.code == "invalid_tutorial_url"

    with pytest.raises(AppError) as incomplete_error:
        validate_external_tutorial_cards([incomplete_card])
    assert incomplete_error.value.code == "invalid_tutorial_card"
