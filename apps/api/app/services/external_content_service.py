from urllib.parse import quote

from pydantic import HttpUrl, TypeAdapter

from app.core.errors import AppError
from app.schemas.domain import TutorialCard

HTTPS_URL = TypeAdapter(HttpUrl)


def _tutorial_cover_url(label: str) -> str:
    safe_label = quote(label)
    return (
        "data:image/svg+xml;utf8,"
        "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 360'>"
        "<rect width='640' height='360' fill='%23f5f1ea'/>"
        "<rect x='32' y='32' width='576' height='296' rx='28' fill='%23ffffff'/>"
        f"<text x='64' y='178' font-size='42' fill='%23232a2f'>{safe_label}</text>"
        "<text x='64' y='238' font-size='24' fill='%236b7280'>外部教程卡片</text>"
        "</svg>"
    )


def _search_url(platform: str, keyword: str) -> str:
    encoded_keyword = quote(keyword)
    if platform == "小红书":
        return f"https://www.xiaohongshu.com/search_result?keyword={encoded_keyword}"
    if platform == "Bilibili":
        return f"https://search.bilibili.com/all?keyword={encoded_keyword}"
    return f"https://www.douyin.com/search/{encoded_keyword}"


def _card(
    *,
    card_id: str,
    title: str,
    platform: str,
    creator_name: str,
    keyword: str,
) -> TutorialCard:
    return TutorialCard(
        id=card_id,
        title=title,
        cover_url=_tutorial_cover_url(title),
        platform=platform,
        creator_name=creator_name,
        url=HTTPS_URL.validate_python(_search_url(platform, keyword)),
    )


def get_makeup_tutorial_cards(makeup_skill: str) -> list[TutorialCard]:
    return [
        _card(
            card_id="makeup-tutorial-clean-base",
            title=f"{makeup_skill}可完成的清透底妆教程",
            platform="小红书",
            creator_name="外部创作者",
            keyword="清透底妆 日常妆容 教程",
        ),
        _card(
            card_id="makeup-tutorial-low-saturation",
            title="低饱和眼唇搭配教程",
            platform="Bilibili",
            creator_name="外部创作者",
            keyword="低饱和 妆容 教程",
        ),
    ]


def get_hair_tutorial_cards(hair_length: str) -> list[TutorialCard]:
    return [
        _card(
            card_id="hair-tutorial-soft-volume",
            title=f"{hair_length}轻蓬松整理教程",
            platform="小红书",
            creator_name="外部创作者",
            keyword=f"{hair_length} 发型 打理 教程",
        ),
        _card(
            card_id="hair-tutorial-accessory",
            title="发夹和细发圈快速造型教程",
            platform="Bilibili",
            creator_name="外部创作者",
            keyword="发夹 发型 教程",
        ),
    ]


def validate_external_tutorial_cards(cards: list[TutorialCard]) -> list[TutorialCard]:
    for card in cards:
        if not card.title.strip() or not card.platform.strip() or not card.creator_name.strip():
            raise AppError(
                code="invalid_tutorial_card",
                message="外部教程卡片字段不完整",
                status_code=422,
            )
        if str(card.url).split(":", maxsplit=1)[0] != "https":
            raise AppError(
                code="invalid_tutorial_url",
                message="外部教程链接必须使用 HTTPS",
                status_code=422,
            )
    return cards
