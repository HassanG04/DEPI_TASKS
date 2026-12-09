from __future__ import annotations

import json
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"


class SiteParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.ids: set[str] = set()
        self.links: list[str] = []
        self.images: list[str] = []
        self.has_main = False
        self.h1_count = 0
        self.lang: str | None = None
        self.description = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        if tag == "html":
            self.lang = values.get("lang")
        if tag == "main":
            self.has_main = True
        if tag == "h1":
            self.h1_count += 1
        if identifier := values.get("id"):
            self.ids.add(identifier)
        if tag == "a" and values.get("href"):
            self.links.append(values["href"] or "")
        if tag == "img" and values.get("src"):
            self.images.append(values["src"] or "")
        if tag == "meta" and values.get("name") == "description" and values.get("content"):
            self.description = True


def parse_html(path: Path) -> SiteParser:
    parser = SiteParser()
    parser.feed(path.read_text(encoding="utf-8"))
    return parser


def built_html_files() -> list[Path]:
    assert DIST.exists(), "Built site missing: run `npm run build` before pytest."
    files = sorted(DIST.rglob("*.html"))
    assert files, "No HTML files found in dist/."
    return files


def resolve_built_target(target_path: str) -> Path | None:
    clean = unquote(target_path).lstrip("/")
    if not clean:
        candidate = DIST / "index.html"
        return candidate if candidate.exists() else None
    for candidate in (
        DIST / clean,
        DIST / f"{clean}.html",
        DIST / clean / "index.html",
    ):
        if candidate.is_file():
            return candidate
    return None


def test_all_expected_pages_are_built() -> None:
    expected = [
        "index.html",
        "capstone.html",
        "404.html",
        "sitemap-index.xml",
        "favicon.png",
        "favicon.svg",
        "og-image.png",
        "images/nav-icon.webp",
        "images/depi-dark.png",
        "images/depi-light.png",
        "images/depi-group.jpg",
        "images/depi-instructor.jpg",
        "images/udjat-museum.jpg",
        "sounds/ambience.mp3",
        "sounds/charge.mp3",
        "sounds/click.mp3",
        "sounds/flip-close.mp3",
        "sounds/flip-open.mp3",
        "sounds/hover.mp3",
        "sounds/theme-dark.mp3",
        "sounds/theme-light.mp3",
        "team/fares-hesham.webp",
        "team/fares-ahmed.webp",
        "team/hassan-gebril.webp",
        "team/zeina-emad.webp",
        "team/shahd-usama.webp",
        "team/habiba-khaled.webp",
        "team/seif-eldeen.webp",
        "team/mohamed-hamed.webp",
        "modules/01-prompt-engineering.html",
        "modules/02-intro-to-data-engineering.html",
        "modules/03-programming-essentials.html",
        "modules/04-sql-database-management.html",
        "modules/05-advanced-python.html",
        "modules/06-data-pipelines.html",
        "modules/07-big-data-processing.html",
        "modules/08-azure-data-engineer.html",
        "modules/09-deployment.html",
        "modules/10-ai-for-data-engineers.html",
        "projects/supermarket-etl.html",
        "projects/weather-etl.html",
        "projects/banking-sql.html",
    ]
    for rel in expected:
        assert (DIST / rel).is_file(), f"Missing built artifact: dist/{rel}"


def test_every_page_has_accessible_document_structure() -> None:
    for html_file in built_html_files():
        parser = parse_html(html_file)
        assert parser.lang == "en", f"Missing lang='en' on {html_file}"
        assert parser.has_main, f"Missing <main> on {html_file}"
        assert parser.h1_count == 1, f"Expected 1 <h1> on {html_file}, got {parser.h1_count}"
        assert parser.description, f"Missing meta description on {html_file}"

    home = parse_html(DIST / "index.html")
    expected_sections = {
        "home",
        "curriculum",
        "capstone",
        "team",
        "projects",
        "collaborations",
        "skills",
        "evidence",
        "thanks",
        "credentials",
    }
    assert expected_sections <= home.ids


def test_internal_links_and_images_resolve() -> None:
    parsed = {path: parse_html(path) for path in built_html_files()}
    for page_path, parser in parsed.items():
        for href in parser.links:
            if href.startswith(("http://", "https://", "mailto:", "tel:")):
                continue
            if href.startswith("#"):
                assert href[1:] in parser.ids, f"Missing anchor {href} on {page_path.name}"
                continue
            path_part, _, fragment = href.partition("#")
            target = resolve_built_target(path_part)
            assert target is not None, f"Broken link {href} on {page_path.relative_to(DIST)}"
            if fragment and target.suffix == ".html":
                target_parser = parsed.get(target) or parse_html(target)
                assert fragment in target_parser.ids, (
                    f"Missing anchor #{fragment} in {target.relative_to(DIST)} "
                    f"(linked from {page_path.relative_to(DIST)})"
                )
        for src in parser.images:
            if src.startswith(("http://", "https://", "data:")):
                continue
            target = resolve_built_target(src)
            assert target is not None, f"Missing image {src} on {page_path.relative_to(DIST)}"


def test_team_museum_and_instructor_linkedin_cards() -> None:
    team_profiles = [
        "https://www.linkedin.com/in/zeina-hussein-132203328/",
        "https://www.linkedin.com/in/shahd-usama-539815194/",
        "https://www.linkedin.com/in/fares-hisham-a862a1375/",
        "https://www.linkedin.com/in/fares-ahmed-72466532a/",
        "https://www.linkedin.com/in/hassan-gebrill-98a08a299/",
    ]
    for page_name in ("index.html", "capstone.html"):
        html = (DIST / page_name).read_text(encoding="utf-8")
        for url in team_profiles:
            assert url in html, f"Missing teammate LinkedIn profile in {page_name}: {url}"
        assert "data-flip-card" in html
        assert "data-space-canvas" in html
        assert "team-banner.jpg" not in html

    for legacy_sound in ("cursor.mp3", "select.mp3", "select2.mp3", "left.mp3", "right.mp3"):
        assert not (DIST / "sounds" / legacy_sound).exists(), (
            f"Legacy sound still present: {legacy_sound}"
        )

    home_html = (DIST / "index.html").read_text(encoding="utf-8")
    assert "https://www.linkedin.com/in/habiba-khaled216/" in home_html
    assert "https://www.linkedin.com/in/seif-e-mostafa-4a6800332/" in home_html
    assert "https://www.linkedin.com/in/mohammed-hamed-b81064195/" in home_html

    # Verify navbar button order: Theme -> Background music -> DEPI GitHub repo, with soundToggle removed
    assert 'id="ringChargePct"' in home_html
    assert 'id="soundToggle"' not in home_html
    assert "id-card-self" not in home_html
    assert home_html.count("Team Leader</span>") == 2
    idx_theme = home_html.index('id="themeToggle"')
    idx_music = home_html.index('id="ambienceToggle"')
    idx_repo = home_html.index('class="icon-button header-github"')
    assert idx_theme < idx_music < idx_repo
    assert 'href="https://github.com/HassanG04/DEPI_TASKS"' in home_html[idx_repo : idx_repo + 200]


def test_vercel_configuration_is_valid_json() -> None:
    config = json.loads((ROOT / "vercel.json").read_text(encoding="utf-8"))
    assert config["framework"] == "astro"
    assert config["outputDirectory"] == "dist"
    assert config["cleanUrls"] is True
    assert config["headers"]


def test_public_files_contain_no_embedded_weather_or_sql_credentials() -> None:
    candidates = [
        ROOT / "README.md",
        ROOT / "learning" / "advanced-python" / "weather_etl.ipynb",
        *sorted((ROOT / "web" / "content").rglob("*.md")),
        *built_html_files(),
    ]
    content = "\n".join(path.read_text(encoding="utf-8") for path in candidates)
    assert "Depi123" not in content
    assert not re.search(r'"appid"\s*:\s*"[a-f0-9]{24,}"', content, re.IGNORECASE)
    assert "OPENWEATHER_API_KEY" in content


def test_weather_notebook_is_valid_and_output_free() -> None:
    notebook = json.loads(
        (ROOT / "learning" / "advanced-python" / "weather_etl.ipynb").read_text(encoding="utf-8")
    )
    assert notebook["nbformat"] == 4
    code_cells = [cell for cell in notebook["cells"] if cell["cell_type"] == "code"]
    assert code_cells
    assert all(cell.get("execution_count") is None for cell in code_cells)
    assert all(cell.get("outputs") == [] for cell in code_cells)
