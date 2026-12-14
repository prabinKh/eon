import type { CorporateNavPage } from "@/api/homeContentService";
import { toSolutionSlug } from "./solutionPageDefaults";

export const DEFAULT_CORPORATE_HERO_IMAGE =
  "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1800&q=85";

export const DEFAULT_NEWS_HERO_IMAGE =
  "https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=1800&q=85";

export const DEFAULT_CORPORATE_NAV_PAGES: CorporateNavPage[] = [
  {
    id: "about-us",
    title: "About Us",
    slug: "about-us",
    template: "about",
    hero_image: DEFAULT_CORPORATE_HERO_IMAGE,
    breadcrumb_parent: "",
    about_data: {
      intro_title: "About Us",
      intro_tagline: "EOn Is In The Frontier Of IT Revolution",
      intro_subtitle: "We Are A Value Added Distributor",
      intro_paragraphs: [
        "EON Technology Pvt. Ltd., a member of the Golchha Organization, is a growing technology distribution company dedicated to bringing innovative, reliable, and accessible technology solutions to Nepal. With a focus on Information Technology, security and surveillance, networking, communications, and consumer electronics, EON connects global technology brands with businesses, institutions, and consumers across the country.",
        "Driven by a vision to make advanced technology more accessible, EON delivers a diverse portfolio of products designed to meet the evolving needs of modern businesses and individuals. From advanced CCTV and surveillance systems to computers, laptops, storage solutions, networking equipment, computer accessories, and smart technology products, the company brings together quality, performance, and innovation under one roof.",
        "As a member of the renowned Golchha Organization, EON builds upon a legacy of business excellence, trust, and commitment. The company works with internationally recognized technology brands, including Dahua, CP PLUS, Acer, Lenovo, Ant Esports, Intex, BESTOR, and other leading technology manufacturers, bringing their products and solutions closer to the Nepali market.",
        "EON's portfolio spans multiple technology segments, including security and surveillance solutions, IT hardware, computing devices, data storage, networking products, computer peripherals, and consumer electronics. This diverse offering enables business partners to access a wide range of technology products through a trusted distribution channel.",
        "As a technology distribution partner, EON Technology focuses on delivering comprehensive product solutions to resellers, system integrators, corporate clients, institutional customers, and business partners. By connecting international manufacturers with Nepal's growing technology market, the company aims to create an efficient and dependable distribution ecosystem.",
      ],
      vision_heading: "Our Vision",
      vision_text:
        "To lead Nepal's IT & Security distribution landscape by enabling business partners and enterprises with authentic, future-ready technology infrastructure and trusted after-sales excellence.",
      mission_heading: "Our Mission",
      mission_text:
        "To deliver world-class hardware solutions, frictionless nationwide channel fulfillment, official warranty assurance, and long-term partner profitability across every province of Nepal.",
      core_values_heading: "Core Values",
      core_values: [
        {
          title: "Positive Mindset",
          desc: "Approaching channel challenges with ownership, resilience, and a partner-first attitude.",
        },
        {
          title: "Innovative",
          desc: "Embracing emerging AI, surveillance, optical networking, and modern workspace solutions.",
        },
        {
          title: "Trustworthy",
          desc: "100% genuine serial-tracked hardware with verified manufacturer warranties and honest pricing.",
        },
        {
          title: "Responsible",
          desc: "Standing firmly behind every partner sale with certified RMA turnaround and technical support.",
        },
      ],
      history_heading: "History",
      history_paragraphs: [
        "Founded with a mission to streamline B2B technology access across Nepal, EON Technology steadily expanded from core IT peripherals into an authorized multi-brand distribution powerhouse.",
        "Today from our corporate headquarters and Authorized Service Hub in Ganabahal, Kathmandu, EON Technology serves over 500 active channel dealers, system integrators, banks, hospitality groups, and government institutions across all provinces.",
      ],
      history_image:
        "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=900&q=80",
      timeline_heading: "Our Story And Journey",
      timeline_items: [
        { year: "2008", text: "Established core IT hardware trading and regional channel supply in Kathmandu." },
        { year: "2012", text: "Expanded B2B dealer network across major commercial hubs outside Kathmandu Valley." },
        { year: "2016", text: "Added enterprise surveillance, IP security cameras, and structured networking product lines." },
        { year: "2019", text: "Launched dedicated Authorized Component-Level RMA & Service Hub at Ganabahal." },
        { year: "2022", text: "Expanded official portfolio with Ant Esports, Bestor, CP Plus, Dahua, and Intex lines." },
        { year: "2025", text: "Added HP, Posiflex and Sunson IoT and launched the online catalogue, now 260+ genuine products from 9 brands." },
      ],
      who_we_are_heading: "Who We Are",
      who_we_are_paragraphs: [
        "EON Technology Pvt. Ltd. is a technology distribution company in Nepal and a member of the Golchha Organization, bringing trusted global technology brands and innovative solutions closer to businesses and consumers. We specialize in IT products, security and surveillance systems, networking solutions, computing devices, storage, and consumer electronics.",
        "Backed by the legacy of the Golchha Organization, we strive to make advanced technology accessible, empower businesses, and contribute to Nepal's digital transformation.",
      ],
      who_we_are_image: "/eon-team-who-we-are.jpg",
    },
  },
  {
    id: "vacancies",
    title: "Career",
    slug: "career",
    template: "detail",
    hero_image: DEFAULT_CORPORATE_HERO_IMAGE,
    breadcrumb_parent: "Corporate",
    overview_heading: "Careers at EON Technology",
    overview_intro:
      "Join Nepal's fast-growing technology distribution and engineering team. We look for passionate pre-sales engineers, channel account managers, logistics specialists, and certified service technicians.",
    overview_continuation: "",
    detail_sections: [
      {
        heading: "Channel Sales & Business Development Executive",
        description:
          "Kathmandu / Nationwide · Full-Time\nDrive B2B dealer relationships, quarterly target growth, and enterprise project coordination across IT, Networking, and Surveillance brands.",
        image:
          "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=900&q=80",
        cta_text: "Apply via Contact",
        cta_link: "/contact",
      },
      {
        heading: "RMA & Component Hardware Service Engineer",
        description:
          "Ganabahal, Kathmandu · Full-Time\nHandle motherboard component diagnostics, NVR/XVR repairs, firmware compliance, and fast RMA turnarounds at our Authorized Service Center.",
        image:
          "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=900&q=80",
        cta_text: "Apply via Contact",
        cta_link: "/contact",
      },
    ],
  },
  {
    id: "news-and-events",
    title: "News and Events",
    slug: "news-and-events",
    template: "cards_grid",
    hero_image: DEFAULT_NEWS_HERO_IMAGE,
    breadcrumb_parent: "Corporate",
    grid_kicker: "NEWS AND EVENTS",
    grid_heading: "News And Events",
    posts: [
      {
        id: "news-partner-summit-2025",
        title: "EON Technology Partner Summit 2025",
        excerpt: "",
        content:
          "Over 250 channel partners, system integrators, and regional dealers gathered in Kathmandu to explore EON Technology's 2025 enterprise surveillance, AI NVR, and high-speed networking lineup along with quarterly partner rebate programs.",
        image:
          "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80",
        author: "EON Editorial",
        date: "1/11/2025",
      },
      {
        id: "news-surveillance-workshop",
        title: "Authorized Surveillance Knowledge Sharing Session",
        excerpt: "",
        content:
          "Technical workshop covering IP camera PoE power budgeting, AI perimeter analytics, and structured rack installation for commercial integrators across Nepal.",
        image:
          "https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=900&q=80",
        author: "EON Technical Team",
        date: "12/26/2024",
      },
      {
        id: "news-channel-excellence-awards",
        title: "Annual Dealer Excellence Awards Night",
        excerpt: "",
        content:
          "Recognizing top-performing regional distributors and enterprise partners across IT peripherals, monitors, and security hardware.",
        image:
          "https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=900&q=80",
        author: "EON Channel Team",
        date: "11/12/2024",
      },
      {
        id: "news-gaming-expo",
        title: "Ant Esports Gaming Gear Roadshow Kathmandu",
        excerpt: "",
        content:
          "Live hands-on showcase featuring mechanical keyboards, RGB cabinets, liquid coolers, and high-refresh curved gaming monitors.",
        image:
          "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=900&q=80",
        author: "EON Marketing",
        date: "10/04/2024",
      },
      {
        id: "news-rma-expansion",
        title: "Expanded Component RMA Facility at Ganabahal",
        excerpt: "",
        content:
          "Commissioned additional BGA rework benches and automated burn-in testing stations to cut warranty repair turnarounds below 48 hours.",
        image:
          "https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=900&q=80",
        author: "EON Service Center",
        date: "08/18/2024",
      },
      {
        id: "news-pokhara-dealer-meet",
        title: "Pokhara & Western Province Dealer Meetup",
        excerpt: "",
        content:
          "Regional channel alignment session covering direct dispatch logistics, hospitality POS solutions, and resort CCTV deployments.",
        image:
          "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=900&q=80",
        author: "EON Channel Team",
        date: "07/09/2024",
      },
    ],
  },
  {
    id: "blogs",
    title: "Blogs",
    slug: "blogs",
    template: "cards_grid",
    hero_image: "",
    breadcrumb_parent: "Corporate",
    grid_kicker: "BLOGS",
    grid_heading: "Blogs",
    posts: [
      {
        id: "blog-smart-storage-2025",
        title: "Smart Data Storage Solutions for Nepal - 2025",
        excerpt:
          "How NVMe SSDs, enterprise NAS/SAN arrays, and surveillance-grade drives transform business resilience across Nepal's growing digital offices.",
        content:
          "Modern businesses in Nepal generate unprecedented volumes of high-resolution CCTV footage, financial records, and cloud backups. Selecting the right mix of PCIe Gen4 NVMe boot drives, enterprise SATA pools, and dedicated NVR storage ensures zero frame drops and rapid recovery during power disruptions.",
        image:
          "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=900&q=80",
        author: "EON Admin",
        date: "2/10/2025",
      },
      {
        id: "blog-poe-switch-planning",
        title: "Designing Reliable PoE Networks for Multi-Floor CCTV",
        excerpt:
          "Key guidelines on total PoE wattage budgets, gigabit uplinks, SFP fiber runs, and surge protection when deploying IP cameras.",
        content:
          "When scaling beyond 16 IP cameras across multiple floors, under-sizing PoE switch budgets causes night-vision IR drops and random camera reboots. Always maintain a 25% power headroom and use gigabit SFP uplinks for core NVR traffic.",
        image:
          "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=900&q=80",
        author: "EON Network Engineering",
        date: "1/24/2025",
      },
      {
        id: "blog-pos-retail-efficiency",
        title: "How Touch POS Terminals Speed Up Retail Checkout",
        excerpt:
          "Upgrade billing counters with rugged dual-display POS hardware, thermal receipt printers, and high-speed 2D barcode scanners.",
        content:
          "Supermarkets, pharmacies, and restaurants rely on fast billing uptime. Pairing capacitive touch POS terminals with USB/Bluetooth 2D scanners and reliable 80mm thermal printers cuts queue times by up to 45%.",
        image:
          "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=900&q=80",
        author: "EON Admin",
        date: "1/05/2025",
      },
      {
        id: "blog-gaming-monitors-guide",
        title: "IPS vs Curved VA Monitors: Choosing for Creative & Gaming Setups",
        excerpt:
          "Compare refresh rates, response times, color accuracy, and connectivity ports before stocking or upgrading monitors.",
        content:
          "Whether building an architectural CAD workstation or an esports arena, understanding 144Hz-180Hz IPS color fidelity versus deep-contrast curved VA panels ensures customers get peak clarity.",
        image:
          "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=900&q=80",
        author: "EON Product Desk",
        date: "12/14/2024",
      },
      {
        id: "blog-genuine-warranty-matters",
        title: "Why Official Distributor Serial Tracking Protects Your Business",
        excerpt:
          "Avoid grey-market compatibility headaches by verifying serialized official warranty coverage and genuine RMA spare support.",
        content:
          "Every hardware batch distributed by EON Technology is logged by serial number for direct manufacturer warranty authentication and prioritized local component replacement at Ganabahal, Kathmandu.",
        image:
          "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=900&q=80",
        author: "EON Admin",
        date: "11/28/2024",
      },
      {
        id: "blog-workstation-psu-cooling",
        title: "Sizing 80+ Bronze & Gold PSUs for High-Load Workstations",
        excerpt:
          "Protecting GPUs, multi-core CPUs, and storage arrays starts with stable voltage rails and active airflow cabinet design.",
        content:
          "Nepal's fluctuating AC mains demand quality SMPS units with OVP, UVP, and SCP protection paired with multi-fan mesh cabinets to prevent thermal throttling.",
        image:
          "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=900&q=80",
        author: "EON Hardware Lab",
        date: "10/30/2024",
      },
    ],
  },
  {
    id: "relations",
    title: "Relations",
    slug: "relations",
    template: "detail",
    hero_image: DEFAULT_CORPORATE_HERO_IMAGE,
    breadcrumb_parent: "",
    overview_heading: "The Relation Ecosystem",
    overview_intro: "",
    overview_continuation: "",
    detail_sections: [
      {
        heading: "The Relation Ecosystem",
        description:
          "At EON Technology, our strong channel relationships connect global technology manufacturers, system integrators, authorized retail dealers, and institutional end-customers across Nepal. Through continuous collaboration, joint engineering support, and honest channel ethics, our ecosystem powers digital growth nationwide.",
        image:
          "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=900&q=80",
      },
    ],
    highlight_band: {
      heading: "Verticals",
      description:
        "We serve Nepal's critical economic verticals including Government & Public Sector, Large Banking & Telecom Enterprises, Healthcare & Hospitality Private Sector, SMB Dealers & Retail Outlets, and Education Campuses — accelerating reliable digital infrastructure transformation across every province.",
      image:
        "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=80",
    },
    partner_heading: "Strategic Partnerships",
    partner_description:
      "EON Technology proudly represents leading international technology brands across surveillance, IT peripherals, gaming hardware, networking, storage, and commercial POS solutions.",
    partner_groups: [
      {
        group_title: "Surveillance & Security Systems",
        brands: [{ name: "Dahua" }, { name: "CP Plus" }],
      },
      {
        group_title: "Computer Accessories, Peripherals & Gaming",
        brands: [{ name: "Ant Esports" }, { name: "Intex" }, { name: "Bestor" }, { name: "Correct" }],
      },
      {
        group_title: "Monitors, Computing & Enterprise",
        brands: [{ name: "Acer" }, { name: "Lenovo" }, { name: "Hexa" }],
      },
    ],
  },
  {
    id: "philanthropy",
    title: "Philanthropy",
    slug: "philanthropy",
    template: "detail",
    hero_image: DEFAULT_CORPORATE_HERO_IMAGE,
    breadcrumb_parent: "Corporate",
    overview_heading: "Community & Philanthropy",
    overview_intro:
      "EON Technology believes sustainable business growth goes hand-in-hand with uplifting local communities, supporting youth technical skills, and expanding digital literacy across Nepal.",
    overview_continuation: "",
    detail_sections: [
      {
        heading: "Digital Access for Community Schools",
        description:
          "Providing IT lab computers, structured networking gear, and classroom display hardware to under-resourced schools and vocational training centers.",
        image:
          "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=900&q=80",
      },
    ],
  },
  {
    id: "edu-tech",
    title: "Edu-Tech",
    slug: "edu-tech",
    template: "detail",
    hero_image: DEFAULT_CORPORATE_HERO_IMAGE,
    breadcrumb_parent: "Corporate",
    overview_heading: "Edu-Tech Infrastructure",
    overview_intro:
      "Complete smart-classroom, interactive display, campus Wi-Fi, computer lab, and examination surveillance solutions designed for schools, colleges, and universities.",
    overview_continuation: "",
    detail_sections: [
      {
        heading: "Smart Classrooms & Lab Deployments",
        description:
          "Turnkey student workstation bundles, commercial monitors, campus IP camera safety grids, and high-density Wi-Fi networking engineered for educational campuses.",
        image:
          "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=900&q=80",
      },
    ],
  },
  {
    id: "social-get-back",
    title: "Social Get back",
    slug: "social-get-back",
    template: "detail",
    hero_image: DEFAULT_CORPORATE_HERO_IMAGE,
    breadcrumb_parent: "Corporate",
    overview_heading: "Social Responsibility & Green IT",
    overview_intro:
      "Championing responsible hardware lifecycle management, repair-first component sustainability at our RMA hub, and community outreach initiatives.",
    overview_continuation: "",
    detail_sections: [
      {
        heading: "Repair-First E-Waste Reduction",
        description:
          "Extending product lifespans through precision component-level micro-soldering and official spare parts replacement instead of premature board disposal.",
        image:
          "https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&w=900&q=80",
      },
    ],
  },
  {
    id: "eon-foundation",
    title: "EON Foundation",
    slug: "eon-foundation",
    template: "detail",
    hero_image: DEFAULT_CORPORATE_HERO_IMAGE,
    breadcrumb_parent: "Corporate",
    overview_heading: "EON Foundation",
    overview_intro:
      "Supporting technical scholarships, hardware vocational apprenticeships, and grassroots community relief initiatives across Nepal.",
    overview_continuation: "",
    detail_sections: [
      {
        heading: "Empowering Future Hardware Engineers",
        description:
          "Hands-on apprenticeship mentorship at EON Technology's Kathmandu laboratory training aspiring electronics and networking technicians.",
        image:
          "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80",
      },
    ],
  },
  {
    id: "sitemap",
    title: "Sitemap",
    slug: "sitemap",
    template: "detail",
    hero_image: DEFAULT_CORPORATE_HERO_IMAGE,
    breadcrumb_parent: "Corporate",
    overview_heading: "EON Technology Site Directory",
    overview_intro:
      "Quick navigation index across EON Technology's hardware catalog, enterprise solutions, authorized services, service center, and corporate portal.",
    overview_continuation: "",
    detail_sections: [
      {
        heading: "Products, Brands & Enterprise Solutions",
        description:
          "Browse all hardware categories under /category/all, explore Dahua, CP Plus, Ant Esports, Intex, and Bestor collections, or configure enterprise IT deployments under /solutions.",
        image:
          "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=900&q=80",
        cta_text: "Browse Catalog",
        cta_link: "/category/all",
      },
    ],
  },
];

export function buildDefaultCorporateNavPage(
  title: string,
  template: "about" | "cards_grid" | "detail" = "detail"
): CorporateNavPage {
  const cleanTitle = (title || "Corporate Page").trim();
  const slug = toSolutionSlug(cleanTitle);
  return {
    id: `corp-${Date.now()}`,
    title: cleanTitle,
    slug,
    template,
    hero_image: DEFAULT_CORPORATE_HERO_IMAGE,
    breadcrumb_parent: "Corporate",
    overview_heading: cleanTitle,
    overview_intro: `Overview and key highlights for ${cleanTitle} at EON Technology Pvt. Ltd.`,
    overview_continuation: "",
    grid_kicker: cleanTitle.toUpperCase(),
    grid_heading: cleanTitle,
    posts:
      template === "cards_grid"
        ? [
            {
              id: `post-${Date.now()}`,
              title: `${cleanTitle} Highlight`,
              excerpt: "Summary of this announcement or article.",
              content: "Full article content goes here.",
              image:
                "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80",
              author: "EON Admin",
              date: new Date().toLocaleDateString("en-US"),
            },
          ]
        : [],
    detail_sections: [
      {
        heading: `${cleanTitle} Overview`,
        description:
          "Add detailed highlights, initiatives, and showcase information here from the Admin editor.",
        image:
          "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=900&q=80",
      },
    ],
    about_data:
      template === "about"
        ? DEFAULT_CORPORATE_NAV_PAGES[0].about_data
        : undefined,
  };
}
