import type { ProductDetailPage, ProductDetailBlock, ServiceNavPage, ChannelPartnerPageConfig } from "@/api/homeContentService";

export const DEFAULT_CHANNEL_PARTNER_CONFIG: Required<ChannelPartnerPageConfig> = {
  hero_badge: "EON CHANNEL PARTNER PROGRAM",
  hero_title: "Become an EON Technology Channel Partner",
  hero_description:
    "Partner with Nepal's dedicated B2B technology distributor across Storage, Surveillance, Networking, Monitors, Gaming, and Accessories — backed by authorized brand warranties and fast RMA turnaround.",
  hero_cta_text: "Apply as EON Channel Partner",
  solutions_heading: "Best Enterprise IT & Hardware Solutions",
  solutions_subheading:
    "Explore turnkey technology categories and certified hardware architectures ready for your B2B customers across Nepal.",
  benefits: [
    {
      title: "100% Authorized Brand Distribution",
      desc: "Direct manufacturer-backed SKUs across Dahua, CP Plus, Ant Esports, Intex, Bestor, Acer, and Lenovo.",
    },
    {
      title: "Competitive B2B Channel Margins",
      desc: "Structured dealer pricing tiers, project registration protection, and quarterly partner incentives.",
    },
    {
      title: "Pre-Sales Engineering & BOM Sizing",
      desc: "Certified architects help size enterprise NVR/XVR clusters, PoE topologies, and NVMe storage stacks.",
    },
    {
      title: "Priority RMA & Service SLA",
      desc: "In-house component-level repair center at Ganabahal, Kathmandu with fast serial-tracked warranty swaps.",
    },
  ],
  form_badge: "PARTNER REGISTRATION",
  form_heading: "Become an EON Channel Partner Today",
  form_description:
    "Submit your business details below and our channel onboarding desk will activate your dealer account with B2B pricing and dedicated account support.",
};

export const DEFAULT_SOLUTION_HERO_IMAGE =
  "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1800&q=85";

export function toSolutionSlug(value: string): string {
  return (value || "solution")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "solution";
}

const STORAGE_SECTIONS: ProductDetailBlock[] = [
  {
    heading: "Entry Level Storage Dell ME5 Series",
    description:
      "The simple, fast, and affordable Dell PowerVault ME5 storage platform is purpose-built and optimized to handle SAN & DAS workloads across physical and virtual environments. Whether consolidating primary block storage, accelerating HPC scratch data, or supporting low-latency CCTV and NVR retention, PowerVault ME5 delivers enterprise performance, mixed drive expansion, and effortless management at an entry-level footprint.",
    image: "https://images.unsplash.com/photo-1597852074816-d933c7d2b988?auto=format&fit=crop&w=900&q=80",
  },
  {
    heading: "Mid Range Hybrid Storage Dell Unity XT Series",
    description:
      "Unity XT Hybrid Flash arrays deliver unified block and file storage supporting NFS, SMB, iSCSI, and Fibre Channel workloads in a streamlined 2U chassis. Engineered with dual-active controllers and CloudIQ analytics, Unity XT brings sub-millisecond responsiveness, linear snapshot scaling, and hardware-accelerated data reduction for mission-critical enterprise applications.",
    image: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=900&q=80",
  },
  {
    heading: "Mid Range NVMe Storage Dell PowerStore Series",
    description:
      "PowerStore unifies block, vVols, and file storage onto a dense end-to-end NVMe architecture with dynamic containers and built-in machine learning automation. Designed to scale capacity and compute independently, PowerStore enables seamless consolidation of relational databases, VDI clusters, and cloud-native workloads with always-on deduplication.",
    image: "https://images.unsplash.com/photo-1629654297299-c8506221ca97?auto=format&fit=crop&w=900&q=80",
  },
  {
    heading: "High End Storage Dell Powermax Series",
    description:
      "PowerMax consolidates the most demanding enterprise and mixed transactional workloads with ultra-low NVMe latency and massive multi-controller scalability. Built for real-time analytics, core banking, and Tier-0 enterprise ERP operations, PowerMax delivers multi-site synchronous replication, pervasive encryption, and unmatched cyber resilience.",
    image: "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=900&q=80",
  },
];

const COMPUTER_ACCESSORIES_SECTIONS: ProductDetailBlock[] = [
  {
    heading: "Mouse",
    description:
      "High-precision wired USB, wireless 2.4GHz, and ergonomic RGB optical mice engineered for office productivity, retail billing counters, and esports gaming setups. Featuring responsive DPI adjustment, durable micro-switches, and comfortable contoured grips across Intex, Ant Esports, and Bestor.",
    image: "/media/products/images/7c71f54dc9_Artboard_3_11.png",
    category_slug: "keyboards-mice",
    cta_text: "View Product",
    cta_link: "/category/keyboards-mice",
  },
  {
    heading: "Motherboard",
    description:
      "Reliable Intel and AMD desktop motherboards supporting high-speed DDR4/DDR5 memory, NVMe M.2 slots, Gigabit LAN, and solid-state power delivery. Engineered for commercial workstations, educational labs, and custom PC integrators with official EON Technology warranty backing.",
    image: "/media/products/images/85d1064ae9_photo-1587829741301-dc798b83.png",
    category_slug: "motherboards",
    cta_text: "View Product",
    cta_link: "/category/motherboards",
  },
  {
    heading: "Cabinet",
    description:
      "ATX, Micro-ATX, and Mini-ITX desktop and mid-tower PC cabinets built with optimized front-mesh airflow, tempered glass panels, tool-less drive bays, and multi-fan cooling support — ideal for corporate office desktops and high-airflow custom builds.",
    image: "/media/products/images/ec43d04018_01_64cd8c22-12d5-4452-b6f1-d.png",
    category_slug: "gaming-cabinets",
    cta_text: "View Product",
    cta_link: "/category/gaming-cabinets",
  },
  {
    heading: "SMPS",
    description:
      "Heavy-duty Switch Mode Power Supplies (SMPS) and 80+ certified PSUs with OVP, UVP, and short-circuit surge protection to safeguard motherboards, drives, and surveillance cameras against Nepal's voltage fluctuations.",
    image: "/media/products/images/1a7f0eaf07_3f5742eb-d03e-4610-bbbd-0f5b.jpg",
    category_slug: "cctv-smps-racks-cables",
    cta_text: "View Product",
    cta_link: "/category/cctv-smps-racks-cables",
  },
  {
    heading: "Keyboard",
    description:
      "Full-size spill-resistant wired membrane keyboards, compact 82-key portable layouts, wireless combos, and tactile mechanical keyboards engineered for silent typing accuracy, long keycap life, and everyday commercial reliability.",
    image: "/media/products/images/eef16ab305_Artboard20.jpg",
    category_slug: "keyboards-mice",
    cta_text: "View Product",
    cta_link: "/category/keyboards-mice",
  },
];

const LAPTOP_SECTIONS: ProductDetailBlock[] = [
  {
    heading: "Student Laptops",
    description:
      "Lightweight, long-battery-life everyday laptops from Acer and Lenovo tailored for school students, university researchers, online learning, coding assignments, and campus projects. Built with reliable SSD storage, crisp anti-glare FHD displays, HD webcams, and official distributor warranty across Nepal.",
    image:
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80",
    category_slug: "laptop",
    cta_text: "View Product",
    cta_link: "/category/laptop",
  },
  {
    heading: "Professional Laptops",
    description:
      "Business-class Ultrabooks and mobile workstations engineered for corporate executives, financial analysts, software engineers, and field consultants. Featuring Intel Core / AMD Ryzen Pro processors, enterprise TPM security, aluminum chassis durability, and fast NVMe multitasking.",
    image:
      "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=80",
    category_slug: "laptop",
    cta_text: "View Product",
    cta_link: "/category/laptop",
  },
  {
    heading: "Gaming Laptops",
    description:
      "High-refresh-rate RTX-powered gaming laptops built for competitive esports, 3D rendering, CAD modeling, and video production. Engineered with dual-fan thermal cooling, 144Hz+ IPS displays, DDR5 memory expansion, and official EON Technology warranty support.",
    image:
      "https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=900&q=80",
    category_slug: "laptop",
    cta_text: "View Product",
    cta_link: "/category/laptop",
  },
];

const GAMING_SECTIONS: ProductDetailBlock[] = [
  {
    heading: "Cabinet",
    description:
      "High-airflow Ant Esports mid-tower and full-tower RGB gaming cabinets engineered with tempered glass side panels, mesh front intakes, spacious GPU clearance, and liquid-cooler radiator support for custom esports rigs.",
    image: "/media/products/images/ec43d04018_01_64cd8c22-12d5-4452-b6f1-d.png",
    category_slug: "gaming-cabinets",
    cta_text: "View Product",
    cta_link: "/category/gaming-cabinets",
  },
  {
    heading: "Gaming Laptop",
    description:
      "Esports-grade RTX gaming laptops featuring high-refresh 144Hz+ IPS displays, multi-heatpipe thermal cooling, PCIe Gen4 NVMe storage, and upgradable DDR5 RAM built for competitive gaming and creative rendering.",
    image:
      "https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&w=900&q=80",
    category_slug: "laptop",
    cta_text: "View Product",
    cta_link: "/category/laptop",
  },
  {
    heading: "Monitor",
    description:
      "Ultra-smooth frameless and curved gaming monitors with 144Hz–180Hz refresh rates, 1ms MPRT response time, vibrant sRGB color reproduction, and HDMI / DisplayPort multi-input connectivity for zero motion blur.",
    image: "/media/products/images/a55ad32c29_photo-1527443224154-c4a3942d.png",
    category_slug: "frameless-curved-monitors",
    cta_text: "View Product",
    cta_link: "/category/frameless-curved-monitors",
  },
  {
    heading: "SMPS",
    description:
      "80+ Bronze & Gold certified gaming Power Supply Units (SMPS) from Ant Esports delivering stable 12V single-rail output, active PFC, flat black modular cables, and full OVP/UVP/SCP electrical protection for high-TDP GPUs.",
    image: "/media/products/images/2c6f43bbd1_1_316f996a-56b8-4118-b68e-c9.png",
    category_slug: "gaming-coolers-fans",
    cta_text: "View Product",
    cta_link: "/category/gaming-coolers-fans",
  },
];

const NETWORK_SECTIONS: ProductDetailBlock[] = [
  {
    heading: "Switch",
    description:
      "Layer-2 cloud-managed, smart-managed, and unmanaged Gigabit Ethernet switches designed for commercial offices, campuses, and enterprise server racks — featuring SFP fiber uplinks, VLAN traffic segmentation, and non-blocking switching capacity.",
    image: "/media/products/images/404731aece_photo-1544197150-b99a580bb7a.png",
    category_slug: "poe-ethernet-switches",
    cta_text: "View Product",
    cta_link: "/category/poe-ethernet-switches",
  },
  {
    heading: "PoE",
    description:
      "8-Port, 16-Port, and 24-Port IEEE 802.3af/at/bt PoE+ Ethernet switches delivering simultaneous gigabit data and stable DC power over single Cat6 runs for IP CCTV cameras, wireless access points, and VoIP phones up to 250m long-range mode.",
    image:
      "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=900&q=80",
    category_slug: "poe-ethernet-switches",
    cta_text: "View Product",
    cta_link: "/category/poe-ethernet-switches",
  },
  {
    heading: "NVR",
    description:
      "Multi-channel 4K AI Network Video Recorders (NVR) supporting 8CH, 16CH, 32CH, and 64CH IP camera streams with Smart H.265+ compression, perimeter SMD analytics, dual-NIC redundancy, and multi-bay RAID HDD storage.",
    image: "/media/products/images/0bebf01d23_1_0_01_23_15749_511732650_cr.png",
    category_slug: "nvrs-xvrs-dvrs",
    cta_text: "View Product",
    cta_link: "/category/nvrs-xvrs-dvrs",
  },
  {
    heading: "DVR",
    description:
      "Reliable penta-brid XVR / Digital Video Recorders (DVR) engineered for HDCVI, AHD, TVI, CVBS, and IP hybrid deployments — supporting long-distance coaxial transmission, mobile app remote playback, and continuous 24/7 surveillance recording.",
    image: "/media/products/images/221b767419_photo-1557597774-9d273605dfa.png",
    category_slug: "nvrs-xvrs-dvrs",
    cta_text: "View Product",
    cta_link: "/category/nvrs-xvrs-dvrs",
  },
];

const SURVEILLANCE_SECTIONS: ProductDetailBlock[] = [
  {
    heading: "AI Camera",
    description:
      "Intelligent WizSense & AI-powered Network IP Cameras engineered with deep-learning perimeter protection, accurate human/vehicle SMD 4.0 detection, active deterrence sirens, and real-time analytics for banks, enterprises, and smart commercial sites.",
    image: "/media/products/images/4549775ca0_1_0_01_04_40170_347603234_cr.png",
    category_slug: "network-ip-cameras",
    cta_text: "View Product",
    cta_link: "/category/network-ip-cameras",
  },
  {
    heading: "Normal Camera",
    description:
      "Reliable everyday Full-HD 2MP and 4MP HDCVI Bullet and Dome CCTV cameras built with weather-resistant IP67 enclosures, crisp wide-angle fixed optics, and dependable plug-and-play installation for homes, retail shops, and offices.",
    image: "/media/products/images/221b767419_photo-1557597774-9d273605dfa.png",
    category_slug: "hdcvi-analog-cameras",
    cta_text: "View Product",
    cta_link: "/category/hdcvi-analog-cameras",
  },
  {
    heading: "Night Vision Camera",
    description:
      "Starlight Full-Color and Smart Dual-Light night vision cameras delivering crystal-clear low-light color imaging and long-range IR illumination in near-zero darkness for round-the-clock warehouse, street, and perimeter monitoring.",
    image:
      "https://images.unsplash.com/photo-1557597774-9d273605dfa9?auto=format&fit=crop&w=900&q=80",
    category_slug: "hdcvi-analog-cameras",
    cta_text: "View Product",
    cta_link: "/category/hdcvi-analog-cameras",
  },
  {
    heading: "Wireless Camera",
    description:
      "Wire-free Wi-Fi Pan & Tilt indoor cameras, 4G SIM outdoor bullet cameras, and optical-zoom PTZ cameras offering two-way audio talk, smartphone cloud alerts, microSD edge recording, and flexible zero-conduit deployment.",
    image: "/media/products/images/4549775ca0_1_0_01_04_40170_347603234_cr.png",
    category_slug: "ptz-wifi-cameras",
    cta_text: "View Product",
    cta_link: "/category/ptz-wifi-cameras",
  },
];

export function buildDefaultDetailPage(
  title: string,
  fallbackSummary?: string,
  fallbackImage?: string
): Required<ProductDetailPage> {
  const cleanTitle = (title || "Enterprise Solution").trim();
  const slug = toSolutionSlug(cleanTitle);

  if (slug === "storage") {
    return {
      hero_image: DEFAULT_SOLUTION_HERO_IMAGE,
      breadcrumb_parent: "Enterprise, IT Solutions",
      overview_heading: "Overview",
      overview_intro:
        "Having an industry-leading storage system is critical for modern organizations. EON Technology partners with Nepal's dealers, system integrators, and enterprise IT teams to deliver certified primary storage, enterprise SAN/NAS arrays, high-speed NVMe SSDs, and automated backup appliances engineered for 24/7 availability.",
      overview_continuation:
        "Whether establishing a new datacenter or upgrading mission-critical workloads across banking, telecom, healthcare, or public sector deployments, our authorized portfolio covers everything from cost-effective DAS and hybrid flash systems to Tier-0 all-NVMe infrastructure backed by local manufacturer warranty support.",
      detail_sections: STORAGE_SECTIONS,
    };
  }

  if (slug === "computer-accessories") {
    return {
      hero_image: fallbackImage || DEFAULT_SOLUTION_HERO_IMAGE,
      breadcrumb_parent: "Enterprise, IT Solutions",
      overview_heading: "Overview",
      overview_intro:
        "EON Technology Pvt. Ltd. supplies complete desktop assembly components and office peripherals across Nepal — connecting dealers and corporate IT buyers with genuine Mouse, Motherboard, Cabinet, SMPS, and Keyboard lineups backed by official distributor warranty.",
      overview_continuation:
        "Every component batch is serialized, voltage-tested for local power conditions, and supported by rapid RMA replacement through our Authorized Service Hub at Ganabahal, Kathmandu.",
      detail_sections: COMPUTER_ACCESSORIES_SECTIONS,
    };
  }

  if (slug === "laptop") {
    return {
      hero_image: fallbackImage || DEFAULT_SOLUTION_HERO_IMAGE,
      breadcrumb_parent: "Enterprise, IT Solutions",
      overview_heading: "Overview",
      overview_intro:
        "EON Technology Pvt. Ltd. delivers authorized Acer and Lenovo laptops across Nepal — covering lightweight Student Laptops for education, enterprise-ready Professional Laptops for corporate offices, and high-performance Gaming Laptops for creators and esports teams.",
      overview_continuation:
        "Every laptop batch carries serial-tracked official manufacturer warranty, local RAM/NVMe upgrade options, and prioritized technical support at our Ganabahal Service Center.",
      detail_sections: LAPTOP_SECTIONS,
    };
  }

  if (slug === "gaming") {
    return {
      hero_image: fallbackImage || DEFAULT_SOLUTION_HERO_IMAGE,
      breadcrumb_parent: "Enterprise, IT Solutions",
      overview_heading: "Overview",
      overview_intro:
        "EON Technology Pvt. Ltd. powers Nepal's gaming cafés, esports arenas, PC builders, and enthusiast buyers with genuine Ant Esports, Acer, and Intex gaming gear — spanning airflow Cabinets, Gaming Laptops, high-refresh Monitors, and 80+ certified SMPS power supplies.",
      overview_continuation:
        "All gaming hardware is backed by official distributor warranty, serial verification, and component-level support from our Kathmandu Service Hub.",
      detail_sections: GAMING_SECTIONS,
    };
  }

  if (slug === "network") {
    return {
      hero_image: fallbackImage || DEFAULT_SOLUTION_HERO_IMAGE,
      breadcrumb_parent: "Enterprise, IT Solutions",
      overview_heading: "Overview",
      overview_intro:
        "EON Technology Pvt. Ltd. engineers scalable IP networking and surveillance backbones across Nepal — supplying enterprise managed Switches, long-range PoE+ switches, AI NVR recorders, and multi-format DVR/XVR systems backed by official Dahua and CP Plus distributor warranties.",
      overview_continuation:
        "Designed for banks, hotels, industrial parks, educational campuses, and smart-city deployments with full BOM architecture support from our certified pre-sales team.",
      detail_sections: NETWORK_SECTIONS,
    };
  }

  if (slug === "surveillance") {
    return {
      hero_image: fallbackImage || DEFAULT_SOLUTION_HERO_IMAGE,
      breadcrumb_parent: "Enterprise, IT Solutions",
      overview_heading: "Overview",
      overview_intro:
        "EON Technology Pvt. Ltd. is Nepal's authorized B2B distributor for Dahua and CP Plus security systems — supplying AI Cameras, everyday HDCVI/IP Normal Cameras, Starlight Full-Color Night Vision Cameras, and Wireless Wi-Fi / 4G / PTZ Cameras nationwide.",
      overview_continuation:
        "Every surveillance camera and recorder carries verified manufacturer warranty, serial traceability, and certified service backing from our Ganabahal Technical Hub.",
      detail_sections: SURVEILLANCE_SECTIONS,
    };
  }

  return {
    hero_image: fallbackImage || DEFAULT_SOLUTION_HERO_IMAGE,
    breadcrumb_parent: "Enterprise, IT Solutions",
    overview_heading: "Overview",
    overview_intro:
      fallbackSummary && fallbackSummary.trim().length > 0
        ? `${fallbackSummary.trim()} EON Technology delivers certified ${cleanTitle} hardware, genuine manufacturer warranties, and end-to-end technical channel support across Nepal.`
        : `Having dependable ${cleanTitle} infrastructure is essential for organizations scaling across Nepal. EON Technology provides genuine manufacturer-backed systems, authorized deployment guidance, and certified local RMA service.`,
    overview_continuation:
      `From single-site offices to multi-branch enterprise rollouts, our ${cleanTitle} solutions are engineered for high uptime, effortless scalability, and prompt engineering consultation through EON Technology's national B2B partner network.`,
    detail_sections: [
      {
        heading: `Enterprise ${cleanTitle} Portfolio`,
        description: `Authorized B2B hardware lineups tailored for commercial offices, educational campuses, healthcare facilities, and enterprise deployments across Nepal. Every unit carries serial traceability and official distributor warranty coverage.`,
        image:
          fallbackImage ||
          "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=900&q=80",
      },
      {
        heading: `Deployment, Integration & Authorized Support`,
        description: `Backed by EON Technology's certified pre-sales architects and in-house component RMA hub, partners receive full solution sizing, genuine spare parts availability, and fast warranty turnaround.`,
        image:
          "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=900&q=80",
      },
    ],
  };
}

export const DEFAULT_SERVICE_HERO_IMAGE =
  "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1800&q=85";

export const DEFAULT_SERVICE_NAV_PAGES: ServiceNavPage[] = [
  {
    id: "value-added-distribution",
    title: "Value Added Distribution",
    slug: "value-added-distribution",
    hero_image: DEFAULT_SERVICE_HERO_IMAGE,
    breadcrumb_parent: "Our Expertise",
    overview_heading: "",
    overview_intro: "",
    overview_continuation: "",
    detail_sections: [
      {
        heading: "Distribution",
        description:
          "EON Technology connects over 500 channel partners across Nepal spanning IT Hardware, Surveillance, Networking, Gaming, and Enterprise Systems. Our nationwide partner ecosystem supports commercial dealers, system integrators, and government deployments with direct manufacturer-authorized distribution.",
        image: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=900&q=80",
      },
      {
        heading: "Retail and Online",
        description:
          "EON Technology empowers both nationwide offline retail showrooms and modern B2B/D2C e-commerce platforms across Nepal. Partners and business buyers receive authentic serial-traceable IT hardware, transparent MRP pricing, and priority stock availability across key technology hubs.",
        image: "https://images.unsplash.com/photo-1563013544-824ae1b704d3?auto=format&fit=crop&w=900&q=80",
        cta_text: "View Details",
        cta_link: "/category/all",
      },
      {
        heading: "Logistic and Supply Chain",
        description:
          "EON Technology manages complete customs import, bonded warehousing, inventory allocation, and nation-wide dispatch across all 7 provinces — delivering fast order fulfillment backed by dedicated channel account managers and real-time shipment coordination.",
        image: "https://images.unsplash.com/photo-1580674285054-bed31e145f59?auto=format&fit=crop&w=900&q=80",
      },
      {
        heading: "EON IT Warranty & Repair Service",
        description:
          "Our Authorized Service Center at Ganabahal, Kathmandu delivers certified component-level repairs, BGA rework, direct manufacturer RMA fulfillment, and original spare-part replacements for monitors, surveillance recorders, cameras, networking hardware, and peripherals.",
        image: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=900&q=80",
      },
      {
        heading: "Consulting, Installation & Maintenance Service",
        description:
          "From pre-sales BOM sizing and enterprise surveillance architecture to on-site installation, fiber splicing, and annual SLA maintenance contracts, EON Technology's engineering team keeps your mission-critical IT infrastructure running at peak performance.",
        image: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=900&q=80",
      },
    ],
  },
  {
    id: "managed-service-and-support",
    title: "Managed Service And Support",
    slug: "managed-service-and-support",
    hero_image: DEFAULT_SERVICE_HERO_IMAGE,
    breadcrumb_parent: "Our Expertise",
    overview_heading: "Overview",
    overview_intro:
      "EON Technology's Managed Service & Support team delivers proactive SLA monitoring, on-site preventative hardware maintenance, firmware lifecycle upgrades, and priority spares replacement across enterprise IT and security deployments.",
    overview_continuation: "",
    detail_sections: [
      {
        heading: "24/7 Infrastructure Support & Diagnostics",
        description:
          "Certified engineers troubleshoot multi-site NVR/XVR clusters, managed PoE switches, servers, and commercial workstation rollouts with strict turnaround SLAs.",
        image: "https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=900&q=80",
      },
      {
        heading: "Structured Cabling & Commissioning",
        description:
          "Complete physical deployment support including rack assembly, Cat6/fiber termination, power budgeting, and hand-over documentation.",
        image: "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=900&q=80",
      },
    ],
  },
  {
    id: "channel-campaigns-and-offers",
    title: "Channel Campaigns & Offers",
    slug: "channel-campaigns-and-offers",
    hero_image: DEFAULT_SERVICE_HERO_IMAGE,
    breadcrumb_parent: "Our Expertise",
    overview_heading: "Overview",
    overview_intro:
      "Quarterly dealer incentive programs, volume tier rebates, launch bundles, and co-branded festive campaigns engineered to accelerate partner sell-through across Nepal.",
    overview_continuation: "",
    detail_sections: [
      {
        heading: "Seasonal Partner Schemes & Bundles",
        description:
          "Exclusive multi-brand distributor bundles across Dahua, CP Plus, Intex, Ant Esports, and Bestor maximizing margin potential for registered dealers.",
        image: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=900&q=80",
      },
    ],
  },
  {
    id: "enterprise-b2b-marketing-services",
    title: "Enterprise B2B Marketing Services",
    slug: "enterprise-b2b-marketing-services",
    hero_image: DEFAULT_SERVICE_HERO_IMAGE,
    breadcrumb_parent: "Our Expertise",
    overview_heading: "Overview",
    overview_intro:
      "Joint go-to-market demand generation, technical workshops, dealer roadshows, and solution enablement kits helping global brands scale across Nepal.",
    overview_continuation: "",
    detail_sections: [
      {
        heading: "Partner Roadshows & Product Enablement",
        description:
          "City-wide channel training seminars, live product demo stations, and co-marketing collateral tailored for Nepal's regional IT markets.",
        image: "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=900&q=80",
      },
    ],
  },
  {
    id: "warranty-and-rma-financing",
    title: "Warranty & RMA Financing",
    slug: "warranty-and-rma-financing",
    hero_image: DEFAULT_SERVICE_HERO_IMAGE,
    breadcrumb_parent: "Our Expertise",
    overview_heading: "Overview",
    overview_intro:
      "Transparent serial-tracked official warranty verification, rapid DOA exchanges, and structured B2B partner procurement terms supporting long-term channel growth.",
    overview_continuation: "",
    detail_sections: [
      {
        heading: "Direct Manufacturer Warranty Assurance",
        description:
          "Every serialized unit distributed by EON Technology carries verified manufacturer warranty and streamlined local RMA swap pathways.",
        image: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=900&q=80",
      },
    ],
  },
];

export function buildDefaultServiceNavPage(title: string): ServiceNavPage {
  const cleanTitle = (title || "Service Page").trim();
  const slug = toSolutionSlug(cleanTitle);
  return {
    id: `svc-${Date.now()}`,
    title: cleanTitle,
    slug,
    hero_image: DEFAULT_SERVICE_HERO_IMAGE,
    breadcrumb_parent: "Our Expertise",
    overview_heading: "",
    overview_intro: "",
    overview_continuation: "",
    detail_sections: [
      {
        heading: cleanTitle,
        description: `Comprehensive ${cleanTitle} capabilities backed by EON Technology Pvt. Ltd.'s national distribution network and authorized engineering team.`,
        image:
          "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=900&q=80",
      },
    ],
  };
}

interface CategoryRef {
  name: string;
  slug: string;
  parent_slug?: string | null;
}

const KEYWORD_CATEGORY_ALIASES: { keywords: string[]; slug: string }[] = [
  { keywords: ["nvme", "m.2", "m2"], slug: "nvme-m2-ssds" },
  { keywords: ["sd card", "memory card", "pendrive", "penderive", "flash drive", "enclosure", "card reader"], slug: "memory-cards-enclosures" },
  { keywords: ["sata", "portable ssd", "ssd"], slug: "sata-portable-ssds" },
  { keywords: ["ram", "ddr4", "ddr5", "memory"], slug: "desktop-laptop-ram" },
  { keywords: ["hard disk", "hdd", "storage"], slug: "storage" },
  { keywords: ["poe", "switch"], slug: "poe-ethernet-switches" },
  { keywords: ["router", "wifi", "wi-fi", "adapter"], slug: "wifi-routers-adapters" },
  { keywords: ["lan", "fiber", "patch cord", "cable"], slug: "lan-fiber-cables" },
  { keywords: ["ip camera", "network camera"], slug: "network-ip-cameras" },
  { keywords: ["hdcvi", "analog"], slug: "hdcvi-analog-cameras" },
  { keywords: ["ptz", "wifi camera"], slug: "ptz-wifi-cameras" },
  { keywords: ["nvr", "xvr", "dvr"], slug: "nvrs-xvrs-dvrs" },
  { keywords: ["smps", "rack"], slug: "cctv-smps-racks-cables" },
  { keywords: ["biometric", "intercom"], slug: "biometric-intercom" },
  { keywords: ["curved", "frameless"], slug: "frameless-curved-monitors" },
  { keywords: ["led monitor", "monitor"], slug: "led-monitors" },
  { keywords: ["touch pos", "pos terminal"], slug: "touch-pos-terminals" },
  { keywords: ["barcode", "scanner", "thermal printer", "printer"], slug: "barcode-scanners-printers" },
  { keywords: ["cash drawer", "pos keyboard"], slug: "pos-keyboards-drawers" },
  { keywords: ["motherboard"], slug: "motherboards" },
  { keywords: ["speaker", "audio"], slug: "speakers-audio" },
  { keywords: ["usb hub", "hub", "converter"], slug: "usb-hubs-cables" },
  { keywords: ["ups", "power strip"], slug: "ups-power-strips" },
  { keywords: ["cabinet"], slug: "gaming-cabinets" },
  { keywords: ["gaming keyboard", "combo"], slug: "gaming-keyboards" },
  { keywords: ["mouse", "mousepad"], slug: "gaming-mice" },
  { keywords: ["psu", "power supply"], slug: "power-supply-units" },
];

/**
 * Resolves the target product category slug for a solution showcase row.
 */
export function resolveCategorySlugForBlock(
  heading: string,
  categories: CategoryRef[],
  fallbackParentSlug?: string,
  explicitSlug?: string
): string {
  if (explicitSlug && explicitSlug.trim()) {
    return explicitSlug.trim();
  }

  const lowerHeading = (heading || "").toLowerCase().trim();
  const availableSlugs = new Set(categories.map((c) => c.slug));

  if (lowerHeading && categories.length > 0) {
    // 1. Prefer exact name or slug match (prioritizing child categories under fallbackParentSlug)
    const prioritized = fallbackParentSlug
      ? [
          ...categories.filter((c) => c.parent_slug === fallbackParentSlug),
          ...categories.filter((c) => c.parent_slug !== fallbackParentSlug),
        ]
      : categories;

    const headingSlug = toSolutionSlug(heading);
    const exactMatch = prioritized.find(
      (c) => c.slug === headingSlug || c.name.toLowerCase() === lowerHeading
    );
    if (exactMatch) return exactMatch.slug;
  }

  // 2. Domain alias matching (disambiguates e.g. "NVMe" -> "nvme-m2-ssds", "SSD" -> "sata-portable-ssds")
  if (lowerHeading) {
    for (const rule of KEYWORD_CATEGORY_ALIASES) {
      if (rule.keywords.some((kw) => lowerHeading.includes(kw))) {
        if (availableSlugs.size === 0 || availableSlugs.has(rule.slug)) {
          return rule.slug;
        }
      }
    }
  }

  // 3. Partial substring match against available categories
  if (lowerHeading && categories.length > 0) {
    const partialMatch = categories.find(
      (c) =>
        c.name.toLowerCase().includes(lowerHeading) ||
        lowerHeading.includes(c.name.toLowerCase())
    );
    if (partialMatch) return partialMatch.slug;
  }

  if (fallbackParentSlug && (availableSlugs.size === 0 || availableSlugs.has(fallbackParentSlug))) {
    return fallbackParentSlug;
  }

  return "all";
}

export function buildDefaultServiceCenterCardPage(
  title: string,
  fallbackDesc?: string
): Required<ProductDetailPage> {
  const cleanTitle = (title || "Technical Service").trim();
  return {
    hero_image:
      "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1800&q=85",
    breadcrumb_parent: "Service Center",
    overview_heading: `About ${cleanTitle}`,
    overview_intro:
      fallbackDesc && fallbackDesc.trim().length > 0
        ? `${fallbackDesc.trim()} Operated by EON Technology Pvt. Ltd.'s Authorized Service Hub at Ganabahal, Kathmandu using certified diagnostics and genuine spare parts.`
        : `Professional ${cleanTitle} delivered by EON Technology Pvt. Ltd.'s certified engineering team at our Authorized Service Center in Ganabahal, Kathmandu.`,
    overview_continuation:
      "Every service request receives serial-tracked diagnostics, transparent status updates, and verified quality assurance before handover.",
    detail_sections: [
      {
        heading: `${cleanTitle} Workflow & Diagnostics`,
        description:
          "Certified technicians perform board-level inspection, component stress verification, and firmware validation using ESD-safe laboratory equipment and genuine factory spares.",
        image:
          "https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=900&q=80",
        cta_text: "Book Service Request",
        cta_link: "/service-center#repair-directory",
      },
      {
        heading: "Genuine Spare Parts & Rapid Turnaround",
        description:
          "Priority RMA fulfillment for authorized B2B dealers and enterprise SLA customers across Nepal — ensuring minimum downtime and full repair warranty backing.",
        image:
          "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=900&q=80",
        cta_text: "About Us",
        cta_link: "/about",
      },
    ],
  };
}
