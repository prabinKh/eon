"""
Apply the rewritten copy for the Services and Corporate pages (text only: images, links and layout are kept)
and, optionally, the site's brown theme colour.

    python manage.py update_site_copy                 # text only
    python manage.py update_site_copy --theme-color   # text + set the company theme colour to #C87A24
    python manage.py update_site_copy --dry-run       # show which pages would change

Pages are matched by slug; anything not listed below is left alone.
"""
import copy

from django.core.management.base import BaseCommand
from django.db import transaction

from company.models import Company
from efrontend.models import HomePageContent

BROWN_THEME = "#C87A24"

SERVICES = {
  "value-added-distribution": {
    "overview_heading": "Value Added Distribution",
    "overview_intro": "We do more than move boxes. EON Technology brings global technology brands to Nepal and gives every dealer, integrator and business buyer what they need around the product: genuine stock, fair pricing, fast delivery, technical help and real after-sales service.",
    "overview_continuation": "From the first quotation to installation and warranty, one partner handles it all, so you can focus on selling and serving your customers.",
    "sections": [
      ("Nationwide Distribution", "A network of 500+ channel partners across Nepal relies on EON for IT hardware, surveillance, networking, gaming and enterprise systems. Commercial dealers, system integrators and government projects get authorised, manufacturer-backed stock through a single, dependable source."),
      ("Retail and Online", "We supply retail showrooms across the country and support business and online sellers with authentic, serial-traceable products, transparent MRP pricing and priority access to stock in Nepal's key technology hubs."),
      ("Logistics and Supply Chain", "Customs clearance, warehousing, stock allocation and dispatch to all 7 provinces are handled in-house. Orders move quickly, stock levels stay visible and partners can plan with confidence."),
      ("Warranty & Repair Service", "Our authorised service centre at Ganabahal, Kathmandu provides certified repairs, component-level work and direct manufacturer RMA, so your customers are never left waiting on a faulty product."),
      ("Consulting, Installation & Maintenance", "Need help choosing the right equipment? Our engineers size the solution, prepare the bill of materials, install on site and keep it running with annual maintenance contracts."),
    ],
  },
  "managed-service-and-support": {
    "overview_heading": "Managed Service & Support",
    "overview_intro": "Keep your IT and security systems running without surprises. Our certified engineers monitor, maintain and repair your equipment on agreed response times, so problems are fixed before they disrupt your business.",
    "overview_continuation": "Ideal for offices, banks, retail chains, campuses and multi-site organisations that cannot afford downtime on cameras, networks or servers.",
    "sections": [
      ("Infrastructure Support & Diagnostics", "Certified engineers troubleshoot multi-site NVR/XVR systems, managed PoE switches, servers and workstation fleets, with clear service levels and regular health checks."),
      ("Structured Cabling & Commissioning", "Clean, documented installations: rack assembly, Cat6 and fibre termination, power planning and a full hand-over pack, so your network is easy to support for years."),
    ],
  },
  "channel-campaigns-and-offers": {
    "overview_heading": "Channel Campaigns & Offers",
    "overview_intro": "Grow your sales with programmes built for our partners: seasonal schemes, volume-based rewards, launch bundles and festive campaigns that help products move off your shelves faster.",
    "overview_continuation": "Registered dealers are informed of every new campaign first. Ask your EON sales representative which offers fit your business.",
    "sections": [
      ("Seasonal Partner Schemes & Bundles", "Multi-brand bundles across Dahua, CP Plus, Intex, Ant Esports and Bestor, designed to give registered dealers better margins and easier sell-through."),
    ],
    "cta": [("Become a Dealer", "/contact")],
  },
  "enterprise-b2b-marketing-services": {
    "overview_heading": "Enterprise B2B Marketing Services",
    "overview_intro": "We help global brands and local partners win in Nepal's market together: joint campaigns, technical workshops, dealer roadshows and ready-to-use sales material that turn new products into real demand.",
    "overview_continuation": "Brands gain reach across the country; partners gain the knowledge and tools to sell with confidence.",
    "sections": [
      ("Partner Roadshows & Product Training", "City-by-city training sessions, live product demonstrations and co-branded marketing material tailored to each regional market in Nepal."),
    ],
  },
  "warranty-and-rma-financing": {
    "overview_heading": "Warranty & RMA Financing",
    "overview_intro": "Buy with peace of mind. Every product we distribute carries a genuine manufacturer warranty, tracked by serial number, with fast replacement for dead-on-arrival units and clear purchase terms for business partners.",
    "overview_continuation": "Our goal is simple: when something goes wrong, you get a quick, fair and transparent resolution.",
    "sections": [
      ("Genuine Manufacturer Warranty", "Each serialised unit from EON Technology is covered by a verified manufacturer warranty, with a straightforward local RMA process that keeps replacements quick."),
    ],
  },
}

CORPORATE = {
  "career": {
    "overview_heading": "Careers at EON Technology",
    "overview_intro": "Build your career with one of Nepal's growing technology distributors. We are looking for people who enjoy solving problems: pre-sales engineers, channel account managers, logistics specialists and certified service technicians.",
    "overview_continuation": "Interested? Send your CV through our contact page and tell us which role you are applying for.",
  },
  "relations": {
    "overview_heading": "The Relation Ecosystem",
    "sections": [
      ("Partnerships Built on Trust", "EON Technology connects global manufacturers with system integrators, authorised dealers and institutional customers across Nepal. Long-term collaboration, shared technical support and honest business practice are what keep this ecosystem growing."),
    ],
  },
  "philanthropy": {
    "overview_heading": "Community & Philanthropy",
    "overview_intro": "We believe a growing business should help its community grow too. Our philanthropy focuses on what we know best: technology, skills and digital access.",
    "overview_continuation": "By supporting schools and young learners, we help more people in Nepal take part in the digital economy.",
    "sections": [
      ("Digital Access for Community Schools", "Computers for IT labs, networking equipment and classroom displays for under-resourced schools and vocational training centres."),
    ],
  },
  "edu-tech": {
    "overview_heading": "Edu-Tech Infrastructure",
    "overview_intro": "Everything a modern campus needs, from one partner: smart classrooms, interactive displays, campus Wi-Fi, computer labs and safety surveillance for schools, colleges and universities.",
    "overview_continuation": "We plan, supply, install and support, so teachers can focus on teaching and IT teams on what matters.",
    "sections": [
      ("Smart Classrooms & Computer Labs", "Ready-to-deploy student workstations, classroom displays, campus IP camera coverage and reliable high-density Wi-Fi designed for busy educational environments."),
    ],
    "cta": [("Request a Campus Proposal", "/contact")],
  },
  "social-get-back": {
    "overview_heading": "Social Responsibility & Green IT",
    "overview_intro": "Responsible technology means using products for longer and disposing of them properly. We repair before we replace, and we support community programmes that make technology more sustainable.",
    "sections": [
      ("Repair First, Less E-Waste", "Component-level repairs and genuine spare parts give devices a longer life and keep working boards out of landfill."),
    ],
  },
  "eon-foundation": {
    "overview_heading": "EON Foundation",
    "overview_intro": "The EON Foundation supports technical scholarships, hands-on apprenticeships and community relief across Nepal, investing in the people who will build the country's digital future.",
    "sections": [
      ("Training Future Hardware Engineers", "Mentored apprenticeships at our Kathmandu service laboratory give aspiring electronics and networking technicians real, practical experience."),
    ],
  },
  "sitemap": {
    "overview_heading": "Site Directory",
    "overview_intro": "Find your way around EON Technology: browse the product catalogue, explore our brands and enterprise solutions, book a service, or learn more about the company.",
  },
}


def apply(page, spec):
    for key in ("overview_heading", "overview_intro", "overview_continuation"):
        if key in spec:
            page[key] = spec[key]
    sections = page.get("detail_sections") or []
    for i, (heading, desc) in enumerate(spec.get("sections", [])):
        if i < len(sections):
            sections[i]["heading"] = heading
            sections[i]["description"] = desc
    for i, (text, link) in enumerate(spec.get("cta", [])):
        if i < len(sections) and not sections[i].get("cta_text"):
            sections[i]["cta_text"], sections[i]["cta_link"] = text, link
    page["detail_sections"] = sections




class Command(BaseCommand):
    help = "Apply the rewritten Services/Corporate page copy (and optionally the brown theme colour)."

    def add_arguments(self, parser):
        parser.add_argument("--theme-color", action="store_true", help=f"Also set every company's theme colour to {BROWN_THEME}.")
        parser.add_argument("--dry-run", action="store_true", help="Show what would change without saving.")

    @transaction.atomic
    def handle(self, *args, **options):
        dry = options["dry_run"]
        for content in HomePageContent.objects.all():
            services = copy.deepcopy(content.services_nav_pages or [])
            corporate = copy.deepcopy(content.corporate_nav_pages or [])
            changed = []
            for page in services:
                if page.get("slug") in SERVICES:
                    apply(page, SERVICES[page["slug"]])
                    changed.append(page["slug"])
            for page in corporate:
                if page.get("slug") in CORPORATE:
                    apply(page, CORPORATE[page["slug"]])
                    changed.append(page["slug"])
                if page.get("template") == "about" and isinstance(page.get("about_data"), dict):
                    tagline = page["about_data"].get("intro_tagline", "")
                    page["about_data"]["intro_tagline"] = tagline.replace("Technologoy", "Technology").replace(
                        "PVT Ltd Is In The Frontier Of IT Revolution", "Pvt. Ltd. Is at the Frontier of the IT Revolution")
            self.stdout.write(f"Home content {content.pk}: {', '.join(changed) or 'no matching pages'}")
            if not dry:
                content.services_nav_pages = services
                content.corporate_nav_pages = corporate
                content.save()  # signals clear the API cache

        if options["theme_color"]:
            for company in Company.objects.all():
                self.stdout.write(f"Theme colour for {company.name}: {company.theme_color} -> {BROWN_THEME}")
                if not dry:
                    company.theme_color = BROWN_THEME
                    company.save(update_fields=["theme_color"])

        if dry:
            transaction.set_rollback(True)
            self.stdout.write(self.style.WARNING("Dry run: nothing was saved."))
        else:
            self.stdout.write(self.style.SUCCESS("Site copy updated."))
