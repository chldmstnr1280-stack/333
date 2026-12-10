"""네이버 블로그 수면 주제 초안 생성기.

topics.csv 에서 status=todo 인 주제를 골라 Claude로 초안을 쓰고,
drafts/ 폴더에 검수용 Markdown(.md)과 붙여넣기용 HTML(.html)을 만듭니다.

사용법:
    python generate.py              # 초안 1편
    python generate.py --count 3    # 초안 3편
    python generate.py --dry-run    # API 호출 없이 샘플로 동작 확인
"""

from __future__ import annotations

import argparse
import csv
import datetime as dt
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
TOPICS = ROOT / "topics.csv"
DRAFTS = ROOT / "drafts"
STYLE = (ROOT / "style.md").read_text(encoding="utf-8")

MODEL = "claude-opus-5-5"
EFFORT = "medium"  # 글 품질을 더 올리려면 "high" (비용 증가)

COUPANG_DISCLOSURE = (
    "이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다."
)
HEALTH_DISCLAIMER = (
    "이 글은 일반적인 건강 정보이며 의학적 진단이나 치료를 대신하지 않습니다. "
    "증상이 계속되면 전문의와 상담하세요."
)

# 식품표시광고법·건강기능식품법 위반 소지가 큰 표현 (검수 경고용)
RISKY_PATTERNS = [
    r"치료(?:된|한|해|효과|제)",
    r"완치",
    r"특효",
    r"낫(?:는다|게|습니다|아요)",
    r"100\s*%",
    r"부작용\s*(?:이\s*)?없",
    r"약\s*대신",
    r"의사도\s*놀",
    r"예방(?:한다|합니다|해요|효과)",
    r"효과\s*보장",
    r"무조건",
    r"기적",
]

SCHEMA = {
    "type": "object",
    "properties": {
        "title": {"type": "string"},
        "alt_titles": {"type": "array", "items": {"type": "string"}},
        "intro": {"type": "string"},
        "sections": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "heading": {"type": "string"},
                    "body": {"type": "string"},
                },
                "required": ["heading", "body"],
                "additionalProperties": False,
            },
        },
        "experience_slots": {"type": "array", "items": {"type": "string"}},
        "faq": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {"q": {"type": "string"}, "a": {"type": "string"}},
                "required": ["q", "a"],
                "additionalProperties": False,
            },
        },
        "outro": {"type": "string"},
        "image_ideas": {"type": "array", "items": {"type": "string"}},
        "coupang_products": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "keyword": {"type": "string"},
                    "why": {"type": "string"},
                },
                "required": ["keyword", "why"],
                "additionalProperties": False,
            },
        },
        "tags": {"type": "array", "items": {"type": "string"}},
        "sources": {"type": "array", "items": {"type": "string"}},
    },
    "required": [
        "title", "alt_titles", "intro", "sections", "experience_slots", "faq",
        "outro", "image_ideas", "coupang_products", "tags", "sources",
    ],
    "additionalProperties": False,
}


# ---------------------------------------------------------------- topics

def load_topics() -> list[dict]:
    with TOPICS.open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def save_topics(rows: list[dict]) -> None:
    with TOPICS.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)


# ---------------------------------------------------------------- Claude

def write_post(keyword: str, angle: str) -> dict:
    import anthropic

    client = anthropic.Anthropic()
    prompt = (
        f"메인 키워드: {keyword}\n"
        f"글의 방향: {angle}\n\n"
        "위 원칙에 따라 네이버 블로그 글 초안을 작성해 주세요. "
        "body, intro, outro는 문단 사이를 빈 줄로 구분한 일반 텍스트로 쓰고, "
        "목록이 필요하면 줄 앞에 '- '를 붙이세요. tags는 # 없이 10개 이하, "
        "alt_titles는 제목 후보 2개, faq는 2~3개, image_ideas는 3~5개입니다."
    )
    try:
        resp = client.beta.messages.create(
            model=MODEL,
            max_tokens=16000,
            system=STYLE,
            output_config={
                "effort": EFFORT,
                "format": {"type": "json_schema", "schema": SCHEMA},
            },
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",
            messages=[{"role": "user", "content": prompt}],
        )
    except anthropic.AuthenticationError:
        sys.exit("API 키가 올바르지 않아요. ANTHROPIC_API_KEY를 확인하세요.")
    except anthropic.RateLimitError:
        sys.exit("요청 한도에 걸렸어요. 잠시 후 다시 실행하세요.")
    except anthropic.APIStatusError as e:
        sys.exit(f"API 오류 ({e.status_code}): {e.message}")
    except anthropic.APIConnectionError:
        sys.exit("네트워크 연결에 실패했어요.")

    if resp.stop_reason == "refusal":
        raise RuntimeError(f"'{keyword}' 주제는 모델이 작성을 거절했어요.")
    if resp.stop_reason == "max_tokens":
        raise RuntimeError(f"'{keyword}' 글이 너무 길어서 잘렸어요.")
    text = next(b.text for b in resp.content if b.type == "text")
    return json.loads(text)


def sample_post(keyword: str, angle: str) -> dict:
    """--dry-run 용 가짜 데이터."""
    return {
        "title": f"{keyword}, 오늘 밤부터 해볼 3가지",
        "alt_titles": [f"{keyword} 총정리", f"{keyword} 직접 해보니"],
        "intro": f"{angle}에 대해 정리했어요.\n\n이 글은 dry-run 샘플입니다.",
        "sections": [
            {"heading": "왜 이런 일이 생길까요", "body": "샘플 문단입니다.\n\n- 항목 1\n- 항목 2"},
            {"heading": "바로 해볼 수 있는 방법", "body": "자기 전 30분은 [상품: 수면 안대]를 써 보세요."},
        ],
        "experience_slots": ["직접 해본 기간과 느낀 변화"],
        "faq": [{"q": "언제 효과가 있나요?", "a": "사람마다 달라요."}],
        "outro": "오늘 밤 하나만 실천해 보세요.",
        "image_ideas": ["침실 조명을 낮춘 사진"],
        "coupang_products": [{"keyword": "수면 안대", "why": "빛 차단"}],
        "tags": ["수면", "숙면", keyword.replace(" ", "")],
        "sources": ["질병관리청 국가건강정보포털"],
    }


# ---------------------------------------------------------------- checks

def all_text(post: dict) -> str:
    parts = [post["title"], post["intro"], post["outro"]]
    parts += [s["heading"] + "\n" + s["body"] for s in post["sections"]]
    parts += [f["q"] + "\n" + f["a"] for f in post["faq"]]
    return "\n".join(parts)


def review_warnings(post: dict, keyword: str) -> list[str]:
    text = all_text(post)
    warnings = []
    for pat in RISKY_PATTERNS:
        for m in re.finditer(pat, text):
            start = max(0, m.start() - 15)
            snippet = " ".join(text[start:m.end() + 15].split())
            warnings.append(f"위험 표현 '{m.group(0)}': …{snippet}…")
    length = len(re.sub(r"\s", "", text))
    if length < 1500:
        warnings.append(f"본문이 짧아요({length}자). 경험을 더해 1,500자 이상으로 늘리세요.")
    count = text.count(keyword)
    if count > 8:
        warnings.append(f"키워드 '{keyword}'가 {count}번 나와요. 과다 반복은 저품질 위험이 있어요.")
    return warnings


# ---------------------------------------------------------------- render

def paragraphs_html(text: str) -> str:
    out = []
    for block in re.split(r"\n\s*\n", text.strip()):
        lines = [l for l in block.splitlines() if l.strip()]
        if lines and all(l.lstrip().startswith("- ") for l in lines):
            items = "".join(f"<li>{html.escape(l.lstrip()[2:])}</li>" for l in lines)
            out.append(f"<ul>{items}</ul>")
        else:
            out.append("<p>" + "<br>".join(html.escape(l) for l in lines) + "</p>")
    return "\n".join(out)


def render_html(post: dict) -> str:
    body = []
    if post["coupang_products"]:
        body.append(f"<p><small>{COUPANG_DISCLOSURE}</small></p>")
    body.append(paragraphs_html(post["intro"]))
    for i, s in enumerate(post["sections"]):
        body.append(f"<h2>{html.escape(s['heading'])}</h2>")
        body.append(paragraphs_html(s["body"]))
        if i < len(post["experience_slots"]):
            body.append(
                f'<p style="background:#fff3cd;padding:8px">✍️ [내 경험 쓰기] '
                f"{html.escape(post['experience_slots'][i])}</p>"
            )
    if post["faq"]:
        body.append("<h2>자주 묻는 질문</h2>")
        for f in post["faq"]:
            body.append(f"<p><b>Q. {html.escape(f['q'])}</b><br>A. {html.escape(f['a'])}</p>")
    body.append(paragraphs_html(post["outro"]))
    if post["sources"]:
        body.append("<p><small>참고: " + html.escape(", ".join(post["sources"])) + "</small></p>")
    body.append(f"<p><small>{HEALTH_DISCLAIMER}</small></p>")

    content = "\n".join(body)
    return f"""<!doctype html>
<html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(post['title'])}</title>
<style>
body{{font-family:sans-serif;max-width:720px;margin:24px auto;padding:0 16px;line-height:1.8}}
#bar{{position:sticky;top:0;background:#03c75a;color:#fff;padding:10px;border-radius:8px}}
#bar button{{margin-left:8px}}
</style></head><body>
<div id="bar">제목: <b id="t">{html.escape(post['title'])}</b>
<button onclick="cp('t')">제목 복사</button>
<button onclick="cp('post')">본문 복사</button></div>
<div id="post">
{content}
</div>
<p><b>태그:</b> {html.escape(" ".join("#" + t for t in post["tags"]))}</p>
<script>
function cp(id){{const r=document.createRange();r.selectNodeContents(document.getElementById(id));
const s=getSelection();s.removeAllRanges();s.addRange(r);document.execCommand('copy');s.removeAllRanges();
alert('복사했어요. 네이버 에디터에 붙여넣으세요.');}}
</script></body></html>
"""


def render_md(post: dict, keyword: str, warnings: list[str], html_name: str) -> str:
    lines = [f"# {post['title']}", ""]
    lines += ["> **검수 체크리스트**", ">"]
    if warnings:
        lines += [f"> - ⚠️ {w}" for w in warnings]
    else:
        lines.append("> - ✅ 자동 검사에서 위험 표현이 발견되지 않았어요.")
    lines += [
        "> - [ ] ✍️ 표시된 곳에 직접 경험 쓰기",
        "> - [ ] 사진 3~5장 넣기 (가능하면 직접 찍은 사진)",
        "> - [ ] [상품: ...] 자리에 쿠팡파트너스 링크 넣기 (안 쓰면 문구 삭제)",
        "> - [ ] 수치·사실 확인",
        "",
        f"- 메인 키워드: **{keyword}**",
        f"- 제목 후보: {' / '.join(post['alt_titles'])}",
        f"- 붙여넣기용 파일: `{html_name}`",
        "",
        "---",
        "",
    ]
    if post["coupang_products"]:
        lines += [f"*{COUPANG_DISCLOSURE}*", ""]
    lines += [post["intro"], ""]
    for i, s in enumerate(post["sections"]):
        lines += [f"## {s['heading']}", "", s["body"], ""]
        if i < len(post["experience_slots"]):
            lines += [f"> ✍️ **[내 경험 쓰기]** {post['experience_slots'][i]}", ""]
    if post["faq"]:
        lines += ["## 자주 묻는 질문", ""]
        for f in post["faq"]:
            lines += [f"**Q. {f['q']}**", "", f"A. {f['a']}", ""]
    lines += [post["outro"], ""]
    if post["sources"]:
        lines += [f"*참고: {', '.join(post['sources'])}*", ""]
    lines += [f"*{HEALTH_DISCLAIMER}*", "", "---", ""]
    lines += ["**태그:** " + " ".join("#" + t for t in post["tags"]), ""]
    lines += ["**사진 아이디어**", ""] + [f"- {x}" for x in post["image_ideas"]] + [""]
    if post["coupang_products"]:
        lines += ["**쿠팡파트너스 상품 후보**", ""]
        lines += [f"- {p['keyword']}: {p['why']}" for p in post["coupang_products"]]
        lines.append("")
    return "\n".join(lines)


# ---------------------------------------------------------------- main

def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--count", type=int, default=1)
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    rows = load_topics()
    todo = [r for r in rows if r["status"] == "todo"][: args.count]
    if not todo:
        print("남은 주제가 없어요. topics.csv에 주제를 추가하세요.")
        return

    DRAFTS.mkdir(exist_ok=True)
    today = dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d")

    for row in todo:
        kw, angle = row["keyword"], row["angle"]
        print(f"작성 중: {kw}")
        try:
            post = sample_post(kw, angle) if args.dry_run else write_post(kw, angle)
        except RuntimeError as e:
            print(f"  건너뜀: {e}")
            row["status"] = "error"
            continue
        warnings = review_warnings(post, kw)
        base = f"{today}-{row['id']}-{re.sub(r'[^0-9A-Za-z가-힣]+', '-', kw).strip('-')}"
        if args.dry_run:
            base = "sample-" + base
        (DRAFTS / f"{base}.html").write_text(render_html(post), encoding="utf-8")
        (DRAFTS / f"{base}.md").write_text(
            render_md(post, kw, warnings, f"{base}.html"), encoding="utf-8"
        )
        print(f"  완료: drafts/{base}.md (경고 {len(warnings)}개)")
        if not args.dry_run:
            row["status"] = "drafted"
            row["draft"] = f"drafts/{base}.md"

    if not args.dry_run:
        save_topics(rows)


if __name__ == "__main__":
    main()
