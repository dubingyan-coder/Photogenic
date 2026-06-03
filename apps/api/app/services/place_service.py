from datetime import UTC, datetime
from uuid import uuid4

from app.schemas.domain import Place, PlaceImage, PlaceSource
from app.schemas.place import ManualPlaceRequest, PlaceSearchResponse

MOCK_PROVIDER = "mock-poi"


def _source(source_id: str | None = None, provider: str = MOCK_PROVIDER) -> PlaceSource:
    return PlaceSource(type="poi", provider=provider, source_id=source_id, retrieved_at=datetime.now(UTC))


def _place_image(place_id: str, alt: str) -> PlaceImage:
    return PlaceImage(
        id=f"{place_id}-image-1",
        url="",
        alt=alt,
        source=PlaceSource(
            type="place_image",
            provider=MOCK_PROVIDER,
            source_id=f"{place_id}-image",
            retrieved_at=datetime.now(UTC),
        ),
    )


MOCK_PLACES: list[Place] = [
    Place(
        id="place-arabica-wukang",
        name="上海 % Arabica 武康路店",
        address="上海市徐汇区武康路 374 号",
        opening_hours="08:00-20:00",
        city="上海",
        images=[_place_image("place-arabica-wukang", "% Arabica 武康路店门头与街景")],
        decoration_style="白色极简咖啡店，临街窗景明显",
        dominant_colors=["白色", "木色", "浅灰"],
        lighting="白天自然光充足，窗边逆光柔和",
        indoor_outdoor="mixed",
        photo_spots=["门头外立面", "窗边吧台", "街角斑马线"],
        review_summary="适合清爽、松弛、都市感照片，周末人流较多。",
        best_photo_time="工作日上午或晴天 15:00-17:00",
        average_spend="40-70 元",
        crowd_level="中高",
        style_summary="极简咖啡、街区漫步、自然光",
        sources=[_source("arabica-wukang")],
    ),
    Place(
        id="place-west-bund-museum",
        name="西岸美术馆",
        address="上海市徐汇区龙腾大道 2600 号",
        opening_hours="10:00-17:00",
        city="上海",
        images=[_place_image("place-west-bund-museum", "西岸美术馆建筑与展厅")],
        decoration_style="现代美术馆，留白墙面和大面积展厅空间",
        dominant_colors=["白色", "水泥灰", "黑色"],
        lighting="室内均匀展陈灯，户外江边光线开阔",
        indoor_outdoor="mixed",
        photo_spots=["展厅转角", "白墙长廊", "江边玻璃外立面"],
        review_summary="适合高级、清冷、艺术感照片，需避开展品版权敏感区域。",
        best_photo_time="开馆后 1 小时内或闭馆前 1 小时",
        average_spend="展览票价视项目而定",
        crowd_level="中",
        style_summary="现代艺术、留白构图、清冷高级",
        sources=[_source("west-bund-museum")],
    ),
    Place(
        id="place-anfu-road",
        name="安福路街区",
        address="上海市徐汇区安福路",
        opening_hours="全天开放，店铺时间各异",
        city="上海",
        images=[_place_image("place-anfu-road", "安福路街区梧桐树与店铺门头")],
        decoration_style="梧桐街区、精品小店、复古与生活感混合",
        dominant_colors=["绿色", "米白", "砖红"],
        lighting="树荫下斑驳自然光，傍晚氛围更柔和",
        indoor_outdoor="outdoor",
        photo_spots=["梧桐树人行道", "精品店门口", "街角咖啡外摆"],
        review_summary="适合自然日常、法式、复古街拍，节假日拥挤。",
        best_photo_time="工作日 10:00 前或 16:00 后",
        average_spend="按店铺消费",
        crowd_level="高",
        style_summary="街区漫步、复古生活感、外摆咖啡",
        sources=[_source("anfu-road")],
    ),
]

FALLBACK_TEMPLATES: list[Place] = [
    Place(
        id="template-minimal-cafe",
        name="极简咖啡店模板",
        decoration_style="白墙、木质桌面、窗边自然光",
        dominant_colors=["白色", "木色", "浅灰"],
        lighting="窗边自然光优先",
        indoor_outdoor="indoor",
        photo_spots=["窗边座位", "吧台侧面", "门口招牌"],
        style_summary="适合清爽、松弛、干净配色方案",
        sources=[_source("template-minimal-cafe", provider="mock-template")],
    ),
    Place(
        id="template-gallery",
        name="展览 / 美术馆模板",
        decoration_style="白墙、展厅、留白空间",
        dominant_colors=["白色", "灰色", "黑色"],
        lighting="展陈灯和均匀室内光",
        indoor_outdoor="indoor",
        photo_spots=["展厅转角", "大幅留白墙面", "楼梯或长廊"],
        style_summary="适合清冷、高级、艺术感方案",
        sources=[_source("template-gallery", provider="mock-template")],
    ),
]


def search_places(query: str) -> PlaceSearchResponse:
    normalized = query.strip().lower()
    candidates = [
        place
        for place in MOCK_PLACES
        if normalized in place.name.lower()
        or normalized in (place.address or "").lower()
        or normalized in (place.decoration_style or "").lower()
    ]
    return PlaceSearchResponse(
        query=query,
        candidates=candidates,
        fallback_templates=FALLBACK_TEMPLATES if not candidates else [],
    )


def get_place(place_id: str) -> Place | None:
    for place in [*MOCK_PLACES, *FALLBACK_TEMPLATES]:
        if place.id == place_id:
            return place
    return None


def list_fallback_templates() -> list[Place]:
    return FALLBACK_TEMPLATES


def create_manual_place(payload: ManualPlaceRequest) -> Place:
    place_id = f"manual-{uuid4()}"
    images = []
    if payload.image_url:
        images.append(
            PlaceImage(
                id=f"{place_id}-image-1",
                url=payload.image_url,
                alt=f"{payload.name} 用户补充图片",
                source=PlaceSource(
                    type="user_upload",
                    provider="user",
                    source_id=place_id,
                    retrieved_at=datetime.now(UTC),
                ),
            )
        )
    return Place(
        id=place_id,
        name=payload.name,
        address=payload.address,
        city=payload.city,
        opening_hours=payload.opening_hours,
        images=images,
        decoration_style=payload.decoration_style,
        dominant_colors=payload.dominant_colors,
        lighting=payload.lighting,
        indoor_outdoor=payload.indoor_outdoor,
        photo_spots=payload.photo_spots,
        style_summary="用户手动补充的地点信息",
        sources=[
            PlaceSource(
                type="user_upload",
                provider="user",
                source_id=place_id,
                retrieved_at=datetime.now(UTC),
            )
        ],
    )
