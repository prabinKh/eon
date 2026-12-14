"""
Card descriptions (90-100 words each) for the detail pages.
Keyed by page group -> page slug -> card heading. Used by refresh_site_content.py.
Facts only: brands and product types are those in the live catalogue.
"""

SOLUTIONS = {
    "storage": {
        "NVMe SSD": (
            "Give any laptop or desktop a new lease of life with Dahua C900 series NVMe SSDs. Built on the M.2 form "
            "factor and the PCIe Gen3 x4 interface, they deliver dramatically faster boot times, quicker application "
            "launches and smoother multitasking than traditional hard drives. Capacities from 128 GB to 1 TB cover "
            "everything from a budget office upgrade to a workstation handling large files. With no moving parts, "
            "they run silently and stand up to daily travel. Every drive is genuine, serial-tracked and covered by "
            "manufacturer warranty, with replacement support handled locally in Kathmandu."
        ),
        "microSD Card": (
            "Dahua C100 microSD cards are made for devices that never stop recording. CCTV cameras, dash cams and "
            "baby monitors write data around the clock, and ordinary cards can wear out or corrupt footage just when "
            "you need it most. The C100 series is built for that continuous workload, with capacities from 32 GB up "
            "to 512 GB. The same cards work just as well in phones, tablets and drones. Each card is genuine Dahua "
            "stock with manufacturer warranty, so installers get fewer callbacks and customers get recordings they "
            "can trust."
        ),
        "SATA SSD": (
            "A SATA SSD is the simplest, most cost-effective upgrade you can make to an older computer. Dahua "
            "2.5-inch SATA solid-state drives fit the same bay as a laptop hard drive and connect to any desktop with"
            " a standard SATA port. The difference is immediate: Windows starts in seconds, programs open without the"
            " wait and the whole system feels responsive again. For offices with older machines, it extends their "
            "life for a fraction of the cost of replacement. Every drive is genuine and covered by manufacturer "
            "warranty, with claims handled locally."
        ),
        "External Hard Disk": (
            "Important files deserve more than one copy. Dahua E10 external hard drives make backup simple: plug into"
            " any computer over USB 3.0 and copy projects, accounts, photos or exported CCTV footage in minutes. With"
            " 1 TB and 2 TB capacities, they hold years of documents or weeks of video, and their compact design "
            "makes it easy to keep a backup off site. They suit businesses handing over surveillance evidence and "
            "anyone who has lost data to a failed laptop. Each drive is genuine Dahua stock with manufacturer "
            "warranty and local support."
        ),
        "Pen Drive": (
            "For quick, everyday file transfer, nothing beats a reliable pen drive. Dahua U156 USB flash drives offer"
            " simple plug-and-play storage in a sturdy, compact body that fits on a keyring, ideal for students and "
            "offices. For more demanding users, Dahua S809 solid-state USB disks combine USB-A and USB-C connectors, "
            "so one drive works with laptops, desktops, tablets and modern phones, with solid-state speed. Every unit"
            " is genuine and covered by manufacturer warranty, so there is no risk of counterfeit drives that report "
            "fake capacity and lose your files. Small, simple and dependable, it is storage you can always carry."
        ),
    },
    "computer-accessories": {
        "Mouse": (
            "The mouse is the tool your hand uses all day, so it should be comfortable, precise and reliable. EON "
            "Technology supplies mice from Intex and Ant Esports for every kind of user. Office teams get dependable "
            "wired and wireless models, including keyboard and mouse combos that keep desks tidy. Billing counters "
            "get durable mice built for constant use, while gamers can step up to Ant Esports models with high-"
            "precision sensors and responsive buttons. Every mouse is genuine with manufacturer warranty, and dealers"
            " get consistent stock of popular models at fair margins."
        ),
        "Motherboard": (
            "The motherboard is the foundation every computer is built on, and choosing a dependable one saves "
            "trouble later. EON Technology supplies Intex motherboards for value desktops and office builds, "
            "including boards on popular Intel chipsets such as H61 and H310. They are a practical choice for "
            "refurbishing older machines, building computers for schools and offices, or replacing a failed board "
            "without changing the rest of the system. Every board is genuine with manufacturer warranty, and our team"
            " helps builders match the right board to the right processor and memory. Builds go together smoothly the"
            " first time."
        ),
        "Cabinet": (
            "A good PC cabinet keeps components cool, quiet and protected while giving the build a look you are proud"
            " of. EON Technology distributes Ant Esports cabinets for every style of system, from compact cases for "
            "office desktops to gaming chassis with tempered-glass panels, mesh fronts for strong airflow and room "
            "for RGB fans and large graphics cards. Cable-management space and dust filters make assembly easier and "
            "keep systems reliable for longer. Every cabinet is genuine with manufacturer warranty, and pairs neatly "
            "with Ant Esports power supplies and peripherals. Build with confidence, from your first system to your "
            "hundredth."
        ),
        "SMPS": (
            "The power supply is the most underrated part of any computer. A weak or unbranded SMPS can cause random "
            "restarts, damage components and fail at the worst moment, especially with Nepal's unstable mains power. "
            "EON Technology supplies dependable power supplies from Ant Esports and Intex, from efficient units for "
            "office desktops to higher-wattage models for gaming and workstation builds. Built-in protections help "
            "guard against over-voltage, short circuits and surges. Our team helps match the right wattage to each "
            "build, and every unit carries manufacturer warranty. It is the dependable heart every system deserves."
        ),
        "Keyboard": (
            "From the office desk to the shop counter, a keyboard needs to be comfortable and built to last. EON "
            "Technology supplies keyboards from Intex and Ant Esports for every kind of user. Offices and schools get"
            " reliable full-size wired keyboards and wireless combos that keep workspaces clutter-free. Gamers can "
            "choose Ant Esports models with responsive keys and backlighting, and retailers can find POS-friendly "
            "keyboards in our Posiflex and Sunson IoT range. Every keyboard is genuine with manufacturer warranty, "
            "and dealers get steady stock of fast-moving models. Comfort on day one, reliability for years."
        ),
    },
    "laptop": {
        "Student Laptops": (
            "Students need a laptop that is light enough to carry every day, lasts through lectures and handles "
            "online classes and assignments without fuss. EON Technology distributes genuine Acer, Lenovo and HP "
            "laptops chosen for exactly that, including popular models such as the Lenovo IdeaPad Slim 3 and V15 "
            "series. Slim designs, comfortable keyboards, reliable webcams and fast SSD storage keep everyday work "
            "smooth for years of study. Every laptop comes with official manufacturer warranty and local support in "
            "Kathmandu, so parents and schools can buy with confidence. A great laptop makes learning easier every "
            "single day."
        ),
        "Professional Laptops": (
            "For professionals, a laptop is the office you carry. EON Technology supplies business-ready laptops from"
            " Acer, Lenovo and HP that balance performance, portability and reliability for managers, accountants, "
            "engineers and field teams. Modern Intel and AMD processors, fast SSD storage and enough memory for "
            "multitasking keep the working day moving, while durable builds handle long hours and travel. For "
            "companies equipping whole teams, we help match models to roles and budgets. Every unit is genuine, "
            "serial-tracked and covered by official manufacturer warranty. It is the simplest way to give your people"
            " dependable tools and your IT team fewer problems."
        ),
        "Gaming Laptops": (
            "Gaming laptops pack desktop-class power into a machine you can take anywhere. EON Technology distributes"
            " the Acer Nitro range, built with dedicated graphics, high-performance Intel processors and cooling "
            "designed for long sessions. High-refresh displays keep fast-moving games smooth, and the same horsepower"
            " makes them excellent for video editing, 3D design and engineering software. They suit design students "
            "as well as serious gamers. Every laptop is genuine with manufacturer warranty and local support, and "
            "pairs perfectly with Ant Esports peripherals from our catalogue. Ask our team about the latest "
            "configurations, prices and availability today."
        ),
    },
    "gaming": {
        "Cabinet": (
            "Your gaming PC deserves a cabinet that looks as good as it performs. EON Technology brings Ant Esports "
            "gaming chassis to Nepal, with tempered-glass panels that show off your build, mesh fronts for strong "
            "airflow and space for RGB fans, tall coolers and large graphics cards. Good airflow is not just about "
            "looks: cooler components run faster, quieter and last longer. Builder-friendly layouts with cable-"
            "routing space and dust filters make assembly easier. Every cabinet is genuine with manufacturer warranty"
            " and consistent availability across popular models. Pair them with Ant Esports peripherals for a "
            "coordinated setup."
        ),
        "Gaming Laptop": (
            "Play anywhere without giving up performance. The Acer Nitro gaming laptops distributed by EON Technology"
            " combine dedicated graphics, powerful Intel processors and fast SSD storage in a portable body, so you "
            "can game at home, at a friend's place or between classes. High-refresh displays make fast action look "
            "smooth, and gaming-grade cooling keeps performance steady. The same hardware handles streaming, editing "
            "and design software with ease. Every unit is genuine with official warranty, ready to pair with an Ant "
            "Esports mouse, keyboard and headset. It is the complete package for players who want performance on the "
            "move."
        ),
        "Monitor": (
            "The monitor is your window into the game, and a good one changes how everything feels. EON Technology "
            "supplies monitors from Intex, Dahua and CP Plus, including Full HD gaming displays such as the Intex "
            "24-inch gaming monitor. Higher refresh rates make motion smoother and aiming more precise, while sharp "
            "panels bring detail to games and films. Our range also covers reliable monitors for offices, billing "
            "counters and surveillance viewing. Every monitor is genuine with manufacturer warranty, and our team can"
            " help you choose the right display. Great visuals start with the right screen."
        ),
        "SMPS": (
            "A gaming PC is only as reliable as its power supply. Modern graphics cards draw serious power, and an "
            "unbranded SMPS can cause crashes, shutdowns or damage to expensive components. Ant Esports power "
            "supplies, distributed by EON Technology, deliver stable, clean power to gaming builds, with efficiency-"
            "rated models that run cooler and quieter under load. Built-in protections guard against surges, short "
            "circuits and over-voltage. Choosing the right wattage leaves headroom for upgrades, and every unit is "
            "genuine with manufacturer warranty and local support. Game hard with complete peace of mind, knowing "
            "your system is properly protected."
        ),
    },
    "network": {
        "Switch": (
            "Every network starts with a reliable switch. EON Technology supplies Dahua network switches for homes, "
            "offices, shops and surveillance projects, from compact desktop units to larger models that link "
            "printers, access points, cameras and servers across a building. Unmanaged switches offer plug-and-play "
            "simplicity, while managed options give IT teams more control as networks grow. Designed to work "
            "seamlessly with Dahua cameras and recorders, they let integrators build complete, compatible systems. "
            "Every switch is genuine with manufacturer warranty and local support. Ask our team to help size the "
            "right switch for the devices you need to connect."
        ),
        "PoE": (
            "Power over Ethernet sends data and electricity through a single network cable, making IP cameras, "
            "wireless access points and IP phones faster, tidier and cheaper to install. There is no need for a power"
            " socket beside every camera, and devices can be powered and backed up centrally. EON Technology supplies"
            " Dahua PoE switches alongside Dahua PoE-ready IP cameras, so installers can build systems with parts "
            "designed to work together. Our team helps plan power budgets and cable runs, and every product carries "
            "manufacturer warranty. The result is a cleaner, more reliable network."
        ),
        "NVR": (
            "A Network Video Recorder is the heart of an IP camera system, recording, storing and managing footage "
            "from every camera on site. EON Technology supplies Dahua and CP Plus NVRs for every scale, from compact "
            "recorders for shops and homes to rack-mount Dahua NVR5000 series units handling up to 64 channels for "
            "offices and campuses. Smart search finds important events quickly, and mobile apps show live and "
            "recorded video anywhere. As the authorized Dahua distributor, we help size every system, with genuine, "
            "warranted products. The footage you depend on will always be there when you need it."
        ),
        "DVR": (
            "For sites with existing analog or HD-over-coax cameras, a DVR or XVR is the cost-effective way to record"
            " and manage video without replacing the cabling. EON Technology supplies Dahua and CP Plus recorders "
            "that support HD analog cameras, and many XVR models can also add IP cameras for a simple upgrade path. "
            "They suit shops, homes, schools and small businesses that want reliable recording, easy playback and "
            "mobile viewing. Our team helps choose channel count and storage, and every recorder carries manufacturer"
            " warranty. It is reliable recording without the cost of a complete rewiring."
        ),
    },
    "surveillance": {
        "AI Camera": (
            "AI cameras do more than record: they understand what they see. Dahua WizSense cameras use built-in "
            "intelligence to tell people and vehicles apart from moving leaves, shadows and animals, cutting false "
            "alarms dramatically. That means alerts you can act on and footage that is far quicker to search. Models "
            "with WizColor and full-color technology keep images in color at night, capturing details ordinary night "
            "vision misses. As the authorized Dahua distributor, we help integrators choose the right model, and "
            "every camera is genuine and warranted. They are ideal for offices, factories, warehouses and retail "
            "chains."
        ),
        "Normal Camera": (
            "Not every location needs advanced analytics, but every location deserves clear, reliable video. Our "
            "everyday range from Dahua and CP Plus covers dome and bullet cameras in IP and HD analog formats, with "
            "sharp resolution, wide viewing angles and durable housings for indoor and outdoor use. They are a cost-"
            "effective way to protect shops, homes, schools, offices and parking areas, and pair easily with our NVRs"
            " and DVRs. Every camera is genuine with manufacturer warranty and local support from our team in "
            "Kathmandu. Simple installation makes them a favourite with installers working to a budget."
        ),
        "Night Vision Camera": (
            "Most incidents happen after dark, so night performance is what separates a good camera from a great one."
            " EON Technology supplies Dahua and CP Plus cameras built for low light. Infrared models deliver clear "
            "images in complete darkness, while Dahua full-color and Starlight technology captures vivid color video "
            "at night, revealing clothing colors and vehicle types. Pan-tilt-zoom models with optical zoom cover car "
            "parks, campuses and perimeters. Every camera is genuine, warranted and supported locally, keeping you "
            "protected around the clock. Our team helps integrators match the right low-light technology to every "
            "site."
        ),
        "Wireless Camera": (
            "Wireless cameras make security simple where running cables is difficult. They connect to your Wi-Fi "
            "network, so you can set them up in a home, shop or small office in minutes and watch live video on your "
            "phone from anywhere. Two-way audio, motion alerts and local or cloud recording keep you informed and in "
            "control. They are also a great way to extend an existing system into places cables cannot easily reach. "
            "Every camera EON Technology supplies is genuine, with manufacturer warranty and local support when you "
            "need it. Security has never been easier to add."
        ),
    },
}

SERVICES = {
    "value-added-distribution": {
        "Nationwide Distribution": (
            "Dealers, system integrators and project buyers across Nepal rely on EON Technology for one simple "
            "reason: genuine products, available when they need them. We bring surveillance, networking, storage, "
            "computing, POS and gaming hardware from global brands into the country through official channels, so "
            "every unit carries a real warranty and a traceable serial number. One dependable source replaces many "
            "suppliers, meaning faster quotations, fewer delays and no worries about grey-market stock, whether you "
            "sell in Kathmandu or beyond the valley. Our team manages importing, stocking and dispatch, so partners "
            "can focus on selling and serving customers."
        ),
        "Retail and Online": (
            "Today's customers shop in showrooms and online, and they expect genuine products and fair prices in "
            "both. EON Technology supplies retail shops and online sellers across Nepal with authentic, serial-"
            "traceable products backed by manufacturer warranty. We support retail partners with consistent stock, "
            "clear product information and help choosing the right range. For online sellers, buying from an "
            "authorized distributor means fewer returns and disputes. Wherever customers buy, we help make sure what "
            "reaches them is real and properly supported. Our online catalogue also makes it easy for partners and "
            "customers to compare specifications and models."
        ),
        "Logistics and Supply Chain": (
            "Great products are only useful if they arrive on time. EON Technology manages the full journey from "
            "manufacturer to partner, including importing, customs clearance, warehousing, stock allocation and "
            "dispatch. Handling these steps in-house keeps stock levels visible and orders moving, so partners can "
            "plan with confidence. Careful storage and handling protect sensitive electronics, and for larger "
            "projects we coordinate quantities and delivery with your installation plan. It is what lets our partners"
            " promise customers a date and keep that promise. Clear communication means you always know what is "
            "available and when to expect it."
        ),
        "Warranty & Repair Service": (
            "Our commitment does not end at the sale. Every product we distribute carries genuine manufacturer "
            "warranty, and our service desk in Kathmandu handles claims, repairs and replacements locally, so nobody "
            "is left dealing with overseas suppliers. Serial-number tracking makes warranty checks quick and fair, "
            "and clear updates keep everyone informed. Where repair is possible, technicians use genuine parts; where"
            " it is not, we arrange a replacement with the manufacturer. Dealers sell with confidence, and customers "
            "get a real process when something goes wrong. That is what real after-sales support looks like."
        ),
        "Consulting, Installation & Maintenance": (
            "Choosing the right technology is easier with an experienced partner. Our team helps dealers, integrators"
            " and businesses plan solutions that fit the site, budget and future, from factory surveillance to a new "
            "office network or store POS equipment. We help select compatible products, size recorders, storage and "
            "switches correctly and avoid costly mistakes before installation begins. Through our partner network, "
            "systems are installed properly, documented clearly and maintained over time. Talk to us about your "
            "project and we will help find the right approach. Technology that works on day one should keep working "
            "for years."
        ),
    },
    "managed-service-and-support": {
        "Infrastructure Support & Diagnostics": (
            "When cameras stop recording or the network goes down, every hour costs money. Our support engineers keep"
            " surveillance systems, networks and computers healthy, diagnosing faults quickly and fixing them before "
            "they become bigger problems. We support recorders, cameras, switches, access points and workstations "
            "across single and multi-site organisations. Regular health checks catch failing drives, outdated "
            "firmware and overloaded links early. For offices, banks, retail chains, hotels and campuses, it means "
            "fewer surprises, less downtime and one trusted team to call. Ask us about support arrangements tailored "
            "to the number of sites and systems you run."
        ),
        "Structured Cabling & Commissioning": (
            "Behind every reliable network is clean, well-planned cabling. Messy or untested cabling is one of the "
            "most common causes of slow networks and hard-to-find faults. Our team plans and installs structured "
            "cabling for offices, shops, campuses and surveillance projects, including rack assembly, Cat6 and fibre "
            "termination, labelling and power planning. Every run is tested, and you receive clear documentation at "
            "handover. Proper commissioning means everything works as intended before we leave, giving you a network "
            "that is easy to support and expand. It is an investment that pays off for years in fewer faults and "
            "faster troubleshooting."
        ),
    },
    "channel-campaigns-and-offers": {
        "Seasonal Partner Schemes & Bundles": (
            "Our channel campaigns are designed to help partners sell more and earn more. Throughout the year, EON "
            "Technology runs seasonal schemes, festive campaigns and product bundles across brands such as Dahua, CP "
            "Plus, Intex, Ant Esports and Posiflex, giving registered dealers better margins and attractive offers. "
            "Launch bundles introduce new products quickly, while campaigns around Dashain and Tihar help stock move "
            "faster. We share clear scheme details and promotional material. Speak to your EON sales representative "
            "about the offers that suit your business. Registered dealers always hear about new campaigns first."
        ),
    },
    "enterprise-b2b-marketing-services": {
        "Partner Roadshows & Product Training": (
            "A great product only sells when partners understand it and customers see its value. EON Technology works"
            " with brands and dealers to build that understanding across Nepal. Product training gives sales teams "
            "and installers practical knowledge of features, installation and selling points. Roadshows and live "
            "demonstrations bring new products directly to regional markets. We also provide product information and "
            "co-branded marketing material for shops, online and proposals. Brands gain wider reach, and partners "
            "gain better conversations and more sales. Contact our team to learn about upcoming training sessions and"
            " roadshows in your region."
        ),
    },
    "warranty-and-rma-financing": {
        "Genuine Manufacturer Warranty": (
            "Buying from an authorized distributor gives you something grey-market stock cannot: a warranty that is "
            "honoured. Every product EON Technology distributes is sourced through official channels and registered "
            "by serial number, so warranty status is confirmed quickly and claims are handled fairly. If a product is"
            " faulty on arrival or fails within warranty, our Kathmandu service desk manages the claim, keeps you "
            "updated and arranges repair or replacement quickly. Dealers sell with confidence, and businesses know "
            "their investment is protected. When something goes wrong, you get a quick, fair and transparent "
            "resolution."
        ),
    },
}

CORPORATE = {
    "career": {
        "Channel Sales & Business Development Executive": (
            "Kathmandu / Nationwide · Full-Time\n"
            "Help world-class technology brands reach more customers across Nepal. You will build relationships with "
            "dealers, system integrators and corporate buyers, understand their needs and match them with the right "
            "products across surveillance, networking, computing and POS. You will prepare quotations, follow "
            "opportunities through to delivery and keep partners informed about new products. Some travel is "
            "involved. We want someone confident, organised and passionate about technology, ideally with B2B sales "
            "experience. Send your CV through our contact page. Tell us in your cover note why you would be great in "
            "this role."
        ),
        "RMA & Component Hardware Service Engineer": (
            "Ganabahal, Kathmandu · Full-Time\n"
            "Be the person who gets things working again. At our Ganabahal service desk, you will diagnose faults in "
            "recorders, cameras, network equipment, POS terminals and computers, repair them with genuine parts and "
            "manage warranty claims with manufacturers. You will keep clear records and update dealers and customers "
            "on progress. The role suits someone methodical and curious, with a background in electronics or "
            "networking. CCTV or board-level repair experience is a strong plus. Send your CV through our contact "
            "page. Tell us about the toughest fault you have ever fixed."
        ),
    },
    "relations": {
        "Partnerships Built on Trust": (
            "At EON Technology, distribution is built on relationships that last. We connect global manufacturers "
            "with Nepal's dealers, system integrators, retailers and institutions, and take responsibility for both "
            "sides of that connection. For brands, we are a committed local partner protecting their reputation with "
            "genuine stock and proper warranty support. For dealers, we are a dependable supplier who shares "
            "knowledge and stands behind every sale. As part of the Golchha Organization, we carry forward a long "
            "tradition of trust in Nepali business. Every partnership we build is designed to grow over the long "
            "term, for everyone involved."
        ),
    },
    "philanthropy": {
        "Digital Access for Community Schools": (
            "Access to technology shapes the opportunities young people have. Many community schools and training "
            "centres in Nepal still teach computer skills with too few working machines, unreliable networks or no "
            "lab at all. Our philanthropy focuses on closing that gap: computers for IT labs, networking equipment "
            "that keeps classrooms connected and displays that make lessons engaging. We also help set systems up "
            "properly so they stay useful for years. If you know a school that would benefit, please reach out "
            "through our contact page. Every equipped classroom helps students build the digital skills modern jobs "
            "demand."
        ),
    },
    "edu-tech": {
        "Smart Classrooms & Computer Labs": (
            "Modern education runs on technology, and schools need it to be dependable. EON Technology helps schools,"
            " colleges and universities build complete learning environments from one accountable partner. Computer "
            "labs can be equipped with Acer, Lenovo and HP machines, plus durable keyboards, mice and monitors. "
            "Classroom displays make lessons visual, a well-planned network keeps everyone connected, and Dahua "
            "surveillance keeps students and property safe. We plan around your needs and budget, with genuine "
            "products and local support. Request a campus proposal today. Every installation is planned to last, so "
            "your technology keeps supporting learning for years."
        ),
    },
    "social-get-back": {
        "Repair First, Less E-Waste": (
            "Electronic waste is one of the fastest-growing waste problems in the world, and Nepal is no exception. "
            "We believe the most responsible device is often the one you already own. That is why our service desk "
            "follows a repair-first approach, fixing faulty equipment with genuine spare parts wherever it makes "
            "sense. Repairing a recorder, POS terminal or computer extends its life, saves money and keeps working "
            "components out of landfill. Genuine, quality products also last longer than cheap alternatives, which "
            "matters too. Small choices, repeated across a distribution network, add up to a meaningful difference."
        ),
    },
    "eon-foundation": {
        "Training Future Hardware Engineers": (
            "Nepal's growing technology sector needs skilled people who can install, maintain and repair the "
            "equipment businesses depend on. Through hands-on training and mentorship, we help young people build "
            "those skills. Learners gain practical experience alongside our technicians, working with real "
            "surveillance systems, network equipment and computer hardware and learning safe, methodical "
            "troubleshooting. It opens doors to careers in service and technical support. If you would like to learn "
            "with us or partner on training, get in touch through our contact page. Practical skills create real "
            "opportunities and strengthen the technology ecosystem our partners rely on."
        ),
    },
    "sitemap": {
        "Products, Brands & Enterprise Solutions": (
            "Find exactly what you are looking for. The product catalogue lists every genuine product we distribute, "
            "with search and filters for brand, specifications and price. Brand pages bring together Dahua, CP Plus, "
            "Acer, Lenovo, HP, Posiflex, Sunson IoT, Intex and Ant Esports. Solutions explains complete technology "
            "categories, the Service Center handles repairs and warranty claims, and the Corporate pages tell our "
            "story. If you still cannot find what you need, our contact page and AI product finder are always a click"
            " away. Our friendly team is always happy to point you in the right direction."
        ),
    },
}

BLOGS = {
    "Smart Data Storage Solutions for Nepal - 2025": (
        "Businesses in Nepal are creating more data than ever: CCTV footage, accounts, design files and customer "
        "records. For computers, NVMe SSDs such as the Dahua C900 series make systems dramatically faster, while "
        "SATA SSDs are the easiest upgrade for older machines. For surveillance, choose drives rated for "
        "continuous recording and size them for your cameras and retention period. Keep a second copy on an "
        "external drive such as the Dahua E10, stored off site. Finally, protect everything with a reliable UPS, "
        "because power cuts often corrupt data. Good storage planning protects your business when it matters "
        "most."
    ),
    "Designing Reliable PoE Networks for Multi-Floor CCTV": (
        "Power over Ethernet makes IP camera installations cleaner, but multi-floor projects need careful "
        "planning. Start with the power budget: add up every camera's maximum draw, including infrared at night, "
        "and choose switches with comfortable headroom so cameras do not reboot. Keep copper runs within about "
        "100 metres, and use fibre or uplinks between floors. Size the recorder's channels and storage for future"
        " expansion. Add surge protection and a UPS, then label and document everything so the network is quick "
        "to troubleshoot later. A little planning at the start saves days of rework once cameras are mounted."
    ),
    "How Touch POS Terminals Speed Up Retail Checkout": (
        "At a busy counter, every second matters. A touch POS terminal brings billing, inventory and payments "
        "into one fast, intuitive system, so staff spend less time typing and customers spend less time waiting. "
        "Touch screens make finding products and applying discounts quick, and a reliable barcode scanner removes"
        " manual entry errors. Add a fast thermal printer and a sturdy cash drawer. Posiflex and Sunson IoT build"
        " hardware for exactly this daily workload. Choose equipment with local warranty support, so a fault "
        "never stops your checkout for long. Faster queues mean happier customers and more accurate sales "
        "records."
    ),
    "IPS vs Curved VA Monitors: Choosing for Creative & Gaming Setups": (
        "Choosing a monitor starts with the panel type. IPS panels offer accurate colors and wide viewing angles,"
        " making them ideal for photo and video editing, design work and anyone who wants consistent images from "
        "any position. VA panels deliver deeper blacks and higher contrast, so dark scenes in games and films "
        "look richer, and curved VA screens add immersion. For gaming, also consider refresh rate, because higher"
        " rates make motion smoother. For everyday office work, a sharp Full HD panel matters more than speed. "
        "Think about what you do most, then choose the panel that suits it."
    ),
    "Why Official Distributor Serial Tracking Protects Your Business": (
        "Grey-market and counterfeit electronics can look identical to genuine products, until something goes "
        "wrong. Buying through an official distributor means every unit is sourced through authorized channels "
        "and registered by serial number. That serial number makes warranty claims quick and fair, because the "
        "distributor can confirm the sale and handle the claim locally. For dealers, it protects your reputation;"
        " for businesses, it protects your investment and keeps parts and support available. Remember that the "
        "warranty is part of the price. When comparing offers, always ask who will honour the warranty if "
        "something fails."
    ),
    "Sizing 80+ Bronze & Gold PSUs for High-Load Workstations": (
        "The power supply is the foundation of a stable workstation. Add up the power your components draw under "
        "load, especially the processor and graphics card, then choose a unit with around 20 to 30 percent "
        "headroom so it runs cooler and leaves room for upgrades. 80 Plus Bronze and Gold ratings show how much "
        "power is lost as heat, and Gold units waste less. Look for protection against over-voltage, short "
        "circuits and surges. Finally, choose a reputable brand with local warranty support. A failing power "
        "supply can take other components with it, so never cut corners here."
    ),
}

# Service Center detail pages: two cards each (replacing the generic code defaults)
SERVICE_CENTER = {
    "component-level-micro-repair": [
        ("Diagnosis Before Replacement", "https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=900&q=80", (
            "Many faulty devices do not need replacing at all. A failed power section, a damaged connector or a "
            "single faulty component is often all that stands between a dead device and one that works perfectly. Our"
            " technicians start with a careful diagnosis to find the real cause, then explain what the repair "
            "involves before any work begins. Repairs use genuine parts and are tested before handover. It saves "
            "money, reduces downtime and keeps working equipment out of landfill, for recorders, network equipment, "
            "POS terminals and computers alike. Book a service request to find out what is possible."
        )),
        ("Genuine Parts, Clear Updates", "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=900&q=80", (
            "A good repair depends on good parts and good communication. We use genuine spare parts sourced through "
            "official channels, so repaired equipment performs as it should. Every service request is logged and "
            "tracked, and we keep you informed from diagnosis to repair to final testing. If a repair is not "
            "economical, we tell you honestly and help you consider alternatives, including warranty replacement. "
            "Visit our service desk at Golchha House, Ganabahal, Kathmandu, or start a request online through the "
            "service directory. For dealers, this transparency makes it easy to keep their own customers updated too."
        )),
    ],
    "enterprise-surveillance-sla": [
        ("Preventive Maintenance That Keeps Recording", "https://images.unsplash.com/photo-1557597774-9d273605dfa9?auto=format&fit=crop&w=900&q=80", (
            "A surveillance system is only valuable if it is recording when something happens. Too often, businesses "
            "discover a failed hard drive or a disconnected camera only after an incident. Our scheduled maintenance "
            "prevents those surprises. Engineers check recording status, drive health, image quality and network "
            "connections, clean lenses and housings and update firmware. Any problems are reported clearly and "
            "resolved quickly. It is ideal for offices, banks, factories, schools, hotels and retail chains that "
            "depend on their cameras. Talk to our team about a maintenance plan that fits the size of your system and"
            " your budget."
        )),
        ("Fast Response When Faults Happen", "https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=900&q=80", (
            "When a camera goes offline or a recorder stops working, a quick response protects your business. Our "
            "support team diagnoses faults fast, remotely or on site, and gets systems recording again with minimum "
            "disruption. As the authorized distributor of Dahua in Nepal, we have direct access to genuine "
            "replacement parts and manufacturer support, which shortens warranty resolutions. Clear reporting keeps "
            "your teams informed, and multi-site organisations get one point of contact for every location. Talk to "
            "us about support arrangements. Every visit and repair is recorded, so you always have a clear history of"
            " your system."
        )),
    ],
    "structured-cabling-fiber-splicing": [
        ("Cabling Done Right the First Time", "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=900&q=80", (
            "Network problems are often cabling problems in disguise. Poor terminations, untested runs and tangled "
            "racks cause slow connections and hours of troubleshooting. Our structured cabling service prevents that."
            " We plan cable routes around your building, install and terminate Cat6 copper and fibre properly, and "
            "organise racks so every connection is neat, labelled and easy to trace. Each run is tested before "
            "handover. Getting cabling right at the start makes every later upgrade faster, cheaper and far less "
            "disruptive. Whether it is a new office, a campus building or a large surveillance project, the same care"
            " applies."
        )),
        ("Documentation You Can Rely On", "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=80", (
            "A network nobody understands is a network that is hard to support. Every cabling project we complete "
            "ends with clear documentation: what each cable connects, where it runs and how the racks are organised. "
            "Labelled ports and accurate records let your IT team find and fix problems quickly instead of tracing "
            "cables by hand, and make expansions simple to plan. For fibre links between buildings or floors, proper "
            "splicing and testing ensure fast, stable connections. Ask us to assess your cabling or quote a new "
            "installation. Clear records today save hours of work tomorrow."
        )),
    ],
    "official-warranty-rma-processing": [
        ("Warranty Claims Handled Locally", "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=900&q=80", (
            "When a product fails under warranty, you should not have to deal with overseas suppliers or long, "
            "uncertain waits. As an authorized distributor, EON Technology handles warranty claims locally. Bring the"
            " faulty unit to our service desk in Ganabahal, Kathmandu, or arrange it through your dealer, and we "
            "check its serial number, confirm warranty status and take the claim forward with the manufacturer. "
            "Products faulty on arrival are prioritised, and we keep you updated throughout. That is real support, "
            "close to home. It is one of the clearest advantages of buying genuine products through official "
            "channels."
        )),
        ("Transparent Status at Every Step", "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=900&q=80", (
            "Waiting for a repair is easier when you know what is happening. Every warranty and RMA request is logged"
            " with its serial number and tracked from intake to completion. You will hear from us when the claim is "
            "accepted, when repair or replacement is under way and when your product is ready for collection. If a "
            "claim falls outside warranty, for example because of physical damage, we explain why clearly and offer "
            "repair options. Start a request through the service directory or visit our service desk. Dealers can "
            "keep their customers informed at every stage too."
        )),
    ],
}
