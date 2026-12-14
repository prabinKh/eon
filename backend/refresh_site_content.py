"""
Content refresh for EON Technology Pvt. Ltd. (Dec 2026).

Rewrites site copy so it is accurate to the company and the live catalogue,
replaces placeholder contact details and images hot-linked from other shops,
then the caller runs export_all_page_data.py so the JSON files match.

Facts used (public sources): member of the Golchha Organization; Golchha House,
Ganabahal, Kathmandu (P.O. Box 36); authorized Dahua distributor;
sales@eontechnology.com.np. Catalogue figures are counted from the database.

Usage:  python refresh_site_content.py
"""
import os
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE_DIR))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "fixitall_backend.settings")

import django

django.setup()

from django.db import transaction

from company.models import Company, FooterSettings
from efrontend.models import Brand, Category, HomePageContent, Product, StoreLocation

U = "https://images.unsplash.com/photo-{}?auto=format&fit=crop&w={}&q=85"
ADDRESS = "Golchha House, Ganabahal, Kathmandu, Nepal"


def hero(photo_id):
    return U.format(photo_id, 1800)


def product_image(name_regex, fallback):
    """Image of a real catalogue product (manufacturer artwork), else the fallback."""
    for p in Product.objects.filter(name__iregex=name_regex).exclude(image="").order_by("name"):
        if p.image and ("dahuasecurity.com" in p.image or p.image.startswith("/media/")):
            return p.image
    return fallback


@transaction.atomic
def run():
    n_products = Product.objects.filter(is_active=True).count()
    brand_names = list(Brand.objects.filter(is_active=True).order_by("name").values_list("name", flat=True))
    n_brands = len(brand_names)
    n_categories = Category.objects.filter(parent__isnull=True).count()
    products_floor = (n_products // 10) * 10 if n_products >= 20 else n_products

    # Company, footer and store location
    company = Company.objects.first()
    company.address = ADDRESS
    company.logo = "/eontechnology-logo.png"
    company.description = (
        "Authorized distributor of Dahua surveillance and a Golchha Organization company, "
        "supplying security, networking, storage, computing and POS technology across Nepal."
    )
    company.save()

    footer = FooterSettings.objects.filter(company=company).first()
    if footer and footer.twitter_url and "linkedin.com" in footer.twitter_url:
        footer.linkedin_url = footer.twitter_url  # the LinkedIn link had been saved as Twitter
        footer.twitter_url = None
        footer.save()

    phone = "9841911857 | 9801492210"  # public line, as in the site footer and company website
    for loc in StoreLocation.objects.filter(company=company):
        loc.name = "EON Technology Pvt. Ltd. | Head Office & Service Desk"
        loc.address = f"{ADDRESS} (P.O. Box 36)"
        loc.phone = phone
        loc.save()

    h = HomePageContent.objects.get(company=company)

    # Home: about
    h.about_badge = "A GOLCHHA ORGANIZATION COMPANY"
    h.about_title = "EON Technology Pvt. Ltd."
    h.about_subtitle = "Genuine technology, one trusted distributor for Nepal"
    h.about_description = (
        "EON Technology brings world-class technology brands to Nepal's dealers, system integrators "
        "and businesses. As the authorized distributor of Dahua, we supply surveillance and security "
        f"systems alongside networking, storage, laptops, POS and gaming hardware from {n_brands} global "
        "brands, backed by genuine manufacturer warranty and local after-sales support from Ganabahal, "
        "Kathmandu."
    )
    h.about_image = "/eon-team-who-we-are.jpg"
    h.about_features = [
        {"title": "100% Genuine Products", "desc": "Sourced through official brand channels, with serial-tracked manufacturer warranty."},
        {"title": "Local Service & RMA", "desc": "Warranty claims, replacements and repairs handled by our own team in Kathmandu."},
    ]
    h.about_cta_text = "Become an EON Channel Partner"
    h.about_cta_link = "/contact"
    h.about_secondary_cta_text = "Explore Our Solutions"
    h.about_secondary_cta_link = "/solutions"

    # Home: why choose us
    h.why_badge = "WHY EON"
    h.why_title = "Why Nepal's Technology Channel Chooses"
    h.why_subtitle = "EON Technology Pvt. Ltd."
    h.why_description = (
        "Genuine stock, honest pricing and support that does not end at the invoice. "
        "That is what dealers, integrators and businesses get from one distributor."
    )
    h.why_items = [
        {"title": "Authorized & Genuine", "desc": "Authorized Dahua distribution and official brand channels, so every unit carries a real manufacturer warranty.", "tag": "Authorized", "icon": "ShieldCheck"},
        {"title": "One Complete Portfolio", "desc": f"Surveillance, networking, storage, laptops, POS and gaming from {n_brands} brands on a single purchase order.", "tag": f"{n_brands} Brands", "icon": "Cpu"},
        {"title": "Service Desk in Kathmandu", "desc": "Warranty claims, RMA and repairs handled locally at Ganabahal, with genuine spare parts.", "tag": "Service Hub", "icon": "Wrench"},
        {"title": "Partner-First Support", "desc": "Pre-sales guidance, project quotations and product training for dealers and system integrators.", "tag": "Partner First", "icon": "Users"},
    ]
    h.why_assurance_text = "Every product distributed by EON Technology Pvt. Ltd. is sourced through official channels and covered by manufacturer warranty."
    h.why_cta_text = "See Warranty & Service"
    h.why_cta_link = "/service-center"

    # Home: counters, counted from the live catalogue (no unverifiable claims)
    h.counters = [
        {"value": 90, "suffix": "+", "label": "Years of Golchha Legacy", "desc": "Backed by the Golchha Organization, founded in the 1930s"},
        {"value": n_brands, "suffix": "", "label": "Global Technology Brands", "desc": "Dahua, Lenovo, Acer, HP, Posiflex and more"},
        {"value": products_floor, "suffix": "+", "label": "Genuine Products", "desc": "Live in our online catalogue"},
        {"value": n_categories, "suffix": "", "label": "Product Categories", "desc": "Security, networking, computing, POS and gaming"},
    ]

    # Home: services and catalogue blurbs
    h.services_badge = "AUTHORIZED TECHNICAL SERVICES"
    h.services_title = "Service, Warranty & Technical Support"
    h.services_description = "Genuine-part repairs, manufacturer warranty claims and on-site support for surveillance, networking and IT hardware, handled by our own engineers."
    h.products_badge = "PRODUCTS"
    h.products_title = "Powering Possibilities With Complete IT Solutions"
    h.products_description = (
        "From Dahua cameras, recorders and storage to Acer, Lenovo and HP laptops, Posiflex and Sunson IoT "
        f"POS systems, and Intex and Ant Esports peripherals: {products_floor}+ genuine products from {n_brands} "
        "global brands, distributed across Nepal."
    )
    h.catalog_badge = "OFFICIAL PRODUCT CATALOG"
    h.catalog_title = "Genuine Hardware & Solutions Portfolio"
    h.catalog_description = (
        f"Manufacturer-warranted products from {', '.join(brand_names[:-1])} and {brand_names[-1]}, "
        "available to Nepal's IT channel."
    )

    # Solutions > Storage: real Dahua product lines and artwork instead of other shops' photos
    for item in h.products_items:
        if item.get("id") != "storage":
            continue
        item["desc"] = "Dahua NVMe and SATA SSDs, microSD cards, external drives and USB flash storage."
        dp = item["detail_page"]
        dp["overview_intro"] = (
            "Data has to be fast to reach and safe to keep. EON Technology supplies Dahua storage for every "
            "need, from NVMe boot drives in workstations to microSD cards in cameras and portable drives for backup."
        )
        dp["overview_continuation"] = (
            "Every drive is genuine, serial-tracked and covered by manufacturer warranty, with local replacement "
            "support through our service desk in Kathmandu."
        )
        dp["detail_sections"] = [
            {"heading": "NVMe SSD", "description": "Dahua C900 series M.2 NVMe drives on PCIe Gen3 x4 give laptops and desktops fast boot times and quick application loading, in capacities from 128 GB to 1 TB.", "image": product_image(r"C900.*NVMe|NVMe.*C900", hero("1597852074816-d933c7d2b988")), "cta_text": "View Products", "cta_link": "/search?q=nvme"},
            {"heading": "microSD Card", "description": "Dahua C100 microSD cards for CCTV cameras, dash cams, phones and tablets, in capacities from 32 GB to 512 GB, built for continuous recording.", "image": product_image(r"TF-C100", hero("1597852074816-d933c7d2b988")), "cta_text": "View Products", "cta_link": "/search?q=microsd"},
            {"heading": "SATA SSD", "description": "2.5-inch Dahua SATA SSDs: the simplest upgrade that brings an older laptop or desktop back up to speed.", "image": product_image(r"SSD.*SATA|SATA.*SSD|C800", hero("1597852074816-d933c7d2b988")), "cta_text": "View Products", "cta_link": "/search?q=ssd"},
            {"heading": "External Hard Disk", "description": "Dahua E10 external hard drives for backups, project archives and moving large CCTV exports, with 1 TB and 2 TB options over USB 3.0.", "image": product_image(r"eHDD", hero("1597852074816-d933c7d2b988")), "cta_text": "View Products", "cta_link": "/search?q=external%20hard%20disk"},
            {"heading": "Pen Drive", "description": "Dahua U156 USB flash drives and S809 dual-connector solid-state disks for quick, reliable file transfer between computers and phones.", "image": product_image(r"USB-U156", hero("1597852074816-d933c7d2b988")), "cta_text": "View Products", "cta_link": "/search?q=usb"},
        ]

    # Services pages: unverifiable partner count removed, one hero photo per page
    service_heroes = {
        "value-added-distribution": "1586528116311-ad8dd3c8310d",
        "managed-service-and-support": "1581092918056-0c4c3acd3789",
        "channel-campaigns-and-offers": "1556742049-0cfed4f6a45d",
        "enterprise-b2b-marketing-services": "1540575467063-178a50c2df87",
        "warranty-and-rma-financing": "1454165804606-c3d57bc86b40",
    }
    for page in h.services_nav_pages:
        if page.get("slug") in service_heroes:
            page["hero_image"] = hero(service_heroes[page["slug"]])
        for sec in page.get("detail_sections", []):
            if sec.get("heading") == "Nationwide Distribution":
                sec["description"] = (
                    "Dealers, system integrators and project buyers across Nepal source surveillance, networking, "
                    "computing, POS and gaming hardware from EON through one dependable channel, with authorized, "
                    "manufacturer-backed stock."
                )
        if page.get("slug") == "channel-campaigns-and-offers":
            for sec in page.get("detail_sections", []):
                sec["description"] = (
                    "Multi-brand schemes across Dahua, CP Plus, Intex, Ant Esports, Posiflex and more, designed "
                    "to give registered dealers better margins and faster sell-through."
                )

    # Corporate pages
    corporate_heroes = {
        "career": "1521737711867-e3b97375f902",
        "news-and-events": "1504711434969-e33886168f5c",
        "blogs": "1460925895917-afdab827c52f",
        "relations": "1552664730-d307ca884978",
        "philanthropy": "1509062522246-3755977927d7",
        "edu-tech": "1523240795612-9a054b0db644",
        "social-get-back": "1532996122724-e3c354a0b15b",
        "eon-foundation": "1522202176988-66273c2fd55f",
        "sitemap": "1486406146926-c627a92ad1ab",
    }
    brands_text = ", ".join(brand_names)
    for page in h.corporate_nav_pages:
        slug = page.get("slug")
        if slug in corporate_heroes:
            page["hero_image"] = hero(corporate_heroes[slug])
        if slug == "social-get-back":
            page["title"] = "Social Give Back"
        if slug == "about-us":
            a = page["about_data"]
            a["intro_paragraphs"][2] = (
                "As a member of the Golchha Organization, one of Nepal's oldest business groups, EON builds on "
                "a legacy of trust that goes back to the 1930s. We are the authorized distributor of Dahua in "
                "Nepal and work with internationally recognized brands including " + brands_text + ", bringing "
                "their products and support closer to the Nepali market."
            )
            a["history_paragraphs"][1] = (
                "Today, from Golchha House in Ganabahal, Kathmandu, EON Technology serves dealers, system "
                "integrators, corporate offices, banks, hospitality groups and institutions across Nepal, with "
                f"{products_floor}+ genuine products from {n_brands} global brands."
            )
            if len(a.get("timeline_items", [])) >= 6:
                a["timeline_items"][5]["text"] = (
                    "Added HP, Posiflex and Sunson IoT and launched the online catalogue, now "
                    f"{products_floor}+ genuine products from {n_brands} brands."
                )
        if slug == "relations":
            page["partner_description"] = (
                "EON Technology represents leading international brands across surveillance, computing, "
                "POS, storage, networking and gaming hardware."
            )
            groups = page.get("partner_groups", [])
            names = {b["name"] for g in groups for b in g.get("brands", [])}
            for g in groups:
                if g.get("group_title", "").startswith("Monitors, Computing") and "HP" not in names:
                    g["brands"].append({"name": "HP"})
            if "Posiflex" not in names:
                groups.append({"group_title": "POS & Commercial Systems", "brands": [{"name": "Posiflex"}, {"name": "Sunson IoT"}]})
        if slug == "sitemap":
            for sec in page.get("detail_sections", []):
                sec["description"] = (
                    "Browse every hardware category in the catalogue, explore our brands (" + brands_text + "), "
                    "or see complete IT and security solutions on the Solutions page."
                )

    apply_page_descriptions(h, products_floor, n_brands)
    apply_card_copy(h)
    ship_content_media(h)

    h.save()
    print(f"Updated: {n_products} products, {n_brands} brands, {n_categories} top categories")


# Page descriptions: the intro (and follow-up line) each page opens with. The intro is also
# used as the page's search-engine description, so it is written to stand on its own.
CORPORATE = {
    "career": (
        "Build what's next for Nepal's technology market. At EON Technology you work with world-class "
        "brands, real customers and a team that backs you, whether you sell, support or keep the supply chain moving.",
        "We hire for curiosity and ownership. Send your CV through our contact page and tell us the role that excites you.",
    ),
    "relations": (
        "Strong distribution is built on relationships. EON Technology links global manufacturers with "
        "Nepal's dealers, system integrators and institutions through trust, shared expertise and long-term partnership.",
        "Each brand we represent gets a committed local partner; each dealer gets genuine stock and support they can count on.",
    ),
    "philanthropy": (
        "Technology should open doors for everyone. Through the Golchha Organization's tradition of giving "
        "back, EON Technology supports digital access, skills and learning in the communities we serve.",
        "Our focus is where we can help most: equipping classrooms, training young technicians and widening access to technology.",
    ),
    "edu-tech": (
        "Give every student a modern campus. EON Technology equips schools, colleges and universities with "
        "computer labs, classroom displays, campus networks and safety surveillance from one accountable partner.",
        "We help plan, supply and support each project, so teachers can teach and IT teams can stop firefighting.",
    ),
    "social-get-back": (
        "Responsible technology lasts longer. We repair before we replace, use genuine spare parts and "
        "support community initiatives that keep useful devices working and out of landfill.",
        "Small choices, made at scale across a distribution network, add up to a meaningful difference.",
    ),
    "eon-foundation": (
        "Investing in the people who will build Nepal's digital future. EON Foundation supports practical "
        "technical training and community initiatives that turn curiosity into careers.",
        "",
    ),
    "sitemap": (
        "Everything EON Technology offers, in one place: the product catalogue, brands, complete solutions, "
        "the service center, company pages and ways to get in touch.",
        "",
    ),
}
GRID_DESCRIPTIONS = {
    "news-and-events": "Product launches, partner programmes and company news from EON Technology Pvt. Ltd.",
    "blogs": "Practical guides to surveillance, networking, storage and IT hardware from the EON Technology team.",
}
SERVICES = {
    "value-added-distribution": (
        "Distribution that does more than deliver boxes. EON Technology brings global brands to Nepal with "
        "genuine stock, fair pricing, reliable delivery and the technical and after-sales support that helps our partners win.",
        "From the first quotation to installation and warranty, one partner handles it all, so you can focus on your customers.",
    ),
    "managed-service-and-support": (
        "Keep cameras recording, networks online and systems running. Our engineers maintain and repair your "
        "IT and security infrastructure so small problems never become business downtime.",
        "Ideal for offices, banks, retail chains, hotels and campuses that depend on technology every hour of the day.",
    ),
    "channel-campaigns-and-offers": (
        "Programmes that help our partners sell more: seasonal schemes, launch bundles and festive campaigns "
        "across leading brands, designed to move stock faster and grow margins.",
        "Registered dealers hear about every campaign first. Ask your EON sales representative which offers fit your business.",
    ),
    "enterprise-b2b-marketing-services": (
        "Turn great products into real demand. EON Technology helps brands and partners grow together with "
        "joint campaigns, product training and ready-to-use sales material for Nepal's market.",
        "Brands gain reach across the country; partners gain the knowledge and confidence to sell.",
    ),
    "warranty-and-rma-financing": (
        "Buy with confidence. Every product we distribute carries genuine manufacturer warranty, tracked by "
        "serial number, with a straightforward local claims process and clear terms for business partners.",
        "When something goes wrong, you get a quick, fair and transparent resolution.",
    ),
}
SOLUTIONS = {
    "storage": None,  # written with the product lines above
    "computer-accessories": (
        "Keyboards, mice, cabinets, power supplies and everyday peripherals",
        "Everything a desk needs to work well. EON Technology supplies keyboards, mice, PC cabinets, power "
        "supplies and accessories from Intex and Ant Esports to dealers, offices and system builders across Nepal.",
        "Genuine products, steady stock and manufacturer warranty on every unit.",
    ),
    "laptop": (
        "Acer, Lenovo and HP laptops for study, business and creative work",
        "The right laptop for every user. EON Technology distributes genuine Acer, Lenovo and HP laptops, from "
        "lightweight everyday machines for students to dependable business notebooks for growing teams.",
        "Every unit comes with official manufacturer warranty and local support in Kathmandu.",
    ),
    "gaming": (
        "Gaming peripherals, cabinets and power supplies from Ant Esports",
        "Built for players who take their setup seriously. EON Technology brings Ant Esports keyboards, mice, "
        "headsets, cabinets and power supplies to Nepal's gamers, PC builders and gaming cafés.",
        "Genuine gear with warranty support, so you can focus on the game, not the hardware.",
    ),
    "network": (
        "Switches, routers, recorders and the backbone that connects them",
        "A fast, stable network is the foundation of every modern business. EON Technology supplies PoE "
        "switches, routers, network recorders and cabling for offices, campuses and surveillance projects.",
        "We help integrators choose the right equipment and support it long after installation.",
    ),
    "surveillance": (
        "Dahua and CP Plus cameras, recorders and complete security systems",
        "See everything that matters. As the authorized distributor of Dahua in Nepal, EON Technology delivers "
        "IP and HD cameras, network recorders and complete security systems alongside CP Plus.",
        "From a single shop to a multi-site enterprise, we help you build surveillance you can rely on.",
    ),
}
SERVICE_CENTER = {
    "component-level-micro-repair": (
        "Board-level diagnosis and repair that brings faulty devices back to life.",
        "Many faults don't need a new device. Our technicians diagnose problems at board level and repair them "
        "with genuine parts, saving you time, money and unnecessary replacements.",
    ),
    "enterprise-surveillance-sla": (
        "Scheduled maintenance that keeps business security systems recording.",
        "Cameras that stop recording are worse than no cameras at all. Our engineers maintain recorders and "
        "cameras on site, keep firmware up to date and resolve faults fast.",
    ),
    "structured-cabling-fiber-splicing": (
        "Clean, tested and documented network cabling and fiber.",
        "Good networks start with good cabling. We install, terminate and test copper and fiber runs and hand "
        "over clear documentation, so your network is easy to support for years.",
    ),
    "official-warranty-rma-processing": (
        "Fast, transparent manufacturer warranty claims and replacements.",
        "Bring in a product under warranty and we handle the claim with the manufacturer, keep you updated, "
        "and get you back up and running as quickly as possible.",
    ),
}


def ship_content_media(h):
    """backend/media is not in git or the server image, so images the page content uses are copied
    into public/content-media/ (shipped with the frontend) and the content points there instead."""
    import re
    import shutil

    public_dir = BASE_DIR.parent / "public" / "content-media"
    pattern = re.compile(r"^/media/(.+)$")

    def fix(value):
        if isinstance(value, dict):
            return {k: fix(v) for k, v in value.items()}
        if isinstance(value, list):
            return [fix(v) for v in value]
        if isinstance(value, str):
            m = pattern.match(value)
            if m:
                src = BASE_DIR / "media" / m.group(1)
                dest = public_dir / m.group(1).replace("/", "__")
                if src.exists():
                    public_dir.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(src, dest)
                if dest.exists():
                    return "/content-media/" + dest.name
        return value

    for field in HomePageContent._meta.concrete_fields:
        value = getattr(h, field.attname)
        if isinstance(value, (str, list, dict)):
            setattr(h, field.attname, fix(value))


def apply_card_copy(h):
    """Long card descriptions (110-150 words) from card_copy.py; fails loudly if a card is missing."""
    import card_copy as cc

    missing = []

    def fill(sections, copy, where):
        by_heading = {s.get("heading"): s for s in sections}
        for heading, text in copy.items():
            if heading in by_heading:
                by_heading[heading]["description"] = text
            else:
                missing.append(f"{where}: {heading}")

    for item in h.products_items:
        if item.get("id") in cc.SOLUTIONS:
            fill(item["detail_page"].get("detail_sections", []), cc.SOLUTIONS[item["id"]], item["id"])
    for page in h.services_nav_pages:
        if page.get("slug") in cc.SERVICES:
            fill(page.get("detail_sections", []), cc.SERVICES[page["slug"]], page["slug"])
    for page in h.corporate_nav_pages:
        if page.get("slug") in cc.CORPORATE:
            fill(page.get("detail_sections", []), cc.CORPORATE[page["slug"]], page["slug"])
        if page.get("slug") == "blogs":
            posts = {p.get("title"): p for p in page.get("posts", [])}
            for title, text in cc.BLOGS.items():
                if title in posts:
                    posts[title]["content"] = text
                else:
                    missing.append(f"blogs: {title}")
    for item in h.services_items:
        cards = cc.SERVICE_CENTER.get(item.get("slug"))
        if cards:
            dp = item.setdefault("detail_page", {})
            dp["detail_sections"] = [
                {"heading": heading, "description": text, "image": image,
                 "cta_text": "Book Service Request", "cta_link": "/service-center#repair-directory"}
                for heading, image, text in cards
            ]
    if missing:
        raise SystemExit("Card copy has no matching card for:\n  " + "\n  ".join(missing))


def apply_page_descriptions(h, products_floor, n_brands):
    for page in h.corporate_nav_pages:
        slug = page.get("slug")
        if slug in CORPORATE:
            page["overview_intro"], page["overview_continuation"] = CORPORATE[slug]
        if slug in GRID_DESCRIPTIONS:
            page["overview_intro"] = GRID_DESCRIPTIONS[slug]
        if slug == "about-us":
            a = page["about_data"]
            a["intro_tagline"] = "Genuine technology for Nepal, backed by a legacy of trust"
            a["intro_subtitle"] = "We Are A Value Added Distributor"
            a["intro_paragraphs"][0] = (
                "EON Technology Pvt. Ltd., a member of the Golchha Organization, brings the world's leading "
                "technology brands to Nepal. We are the authorized distributor of Dahua and supply surveillance, "
                "networking, storage, computing, POS and gaming technology to dealers, system integrators, "
                "businesses and institutions across the country."
            )
    for page in h.services_nav_pages:
        if page.get("slug") in SERVICES:
            page["overview_intro"], page["overview_continuation"] = SERVICES[page["slug"]]
    for item in h.products_items:
        spec = SOLUTIONS.get(item.get("id"))
        if spec:
            item["desc"], item["detail_page"]["overview_intro"], item["detail_page"]["overview_continuation"] = spec
    for item in h.services_items:
        spec = SERVICE_CENTER.get(item.get("slug"))
        if spec:
            item["desc"] = spec[0]
            dp = item.setdefault("detail_page", {})
            dp["overview_intro"] = spec[1]
    cp = dict(h.channel_partner_page or {})
    cp["hero_description"] = (
        f"Grow your business with genuine stock from {n_brands} global brands, dealer pricing and a distributor "
        "that stands behind every sale: surveillance, networking, storage, laptops, POS and gaming, all from one partner."
    )
    cp["solutions_subheading"] = "Complete technology categories, ready for your customers, with genuine warranty and local support."
    h.channel_partner_page = cp


if __name__ == "__main__":
    run()
    from django.core.cache import cache
    from efrontend.content_version import bump

    bump()
    cache.clear()
