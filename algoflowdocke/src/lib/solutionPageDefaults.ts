import type { ProductDetailPage, ProductDetailBlock, ServiceNavPage } from "@/api/homeContentService";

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
