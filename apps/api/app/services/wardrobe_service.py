from app.core.errors import AppError
from app.schemas.domain import SessionWardrobeItem, WardrobeCategory
from app.schemas.wardrobe import (
    SessionWardrobePayload,
    SessionWardrobeResponse,
    WardrobeCatalogResponse,
    WardrobeOption,
)

COMMON_COLORS = ["白色", "黑色", "灰色", "藏蓝", "牛仔蓝", "米白", "棕色", "绿色", "红色", "粉色"]

CATALOG: dict[WardrobeCategory, list[WardrobeOption]] = {
    "top": [
        WardrobeOption(id="top-shirt-white", category="top", name="白衬衫", colors=["白色"]),
        WardrobeOption(id="top-knit-light", category="top", name="浅色针织衫", colors=["米白", "灰色"]),
        WardrobeOption(id="top-tee-basic", category="top", name="基础纯色 T 恤", colors=["白色", "黑色", "灰色"]),
    ],
    "bottom": [
        WardrobeOption(id="bottom-jeans-straight", category="bottom", name="直筒牛仔裤", colors=["牛仔蓝"]),
        WardrobeOption(id="bottom-skirt-midi", category="bottom", name="中长半裙", colors=["黑色", "米白"]),
        WardrobeOption(id="bottom-trousers-wide", category="bottom", name="垂感阔腿裤", colors=["灰色", "黑色"]),
    ],
    "shoes": [
        WardrobeOption(id="shoes-loafer", category="shoes", name="乐福鞋", colors=["黑色", "棕色"]),
        WardrobeOption(id="shoes-sneaker", category="shoes", name="小白鞋", colors=["白色"]),
        WardrobeOption(id="shoes-boots", category="shoes", name="短靴", colors=["黑色", "棕色"]),
    ],
    "bag": [
        WardrobeOption(id="bag-shoulder-small", category="bag", name="小号腋下包", colors=["黑色", "棕色"]),
        WardrobeOption(id="bag-tote", category="bag", name="托特包", colors=["米白", "黑色"]),
        WardrobeOption(id="bag-crossbody", category="bag", name="斜挎包", colors=["棕色", "黑色"]),
    ],
    "accessory": [
        WardrobeOption(id="accessory-cap", category="accessory", name="棒球帽", colors=["黑色", "白色"]),
        WardrobeOption(id="accessory-scarf", category="accessory", name="丝巾", colors=["红色", "绿色"]),
        WardrobeOption(id="accessory-earrings", category="accessory", name="小耳饰", colors=["金色", "银色"]),
    ],
    "outerwear": [
        WardrobeOption(id="outerwear-blazer", category="outerwear", name="西装外套", colors=["黑色", "灰色"]),
        WardrobeOption(id="outerwear-trench", category="outerwear", name="风衣", colors=["卡其", "米白"]),
        WardrobeOption(id="outerwear-cardigan", category="outerwear", name="开衫", colors=["米白", "灰色"]),
    ],
    "custom": [],
}

_wardrobe_by_user_and_context: dict[tuple[str, str], SessionWardrobeResponse] = {}


def get_wardrobe_catalog() -> WardrobeCatalogResponse:
    return WardrobeCatalogResponse(categories=CATALOG, colors=COMMON_COLORS)


def save_session_wardrobe(user_id: str, payload: SessionWardrobePayload) -> SessionWardrobeResponse:
    if payload.skipped:
        response = SessionWardrobeResponse(context_id=payload.context_id, items=[], skipped=True)
        _wardrobe_by_user_and_context[(user_id, payload.context_id)] = response
        return response

    seen_ids: set[str] = set()
    normalized_items: list[SessionWardrobeItem] = []
    for item in payload.items:
        if item.id in seen_ids:
            continue
        seen_ids.add(item.id)
        normalized_items.append(item)

    response = SessionWardrobeResponse(
        context_id=payload.context_id,
        items=normalized_items,
        skipped=False,
    )
    _wardrobe_by_user_and_context[(user_id, payload.context_id)] = response
    return response


def get_session_wardrobe(user_id: str, context_id: str) -> SessionWardrobeResponse:
    response = _wardrobe_by_user_and_context.get((user_id, context_id))
    if response is None:
        raise AppError(code="wardrobe_not_found", message="尚未保存本次可用单品", status_code=404)
    return response


def reset_wardrobe_state() -> None:
    _wardrobe_by_user_and_context.clear()
