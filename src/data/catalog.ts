export interface ProductItem {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  category: string;
  stock: number;
  status?: string;
  rejectionReason?: string;
  isSponsored?: boolean;
  adBudget?: number;
  adStatus?: string;
  adImpressions?: number;
  adClicks?: number;
  brand?: string;
  image: string;
  gallery?: string[];
  description?: string;
  details?: string;
  rating?: number;
  reviews?: number;
  soldCount?: number;
  freeShipping?: boolean;
  isHidden?: boolean;
  isDeleted?: boolean;
  tags?: string[];
  variants?: {
    colors?: string[];
    sizes?: string[];
  };
  seller?: {
    name: string;
    rating?: number;
    followers?: string;
    chatResponse?: string;
  };
  createdAt?: string;
}

const ADDITIONAL_20_PRODUCTS: ProductItem[] = [
  {
    id: '10',
    name: 'Digital Shop Tailored Oxford Button-Down Formal Shirt for Men',
    price: 1265,
    originalPrice: 1840,
    category: 'Fashions',
    stock: 65,
    status: 'approved',
    createdAt: '2026-09-10T08:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&q=80'
    ],
    description: 'Crafted from 100% fine pinpoint Oxford cotton, this classic button-down shirt delivers an impeccable tailored silhouette suitable for formal meetings and upscale evenings.',
    details: 'Material: 100% Pinpoint Oxford Cotton\nCollar: Button-Down Spread Collar\nFit: Modern Tailored Fit\nCuff: Adjustable Two-Button Barrel\nCare: Warm iron, machine wash gentle',
    reviews: 340,
    rating: 4.8,
    soldCount: 890,
    freeShipping: true,
    brand: 'Digital Shop Originals',
    variants: {
      colors: ['Crisp White', 'Sky Blue', 'Light Lavender'],
      sizes: ['38', '40', '42', '44']
    },
    seller: {
      name: 'Digital Shop Official Store',
      rating: 4.9,
      followers: '124k',
      chatResponse: '98%'
    }
  },
  {
    id: '11',
    name: 'Urban Trends Waterproof Tactical Windbreaker Jacket',
    price: 2415,
    originalPrice: 3220,
    category: 'Fashions',
    stock: 3,
    status: 'approved',
    createdAt: '2026-09-11T11:20:00.000Z',
    image: 'https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1548883354-7622d03aca27?auto=format&fit=crop&q=80'
    ],
    description: 'High-performance ripstop nylon tactical windbreaker engineered for monsoon downpours and cold breezes. Features waterproof taped seams, sealed zippers, and an adjustable storm hood.',
    details: 'Fabric: Waterproof Ripstop Nylon\nLining: Breathable Micro-Mesh\nPockets: 4 Exterior Zip Pockets, 1 Internal Media Pocket\nHood: Stowable Drawstring Hood\nWeight: 380g Lightweight',
    reviews: 195,
    rating: 4.7,
    soldCount: 420,
    freeShipping: false,
    brand: 'Urban Trends',
    variants: {
      colors: ['Stealth Black', 'Olive Drab', 'Camo Grey'],
      sizes: ['M', 'L', 'XL', 'XXL']
    },
    seller: {
      name: 'Urban Trends',
      rating: 4.7,
      followers: '45k',
      chatResponse: '95%'
    }
  },
  {
    id: '12',
    name: 'Denim Co. Vintage Washed Relaxed Straight Leg Jeans',
    price: 1610,
    originalPrice: 2070,
    category: 'Fashions',
    stock: 80,
    status: 'pending',
    createdAt: '2026-09-12T14:45:00.000Z',
    image: 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1582418702059-97ebafb35d09?auto=format&fit=crop&q=80'
    ],
    description: 'Classic 90s-inspired vintage straight-leg jeans with subtle fading and whiskering. Made from durable 13oz ring-spun denim with comfortable all-day flexibility.',
    details: 'Denim Weight: 13 oz Ring-Spun Cotton\nCut: Relaxed Straight Leg\nFly: Heavy-Duty Antique Brass Zipper\nWash: Medium Stonewash\nCare: Wash inside out with like colors',
    reviews: 88,
    rating: 4.6,
    soldCount: 150,
    freeShipping: true,
    brand: 'Denim Co.',
    variants: {
      colors: ['Stonewash Indigo', 'Worn Charcoal', 'Deep Ocean'],
      sizes: ['30', '32', '34', '36']
    },
    seller: {
      name: 'Denim Co.',
      rating: 4.8,
      followers: '32k',
      chatResponse: '94%'
    }
  },
  {
    id: '13',
    name: 'Aura Botanicals Pure Vitamin C Radiance Facial Serum (30ml)',
    price: 920,
    originalPrice: 1380,
    category: 'Health & Beauty',
    stock: 140,
    status: 'approved',
    createdAt: '2026-09-12T16:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1608248597359-bb436444857b?auto=format&fit=crop&q=80'
    ],
    description: 'Potent 15% L-Ascorbic Acid antioxidant serum blended with Hyaluronic Acid and Vitamin E. Fades dark spots, evens skin tone, and restores vibrant youthful luminosity.',
    details: 'Active Ingredients: 15% Ethyl Ascorbic Acid, 1% Hyaluronic Acid, Ferulic Acid\nSkin Type: All Skin Types (Dermatologist Tested)\nVolume: 30ml / 1.0 fl. oz.\nTexture: Lightweight Fast-Absorbing Liquid\nPackaging: Amber UV-Shield Glass Dropper',
    reviews: 620,
    rating: 4.9,
    soldCount: 1850,
    freeShipping: true,
    brand: 'Aura Botanicals',
    variants: {
      colors: ['Standard 30ml Dropper'],
      sizes: ['30ml']
    },
    seller: {
      name: 'Aura Botanicals',
      rating: 4.9,
      followers: '58k',
      chatResponse: '99%'
    }
  },
  {
    id: '14',
    name: 'Moroccan Organic Argan Oil Intensive Hair Repair Mask (250g)',
    price: 1035,
    originalPrice: 1495,
    category: 'Health & Beauty',
    stock: 55,
    status: 'approved',
    createdAt: '2026-09-13T09:15:00.000Z',
    image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?auto=format&fit=crop&q=80'
    ],
    description: 'Deep conditioning treatment enriched with cold-pressed pure Moroccan Argan oil, keratin protein, and shea butter. Reverses split ends, heat damage, and frizzy unruly hair.',
    details: 'Key Actives: Pure Moroccan Argan Oil, Hydrolyzed Keratin, Shea Butter\nTarget: Dry, Bleached, Damaged Hair\nWeight: 250g Jar\nSulfate & Paraben Free: 100% Certified\nUsage: Apply 10 mins weekly after shampoo',
    reviews: 310,
    rating: 4.8,
    soldCount: 780,
    freeShipping: true,
    brand: 'Aura Botanicals',
    variants: {
      colors: ['250g Salon Tub'],
      sizes: ['250g']
    },
    seller: {
      name: 'Aura Botanicals',
      rating: 4.9,
      followers: '58k',
      chatResponse: '99%'
    }
  },
  {
    id: '15',
    name: 'Ultrasonic Sonic Pulse Electric Toothbrush with 4 Replacement Heads',
    price: 1495,
    originalPrice: 2070,
    category: 'Health & Beauty',
    stock: 4,
    status: 'approved',
    createdAt: '2026-09-13T12:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1598256989800-fe5f95da9787?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1598256989800-fe5f95da9787?auto=format&fit=crop&q=80'
    ],
    description: 'Advanced 42,000 vibrations/min acoustic sonic motor removes 10x more plaque than manual brushing. Includes 5 customized cleaning modes, 2-minute smart timer, and a 60-day battery life.',
    details: 'Frequency: 42,000 Micro-Brushes/Min\nModes: Clean, White, Polish, Gum Care, Sensitive\nWaterproof: IPX7 Fully Submersible\nBattery: USB Fast Recharge (60 Days Runtime)\nIncludes: 1 Sonic Handle + 4 DuPont Heads + Type-C Cable',
    reviews: 410,
    rating: 4.7,
    soldCount: 1100,
    freeShipping: true,
    brand: 'Smart Gadget Hub',
    variants: {
      colors: ['Matte Black', 'Pearl White', 'Rose Gold'],
      sizes: ['Standard Kit']
    },
    seller: {
      name: 'Smart Gadget Hub',
      rating: 4.7,
      followers: '34k',
      chatResponse: '96%'
    }
  },
  {
    id: '16',
    name: 'Apex Living Ergonomic Memory Foam Orthopedic Seat Cushion',
    price: 1380,
    originalPrice: 1840,
    category: 'Home & Lifestyle',
    stock: 45,
    status: 'approved',
    createdAt: '2026-09-14T08:30:00.000Z',
    image: 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&q=80'
    ],
    description: 'Ergonomically contoured U-cut coccyx relief cushion molded with high-density thermosensitive memory foam. Relieves lower back pain, sciatica, and tailbone pressure during long work sessions.',
    details: 'Core: 100% High-Density Slow-Rebound Memory Foam\nCover: Breathable Honeycomb Mesh (Removable & Washable)\nBase: Non-slip Rubberized Grip Studs\nDimensions: 45 x 35 x 7 cm\nApplication: Office Chairs, Driving, Wheelchairs',
    reviews: 540,
    rating: 4.8,
    soldCount: 1420,
    freeShipping: true,
    brand: 'Apex Living',
    variants: {
      colors: ['Graphite Black', 'Midnight Navy', 'Cool Grey'],
      sizes: ['Universal Ergonomic']
    },
    seller: {
      name: 'Apex Living',
      rating: 4.9,
      followers: '62k',
      chatResponse: '98%'
    }
  },
  {
    id: '17',
    name: 'Nordic Minimalist Ceramic Flower Vase Set of 2 - Matte Textured',
    price: 1150,
    originalPrice: 1610,
    category: 'Home & Lifestyle',
    stock: 30,
    status: 'approved',
    createdAt: '2026-09-14T11:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&q=80'
    ],
    description: 'Handcrafted stoneware ceramic vases boasting geometric Scandinavian silhouettes with tactile sandy matte finishes. Perfect for pampas grass, fresh floral stems, or architectural tabletop decor.',
    details: 'Material: Kiln-Fired High Grade Ceramic\nFinish: Organic Sand-Matte Glaze\nQuantity: Set of 2 Complementary Vases (Tall & Medium)\nDimensions: Large (22cm x 9cm), Medium (16cm x 11cm)\nCare: Wipe clean with damp microfiber cloth',
    reviews: 180,
    rating: 4.6,
    soldCount: 390,
    freeShipping: false,
    brand: 'Apex Living',
    variants: {
      colors: ['Warm Sand & Oatmeal', 'Matte Charcoal & Ash', 'Terracotta & Clay'],
      sizes: ['Set of 2']
    },
    seller: {
      name: 'Apex Living',
      rating: 4.9,
      followers: '62k',
      chatResponse: '98%'
    }
  },
  {
    id: '18',
    name: 'Bamboo Fiber 4-Piece King Size Luxury Bedding Sheet Set',
    price: 2875,
    originalPrice: 3910,
    category: 'Home & Lifestyle',
    stock: 25,
    status: 'pending',
    createdAt: '2026-09-15T09:40:00.000Z',
    image: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&q=80'
    ],
    description: 'Silk-like softness crafted from 100% natural organic bamboo viscose fiber. Naturally cooling, hypoallergenic, and antibacterial, guaranteeing blissful, sweat-free sleep all year.',
    details: 'Material: 100% Organic Bamboo Viscose (300 Thread Count / 1500 Equivalent)\nSet Includes: 1 Fitted Sheet, 1 Flat Sheet, 2 Pillowcases\nPocket Depth: Deep 16-inch All-Around Elastic Pockets\nThermal: Thermo-regulating Cooling Weave\nCare: Cold delicate wash, low tumble dry',
    reviews: 95,
    rating: 4.9,
    soldCount: 210,
    freeShipping: true,
    brand: 'Apex Living',
    variants: {
      colors: ['Pearl Ivory', 'Slate Grey', 'Sage Green'],
      sizes: ['King 6x7 ft', 'Queen 5x7 ft']
    },
    seller: {
      name: 'Apex Living',
      rating: 4.9,
      followers: '62k',
      chatResponse: '98%'
    }
  },
  {
    id: '19',
    name: 'Smart Touch Digital Air Fryer with Rapid 360° Air Circulation (4.5L)',
    price: 4830,
    originalPrice: 6440,
    category: 'Home Appliances',
    stock: 35,
    status: 'approved',
    createdAt: '2026-09-15T14:10:00.000Z',
    image: 'https://images.unsplash.com/photo-1584992236310-6edddc08acff?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1584992236310-6edddc08acff?auto=format&fit=crop&q=80'
    ],
    description: 'Enjoy crispy fried delicacies with 85% less oil thanks to high-speed vortex cyclone heating. Features 8 one-touch preset digital menus, non-stick ceramic basket, and auto shut-off safety.',
    details: 'Power: 1400W High Efficiency\nCapacity: 4.5 Liters Non-Stick Ceramic Basket\nTemperature Range: 80°C - 200°C\nTimer: 1 - 60 Minutes LED Display\nSafety: Overheat protection & Auto Shut-off upon drawer pull',
    reviews: 720,
    rating: 4.8,
    soldCount: 1650,
    freeShipping: true,
    brand: 'Smart Gadget Hub',
    variants: {
      colors: ['Obsidian Black & Gold', 'Polar White & Chrome'],
      sizes: ['4.5L Capacity']
    },
    seller: {
      name: 'Smart Gadget Hub',
      rating: 4.7,
      followers: '34k',
      chatResponse: '96%'
    }
  },
  {
    id: '20',
    name: 'Cordless Handheld Garment Steamer with Continuous Steam Flow (1200W)',
    price: 1955,
    originalPrice: 2645,
    category: 'Home Appliances',
    stock: 50,
    status: 'approved',
    createdAt: '2026-09-16T10:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80'
    ],
    description: 'De-wrinkle suits, delicate silks, and cotton sarees in seconds with 20 seconds rapid pre-heating. Compact foldable design makes it ideal for everyday office prep and international travel.',
    details: 'Wattage: 1200W Fast-Heating Element\nSteam Output: 22g/min Continuous High-Pressure Steam\nWater Tank: 200ml Detachable Transparent Reservoir\nSoleplate: Stainless Steel Anti-Drip Glider\nDesign: Foldable Ergonomic Handle',
    reviews: 280,
    rating: 4.6,
    soldCount: 650,
    freeShipping: true,
    brand: 'Smart Gadget Hub',
    variants: {
      colors: ['Nordic Cyan', 'Snow White'],
      sizes: ['Foldable Travel Size']
    },
    seller: {
      name: 'Smart Gadget Hub',
      rating: 4.7,
      followers: '34k',
      chatResponse: '96%'
    }
  },
  {
    id: '21',
    name: 'Electric Glass Kettle with Blue LED Illumination & Auto Shut-off (1.8L)',
    price: 1380,
    originalPrice: 1840,
    category: 'Home Appliances',
    stock: 75,
    status: 'pending',
    createdAt: '2026-09-16T13:20:00.000Z',
    image: 'https://images.unsplash.com/photo-1578357078586-491adf1aa5ba?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1578357078586-491adf1aa5ba?auto=format&fit=crop&q=80'
    ],
    description: 'BPA-free thermal shock-resistant borosilicate glass body with mesmerizing soft blue LED ambient glow while boiling. Boils 1.8 liters in under 4 minutes with British Strix thermostat safety.',
    details: 'Capacity: 1.8 Liters\nMaterial: High-Durability Borosilicate Glass + 304 Stainless Steel Base\nPower: 1500W Fast Boiling\nSafety: Boil-dry Protection & Automatic Shut-Off\nFilter: Removable Washable Scale Filter',
    reviews: 490,
    rating: 4.7,
    soldCount: 1320,
    freeShipping: true,
    brand: 'Smart Gadget Hub',
    variants: {
      colors: ['Transparent Glass & Stainless Steel'],
      sizes: ['1.8 Liter']
    },
    seller: {
      name: 'Smart Gadget Hub',
      rating: 4.7,
      followers: '34k',
      chatResponse: '96%'
    }
  },
  {
    id: '22',
    name: 'Non-Slip High-Density TPE Eco-Friendly Yoga Mat with Alignment Lines',
    price: 1150,
    originalPrice: 1610,
    category: 'Sports & Outdoors',
    stock: 60,
    status: 'approved',
    createdAt: '2026-09-17T08:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1592432678016-e910b452f9a2?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1592432678016-e910b452f9a2?auto=format&fit=crop&q=80'
    ],
    description: '6mm dual-layer textured non-slip exercise mat engineered from SGS-certified non-toxic TPE rubber. Laser-engraved body alignment markers assist perfect posture during yoga and Pilates.',
    details: 'Material: Certified Eco-Friendly TPE (PVC & Latex Free)\nThickness: 6mm High Resilience Cushioning\nDimensions: 183cm x 61cm (72" x 24")\nIncludes: Free Elastic Carrying Strap\nTexture: Double-sided Tire Tread Non-Slip Surface',
    reviews: 380,
    rating: 4.9,
    soldCount: 920,
    freeShipping: true,
    brand: 'Urban Trends',
    variants: {
      colors: ['Dual Tone Violet/Pink', 'Ocean Blue/Sky', 'Matcha Green/Charcoal'],
      sizes: ['6mm Standard 183x61cm']
    },
    seller: {
      name: 'Urban Trends',
      rating: 4.7,
      followers: '45k',
      chatResponse: '95%'
    }
  },
  {
    id: '23',
    name: 'Insulated Stainless Steel Sports Hydro Bottle with Straw Lid (1000ml)',
    price: 805,
    originalPrice: 1035,
    category: 'Sports & Outdoors',
    stock: 120,
    status: 'approved',
    createdAt: '2026-09-17T11:45:00.000Z',
    image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&q=80'
    ],
    description: 'Double-wall vacuum insulation keeps ice cold for 24 hours and hot tea piping for 12 hours. Sweat-proof powder coating with leak-proof flip straw lid and wide carry handle.',
    details: 'Construction: Food-Grade 18/8 (304) Stainless Steel\nInsulation: TempShield Double-Wall Vacuum\nCapacity: 1000ml (32 oz)\nLid: 100% Leakproof Silicone Sealed Straw Lid\nFinish: Heavy-Duty Powder Coat Matte',
    reviews: 820,
    rating: 4.8,
    soldCount: 2400,
    freeShipping: true,
    brand: 'Urban Trends',
    variants: {
      colors: ['Matte Black', 'Alpine White', 'Pacific Cobalt', 'Forest Pine'],
      sizes: ['1000ml']
    },
    seller: {
      name: 'Urban Trends',
      rating: 4.7,
      followers: '45k',
      chatResponse: '95%'
    }
  },
  {
    id: '24',
    name: 'Adjustable Resistance Hand Grip Strengthener & Forearm Exerciser',
    price: 345,
    originalPrice: 575,
    category: 'Sports & Outdoors',
    stock: 150,
    status: 'approved',
    createdAt: '2026-09-17T15:10:00.000Z',
    image: 'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&q=80'
    ],
    description: 'Stepless resistance rotary dial adjusting between 10kg to 60kg for progressive grip and forearm training. Built with stainless steel tension springs and textured ergonomic rubber handles.',
    details: 'Resistance Dial: 10 kg to 60 kg (22 - 132 lbs)\nSpring: Heavy-Duty High-Tensile Alloy Spring\nHandle: Ergonomic Non-Slip TPR Rubber Grip\nWeight: 140g Pocket Friendly\nApplication: Musicians, Rock Climbers, Rehabilitation, Athletes',
    reviews: 410,
    rating: 4.6,
    soldCount: 1550,
    freeShipping: true,
    brand: 'Urban Trends',
    variants: {
      colors: ['Jet Black with Orange Dial', 'Grey with Blue Dial'],
      sizes: ['10-60kg Adjustable']
    },
    seller: {
      name: 'Urban Trends',
      rating: 4.7,
      followers: '45k',
      chatResponse: '95%'
    }
  },
  {
    id: '25',
    name: 'Organic Extra Virgin Sundarban Wild Flower Forest Honey (500g)',
    price: 690,
    originalPrice: 920,
    category: 'Groceries',
    stock: 85,
    status: 'approved',
    createdAt: '2026-09-18T09:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&q=80'
    ],
    description: 'Unpasteurized, unfiltered 100% natural wild forest honey sustainably harvested by traditional Mawali honey hunters in the mangrove forests of the Sundarbans. Packed with natural pollen and enzymes.',
    details: 'Purity: 100% Raw Unpasteurized Wildflower Honey\nOrigin: Sundarbans Mangrove Reserve, Bangladesh\nWeight: 500g Glass Hexagon Jar\nAdditives: 0% Added Sugars, Syrups, or Preservatives\nCertification: BSTI & Lab Quality Tested',
    reviews: 940,
    rating: 4.9,
    soldCount: 3100,
    freeShipping: true,
    brand: 'Green Harvest BD',
    variants: {
      colors: ['Pure Golden Amber (500g)'],
      sizes: ['500g Jar']
    },
    seller: {
      name: 'Green Harvest BD',
      rating: 4.9,
      followers: '41k',
      chatResponse: '97%'
    }
  },
  {
    id: '26',
    name: 'Premium Roasted & Lightly Salted California Whole Almonds (250g)',
    price: 460,
    originalPrice: 575,
    category: 'Groceries',
    stock: 110,
    status: 'approved',
    createdAt: '2026-09-18T13:30:00.000Z',
    image: 'https://images.unsplash.com/photo-1536599018102-9f803c140fc1?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1536599018102-9f803c140fc1?auto=format&fit=crop&q=80'
    ],
    description: 'Grade A whole California almonds slow-roasted in coconut oil with a delicate kiss of Himalayan pink salt. Ultra-crunchy, rich in heart-healthy plant fats and essential Vitamin E.',
    details: 'Grade: California Nonpareil Supreme Grade\nRoast: Slow Drum Roasted with Himalayan Pink Salt\nNet Weight: 250g Nitrogen-Flushed Resealable Pouch\nNutritional: High Protein & Dietary Fiber, Cholesterol Free\nShelf Life: 12 Months Freshness Seal',
    reviews: 430,
    rating: 4.8,
    soldCount: 1680,
    freeShipping: true,
    brand: 'Green Harvest BD',
    variants: {
      colors: ['Himalayan Pink Salt (250g)'],
      sizes: ['250g Foil Pouch']
    },
    seller: {
      name: 'Green Harvest BD',
      rating: 4.9,
      followers: '41k',
      chatResponse: '97%'
    }
  },
  {
    id: '27',
    name: 'Artisanal Single-Origin Arabica Dark Roast Whole Coffee Beans (250g)',
    price: 805,
    originalPrice: 1035,
    category: 'Groceries',
    stock: 40,
    status: 'approved',
    createdAt: '2026-09-19T10:15:00.000Z',
    image: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&q=80'
    ],
    description: 'Hand-picked shade-grown Arabica beans roasted in micro-batches to a bold dark Italian roast. Boasts rich velvety notes of dark Belgian cocoa, roasted hazelnuts, and molasses.',
    details: 'Bean Type: 100% Shade-Grown Arabica\nRoast Level: Dark Italian Roast (Full Body)\nFlavor Notes: Dark Cocoa, Caramel, Roasted Hazelnut\nWeight: 250g with One-Way Degassing Valve\nBrew Methods: Espresso, French Press, Moka Pot, Drip',
    reviews: 215,
    rating: 4.7,
    soldCount: 540,
    freeShipping: true,
    brand: 'Green Harvest BD',
    variants: {
      colors: ['Dark Roast Whole Bean'],
      sizes: ['250g Valve Bag']
    },
    seller: {
      name: 'Green Harvest BD',
      rating: 4.9,
      followers: '41k',
      chatResponse: '97%'
    }
  },
  {
    id: '28',
    name: 'AutoPro High-Power Cordless Handheld Car Vacuum Cleaner (9000Pa)',
    price: 1725,
    originalPrice: 2415,
    category: 'Automotive',
    stock: 35,
    status: 'approved',
    createdAt: '2026-09-19T14:40:00.000Z',
    image: 'https://images.unsplash.com/photo-1558317374-067fb5f30001?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1558317374-067fb5f30001?auto=format&fit=crop&q=80'
    ],
    description: 'Tremendous 9000Pa cyclone suction powered by an all-copper 120W motor cleans crumbs, dust, pet hair, and gravel from car seats and crevices. Includes reusable washable HEPA filter and 3 nozzles.',
    details: 'Suction Force: 9000 Pa Strong Vacuum\nMotor: 120W Pure Copper High-RPM\nBattery: 4000mAh Lithium-ion (USB-C Rechargeable, 30 min run time)\nFilter: Washable & Reusable Double-Layer HEPA\nAccessories: Crevice Nozzle, Brush Head, Extension Hose, USB-C Cable',
    reviews: 320,
    rating: 4.7,
    soldCount: 880,
    freeShipping: true,
    brand: 'AutoPro Bangladesh',
    variants: {
      colors: ['Piano Black', 'Gunmetal Silver'],
      sizes: ['Full Car Care Kit']
    },
    seller: {
      name: 'AutoPro Bangladesh',
      rating: 4.8,
      followers: '28k',
      chatResponse: '96%'
    }
  },
  {
    id: '29',
    name: 'AutoPro Ultra-Plush Microfiber Car Drying & Detailing Towels (3-Pack)',
    price: 460,
    originalPrice: 690,
    category: 'Automotive',
    stock: 95,
    status: 'approved',
    createdAt: '2026-09-20T11:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1607860108855-64acf2078ed9?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1607860108855-64acf2078ed9?auto=format&fit=crop&q=80'
    ],
    description: 'Extra-thick 800 GSM dual-sided coral fleece microfiber cloths absorb up to 10x their dry weight in water. Scratch-free silk-banded edges prevent swirl marks on high-gloss car paint.',
    details: 'Fabric Density: 800 GSM Ultra-Thick Coral Fleece\nDimensions: 40cm x 40cm per towel\nPack Count: 3 Detailing Towels\nEdges: Scratch-Free Satin Silk Bound Edges\nUsage: Paint drying, ceramic coating buffing, interior dusting',
    reviews: 510,
    rating: 4.8,
    soldCount: 1720,
    freeShipping: true,
    brand: 'AutoPro Bangladesh',
    variants: {
      colors: ['Yellow & Grey Dual Sided (3-Pack)'],
      sizes: ['3-Pack (40x40cm)']
    },
    seller: {
      name: 'AutoPro Bangladesh',
      rating: 4.8,
      followers: '28k',
      chatResponse: '96%'
    }
  },
  {
    id: '30',
    name: 'Apple iPhone 15 Pro Max 256GB - Natural Titanium (Official)',
    price: 154999,
    originalPrice: 169999,
    category: 'Smartphones & Mobiles',
    stock: 25,
    status: 'approved',
    createdAt: '2026-09-21T10:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?auto=format&fit=crop&q=80'
    ],
    description: 'Apple iPhone 15 Pro Max forged in aerospace-grade titanium with the groundbreaking A17 Pro chip, customizable Action button, and 5x Telephoto optical zoom camera.',
    details: 'Chip: A17 Pro Bionic Chip\nRAM: 8GB RAM\nStorage: 256GB Storage\nDisplay: 6.7" Super Retina XDR OLED 120Hz ProMotion\nCamera: 48MP Main + 12MP Ultra-Wide + 12MP 5x Telephoto\nWarranty: 1 Year Official Apple Warranty',
    reviews: 840,
    rating: 4.9,
    soldCount: 3200,
    freeShipping: true,
    brand: 'Apple',
    tags: ['mobile', 'smartphone', 'apple', 'flagship', '5g', '8gb', '256gb'],
    variants: {
      colors: ['Natural Titanium', 'Blue Titanium', 'Black Titanium', 'White Titanium'],
      sizes: ['256GB', '512GB', '1TB']
    },
    seller: {
      name: 'Apple Official Authorized Store',
      rating: 5.0,
      followers: '350k',
      chatResponse: '99%'
    }
  },
  {
    id: '31',
    name: 'Samsung Galaxy S24 Ultra 5G (12GB RAM, 256GB Storage, AI Zoom)',
    price: 139999,
    originalPrice: 155000,
    category: 'Smartphones & Mobiles',
    stock: 30,
    status: 'approved',
    createdAt: '2026-09-22T10:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&q=80'
    ],
    description: 'Samsung Galaxy S24 Ultra meets Galaxy AI. Equipped with Snapdragon 8 Gen 3 for Galaxy, titanium frame, 200MP camera system, and built-in S Pen.',
    details: 'Processor: Snapdragon 8 Gen 3 for Galaxy\nRAM: 12GB RAM\nStorage: 256GB Storage\nDisplay: 6.8" Dynamic AMOLED 2X 120Hz Flat Display\nCamera: 200MP Quad Camera with 100x Space Zoom\nBattery: 5000mAh with 45W Fast Charging',
    reviews: 620,
    rating: 4.9,
    soldCount: 2150,
    freeShipping: true,
    brand: 'Samsung',
    tags: ['mobile', 'smartphone', 'samsung', 'flagship', '5g', '12gb', '256gb'],
    variants: {
      colors: ['Titanium Gray', 'Titanium Black', 'Titanium Violet', 'Titanium Yellow'],
      sizes: ['12GB/256GB', '12GB/512GB']
    },
    seller: {
      name: 'Samsung Flagship Store',
      rating: 4.9,
      followers: '280k',
      chatResponse: '98%'
    }
  },
  {
    id: '32',
    name: 'Xiaomi 14 Ultra 5G Leica Professional Optical Quad Camera',
    price: 114999,
    originalPrice: 125000,
    category: 'Smartphones & Mobiles',
    stock: 20,
    status: 'approved',
    createdAt: '2026-09-23T11:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&q=80'
    ],
    description: 'Xiaomi 14 Ultra co-engineered with Leica. Features 1-inch Sony LYT-900 sensor, stepless variable aperture, Snapdragon 8 Gen 3, and 90W HyperCharge.',
    details: 'Processor: Snapdragon 8 Gen 3\nRAM: 16GB RAM\nStorage: 512GB Storage\nDisplay: 6.73" WQHD+ 120Hz LTPO AMOLED\nCamera: 50MP 1-inch Quad Leica Optics\nCharging: 90W Wired + 80W Wireless HyperCharge',
    reviews: 310,
    rating: 4.8,
    soldCount: 940,
    freeShipping: true,
    brand: 'Xiaomi',
    tags: ['mobile', 'smartphone', 'xiaomi', 'flagship', '5g', '16gb', '512gb'],
    variants: {
      colors: ['Classic Black', 'Pure White'],
      sizes: ['16GB/512GB']
    },
    seller: {
      name: 'Xiaomi Official Store',
      rating: 4.9,
      followers: '190k',
      chatResponse: '97%'
    }
  },
  {
    id: '33',
    name: 'OnePlus 12 5G (16GB RAM, 512GB Storage, Snapdragon 8 Gen 3)',
    price: 89999,
    originalPrice: 98000,
    category: 'Smartphones & Mobiles',
    stock: 35,
    status: 'approved',
    createdAt: '2026-09-24T12:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1580910051074-3eb694886505?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1580910051074-3eb694886505?auto=format&fit=crop&q=80'
    ],
    description: 'OnePlus 12 powered by Snapdragon 8 Gen 3, 4th Gen Hasselblad Camera for Mobile, 2K 120Hz ProXDR Display, and 5400mAh battery with 100W SUPERVOOC charging.',
    details: 'RAM: 16GB LPDDR5X RAM\nStorage: 512GB UFS 4.0 Storage\nProcessor: Snapdragon 8 Gen 3 4nm\nDisplay: 6.82" 2K 120Hz ProXDR AMOLED\nCharging: 100W SUPERVOOC Fast Charge\nCamera: 50MP Sony LYT-808 Hasselblad Optics',
    reviews: 450,
    rating: 4.9,
    soldCount: 1450,
    freeShipping: true,
    brand: 'OnePlus',
    tags: ['mobile', 'smartphone', 'oneplus', 'flagship', '5g', '16gb', '512gb'],
    variants: {
      colors: ['Silky Black', 'Flowy Emerald'],
      sizes: ['16GB/512GB']
    },
    seller: {
      name: 'OnePlus Official Store',
      rating: 4.9,
      followers: '150k',
      chatResponse: '98%'
    }
  },
  {
    id: '34',
    name: 'Google Pixel 9 Pro 5G with Google Tensor G4 & Gemini AI',
    price: 119999,
    originalPrice: 129000,
    category: 'Smartphones & Mobiles',
    stock: 22,
    status: 'approved',
    createdAt: '2026-09-25T13:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&q=80'
    ],
    description: 'Google Pixel 9 Pro engineered with the all-new Tensor G4 processor and Gemini Nano on-device AI. Features best-in-class computational photography and 7 years of OS updates.',
    details: 'Processor: Google Tensor G4 Titan M2\nRAM: 16GB RAM\nStorage: 128GB Storage\nDisplay: 6.3" Super Actua OLED 120Hz LTPO\nCamera: 50MP Octa PD Main + 48MP Telephoto 5x Optical\nSecurity: 7 Years of Android OS & Security Upgrades',
    reviews: 280,
    rating: 4.9,
    soldCount: 780,
    freeShipping: true,
    brand: 'Google Pixel',
    tags: ['mobile', 'smartphone', 'google', 'pixel', 'flagship', '5g', '16gb', '128gb'],
    variants: {
      colors: ['Obsidian Black', 'Porcelain White', 'Hazel Green'],
      sizes: ['128GB', '256GB']
    },
    seller: {
      name: 'Google Official Retail Partner',
      rating: 4.9,
      followers: '110k',
      chatResponse: '97%'
    }
  },
  {
    id: '38',
    name: 'Apple MacBook Pro 14" (Apple M3 Pro Chip, 18GB RAM, 512GB SSD)',
    price: 245000,
    originalPrice: 265000,
    category: 'Laptops & Computers',
    stock: 18,
    status: 'approved',
    createdAt: '2026-09-26T14:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&q=80'
    ],
    description: 'Apple MacBook Pro 14-inch with M3 Pro chip. Blazing performance with an 11-core CPU and 14-core GPU, Liquid Retina XDR display, up to 18 hours of battery life, and revolutionary Space Black finish.',
    details: 'Chip: Apple M3 Pro with 11-core CPU and 14-core GPU\nRAM: 18GB Unified Memory\nStorage: 512GB Superfast NVMe SSD\nDisplay: 14.2" Liquid Retina XDR 120Hz ProMotion (1600 nits peak)\nPorts: 3x Thunderbolt 4, HDMI, SDXC, MagSafe 3\nBattery: Up to 18 Hours All-Day Battery',
    reviews: 410,
    rating: 5.0,
    soldCount: 1100,
    freeShipping: true,
    brand: 'Apple',
    tags: ['laptop', 'computer', 'apple', 'macbook', 'm3', '18gb', '512gb'],
    variants: {
      colors: ['Space Black', 'Silver'],
      sizes: ['18GB/512GB', '36GB/1TB']
    },
    seller: {
      name: 'Apple Authorized Premium Reseller',
      rating: 5.0,
      followers: '350k',
      chatResponse: '99%'
    }
  },
  {
    id: '39',
    name: 'Dell XPS 15 9530 (Intel Core i7 13th Gen, 16GB RAM, 512GB SSD, RTX 4060)',
    price: 215000,
    originalPrice: 235000,
    category: 'Laptops & Computers',
    stock: 15,
    status: 'approved',
    createdAt: '2026-09-27T15:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1593642632823-8f785ba67e45?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1593642632823-8f785ba67e45?auto=format&fit=crop&q=80'
    ],
    description: 'Dell XPS 15 flagship creator laptop crafted from CNC machined aluminum and carbon fiber. Powered by 13th Gen Intel Core i7, NVIDIA GeForce RTX 4060, and 3.5K OLED InfinityEdge touch display.',
    details: 'Processor: Intel Core i7-13700H (14 Cores, up to 5.0 GHz)\nRAM: 16GB DDR5 4800MHz RAM\nStorage: 512GB M.2 PCIe NVMe SSD\nGraphics: NVIDIA GeForce RTX 4060 8GB GDDR6\nDisplay: 15.6" 3.5K (3456x2160) OLED InfinityEdge Touch Display\nChassis: Platinum Silver CNC Aluminum with Carbon Fiber Palmrest',
    reviews: 290,
    rating: 4.8,
    soldCount: 820,
    freeShipping: true,
    brand: 'Dell',
    tags: ['laptop', 'computer', 'dell', 'xps', 'core i7', '16gb', '512gb', 'rtx 4060'],
    variants: {
      colors: ['Platinum Silver Carbon Fiber'],
      sizes: ['16GB/512GB', '32GB/1TB']
    },
    seller: {
      name: 'Dell Official Store Bangladesh',
      rating: 4.9,
      followers: '180k',
      chatResponse: '97%'
    }
  },
  {
    id: '40',
    name: 'HP Pavilion 15 (Intel Core i5 13th Gen, 16GB RAM, 512GB NVMe SSD)',
    price: 84999,
    originalPrice: 94000,
    category: 'Laptops & Computers',
    stock: 28,
    status: 'approved',
    createdAt: '2026-09-28T16:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&q=80'
    ],
    description: 'HP Pavilion 15 thin & light productivity laptop. Featuring 13th Gen Intel Core i5 processor, 16GB DDR4 RAM, 512GB SSD, Audio by B&O, and full-size backlit keyboard with numeric pad.',
    details: 'Processor: Intel Core i5-1335U (10 Cores, up to 4.6 GHz)\nRAM: 16GB DDR4 3200MHz RAM\nStorage: 512GB PCIe NVMe M.2 SSD\nDisplay: 15.6" Full HD IPS Micro-Edge Anti-Glare (1920x1080)\nAudio: Audio by Bang & Olufsen Dual Speakers\nBattery: HP Fast Charge (50% in 45 minutes)',
    reviews: 380,
    rating: 4.7,
    soldCount: 1650,
    freeShipping: true,
    brand: 'HP',
    tags: ['laptop', 'computer', 'hp', 'core i5', '16gb', '512gb'],
    variants: {
      colors: ['Natural Silver', 'Warm Gold'],
      sizes: ['16GB/512GB']
    },
    seller: {
      name: 'HP Official Authorized Store',
      rating: 4.8,
      followers: '210k',
      chatResponse: '96%'
    }
  },
  {
    id: '41',
    name: 'Lenovo ThinkPad X1 Carbon Gen 11 (Intel Core i7, 16GB RAM, 1TB SSD)',
    price: 228000,
    originalPrice: 245000,
    category: 'Laptops & Computers',
    stock: 14,
    status: 'approved',
    createdAt: '2026-09-29T10:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80'
    ],
    description: 'Lenovo ThinkPad X1 Carbon Gen 11 business ultrabook. Military-grade MIL-STD-810H durability, legendary ThinkPad keyboard, 14-inch 2.8K OLED display, and all-day battery life.',
    details: 'Processor: Intel Core i7-1365U vPro (10 Cores, up to 5.2 GHz)\nRAM: 16GB LPDDR5 6400MHz\nStorage: 1TB PCIe Performance SSD Gen 4\nDisplay: 14" 2.8K (2880x1800) OLED 100% DCI-P3 DisplayHDR 500\nWeight: Only 1.12 kg Ultra-Lightweight Carbon Fiber\nKeyboard: Spill-Resistant Backlit TrackPoint Keyboard',
    reviews: 215,
    rating: 4.9,
    soldCount: 520,
    freeShipping: true,
    brand: 'Lenovo',
    tags: ['laptop', 'computer', 'lenovo', 'thinkpad', 'core i7', '16gb', '1tb'],
    variants: {
      colors: ['Deep Black Carbon Weave'],
      sizes: ['16GB/1TB']
    },
    seller: {
      name: 'Lenovo Exclusive Store',
      rating: 4.9,
      followers: '160k',
      chatResponse: '98%'
    }
  },
  {
    id: '43',
    name: 'Sony WH-1000XM5 Wireless Industry-Leading Noise Canceling Headphones',
    price: 36999,
    originalPrice: 42000,
    category: 'Headphones & Audio',
    stock: 40,
    status: 'approved',
    createdAt: '2026-09-30T11:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80'
    ],
    description: 'Sony WH-1000XM5 wireless over-ear headphones with two processors and 8 microphones for unparalleled noise canceling. Up to 30-hour battery life and ultra-comfortable lightweight design.',
    details: 'Noise Canceling: Dual Processor V1 & QN1 with Auto NC Optimizer\nDriver: 30mm Specially Designed Carbon Fiber Composite Unit\nBattery: 30 Hours with Quick Charge (3 min charge = 3 hours playback)\nConnectivity: Bluetooth 5.2 with LDAC Hi-Res Wireless & Multipoint\nMicrophones: 4 Beamforming Mics with AI Noise Reduction',
    reviews: 1120,
    rating: 4.9,
    soldCount: 4500,
    freeShipping: true,
    brand: 'Sony',
    tags: ['audio', 'headphones', 'sony', 'anc', 'wireless', 'bluetooth'],
    variants: {
      colors: ['Black', 'Silver', 'Midnight Blue'],
      sizes: ['One Size Over-Ear']
    },
    seller: {
      name: 'Sony Official Audio Store',
      rating: 5.0,
      followers: '290k',
      chatResponse: '99%'
    }
  },
  {
    id: '44',
    name: 'Apple AirPods Pro (2nd Generation with MagSafe Case USB-C)',
    price: 26999,
    originalPrice: 31000,
    category: 'Headphones & Audio',
    stock: 50,
    status: 'approved',
    createdAt: '2026-10-01T12:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?auto=format&fit=crop&q=80'
    ],
    description: 'Apple AirPods Pro 2 powered by the H2 chip. Features up to 2x more Active Noise Cancellation, Adaptive Audio, Personalized Spatial Audio with dynamic head tracking, and USB-C MagSafe Case.',
    details: 'Chip: Apple H2 Headphone Chip + U1 Case Chip\nAudio: Active Noise Cancellation + Transparency + Adaptive Audio\nBattery: Up to 6 Hours on single charge (30 Hours total with Case)\nCase: MagSafe Charging Case (USB-C) with Speaker and Lanyard Loop\nWater Resistance: IP54 Dust, Sweat, and Water Resistant',
    reviews: 1850,
    rating: 4.9,
    soldCount: 6800,
    freeShipping: true,
    brand: 'Apple',
    tags: ['audio', 'headphones', 'apple', 'airpods', 'wireless', 'anc'],
    variants: {
      colors: ['White'],
      sizes: ['Standard In-Ear with 4 Ear Tip Sizes']
    },
    seller: {
      name: 'Apple Authorized Premium Reseller',
      rating: 5.0,
      followers: '350k',
      chatResponse: '99%'
    }
  },
  {
    id: '47',
    name: 'Nike Air Jordan Graphic Pullover Winter Fleece Hoodie',
    price: 6800,
    originalPrice: 8500,
    category: 'Fashions',
    stock: 45,
    status: 'approved',
    createdAt: '2026-10-02T13:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&q=80'
    ],
    description: 'Original Nike Air Jordan heavyweight brushed fleece hoodie. Soft on the inside and structured on the outside for maximum street style warmth and comfort.',
    details: 'Material: 80% Cotton, 20% Polyester Heavyweight Brushed Fleece\nFit: Relaxed Jordan Standard Fit\nHood: Drawstring Lined Hood\nPocket: Kangaroo Front Pouch\nGraphics: Embroidered Jumpman on Chest & Screen-printed Back Graphic',
    reviews: 640,
    rating: 4.8,
    soldCount: 2200,
    freeShipping: true,
    brand: 'Nike',
    tags: ['fashion', 'hoodie', 'nike', 'winter', 'cotton'],
    variants: {
      colors: ['Gym Red', 'Carbon Heather', 'Black'],
      sizes: ['M', 'L', 'XL', 'XXL']
    },
    seller: {
      name: 'Nike Flagship Store',
      rating: 4.9,
      followers: '420k',
      chatResponse: '98%'
    }
  },
  {
    id: '50',
    name: 'L\'Oréal Paris Revitalift 1.5% Pure Hyaluronic Acid Plumping Serum (30ml)',
    price: 1850,
    originalPrice: 2400,
    category: 'Health & Beauty',
    stock: 80,
    status: 'approved',
    createdAt: '2026-10-03T14:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&q=80'
    ],
    description: 'Dermatologist-validated 1.5% Pure Hyaluronic Acid face serum deeply plumps, hydrates, and visibly reduces fine lines within 1 week of daily application.',
    details: 'Active Ingredient: 1.5% Pure Hyaluronic Acid (0.5% Macro + 1.0% Micro)\nSkin Type: Suitable for all skin types, including sensitive skin\nTexture: Lightweight gel, absorbs instantly without sticky residue\nSafety: Fragrance-Free, Paraben-Free, Non-Comedogenic\nVolume: 30 ml Glass Dropper Bottle',
    reviews: 1450,
    rating: 4.9,
    soldCount: 5600,
    freeShipping: true,
    brand: 'L\'Oréal Paris',
    tags: ['beauty', 'skincare', 'loreal', 'serum', 'hyaluronic'],
    variants: {
      colors: ['Clear Serum'],
      sizes: ['30ml Bottle', '50ml Value Pack']
    },
    seller: {
      name: 'L\'Oréal Paris Official Store',
      rating: 4.9,
      followers: '310k',
      chatResponse: '99%'
    }
  },
  {
    id: '52',
    name: 'LG 1.5 Ton Dual Inverter Energy Saving Smart Air Conditioner',
    price: 74999,
    originalPrice: 85000,
    category: 'Home Appliances',
    stock: 12,
    status: 'approved',
    createdAt: '2026-10-04T15:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1588854337236-6889d631faa8?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1588854337236-6889d631faa8?auto=format&fit=crop&q=80'
    ],
    description: 'LG DUAL Inverter AC cools faster, lasts longer, and runs quieter with up to 70% energy savings. Built-in ThinQ WiFi for smart smartphone voice control and HD dust filter.',
    details: 'Capacity: 1.5 Ton (18,000 BTU/hr)\nCompressor: DUAL Inverter Compressor with 10 Years Warranty\nEnergy Rating: 5-Star Energy Efficiency (Up to 70% electricity savings)\nSmart Control: Built-in WiFi with LG ThinQ App & Google Assistant\nCondenser: 100% Copper with Ocean Black Anti-Corrosion Protection',
    reviews: 320,
    rating: 4.9,
    soldCount: 910,
    freeShipping: true,
    brand: 'LG',
    tags: ['appliances', 'ac', 'lg', 'inverter', 'smart'],
    variants: {
      colors: ['Glossy White with Hidden LED Display'],
      sizes: ['1.5 Ton']
    },
    seller: {
      name: 'LG Electronics Official Bangladesh',
      rating: 4.9,
      followers: '240k',
      chatResponse: '97%'
    }
  },
  {
    id: '53',
    name: 'Apple Watch Ultra 2 GPS + Cellular 49mm Titanium Case',
    price: 94999,
    originalPrice: 105000,
    category: 'Watches & Wearables',
    stock: 16,
    status: 'approved',
    createdAt: '2026-10-05T10:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&q=80'
    ],
    description: 'Rugged aerospace-grade titanium smartwatch engineered for endurance athletes and outdoor explorers. Features 3000-nit Retina display, S9 SiP, and 36-hour battery.',
    details: 'Case: 49mm Aerospace-Grade Titanium\nDisplay: Always-On Retina LTPO OLED (3000 nits)\nWater Resistance: 100m & EN13319 Dive Certified\nSensors: Dual-Frequency GPS, ECG, Blood Oxygen\nBattery: Up to 36 Hours Normal / 72 Hours Low Power',
    reviews: 410,
    rating: 4.9,
    soldCount: 890,
    freeShipping: true,
    brand: 'Apple',
    tags: ['watch', 'smartwatch', 'wearable', 'apple'],
    variants: {
      colors: ['Natural Titanium Orange Loop', 'Midnight Black'],
      sizes: ['49mm Standard']
    },
    seller: {
      name: 'Apple Authorized Premium Reseller',
      rating: 5.0,
      followers: '350k',
      chatResponse: '99%'
    }
  },
  {
    id: '54',
    name: 'Seiko Presage Cocktail Time Automatic Stainless Steel Dress Watch',
    price: 42500,
    originalPrice: 48000,
    category: 'Watches & Wearables',
    stock: 22,
    status: 'approved',
    createdAt: '2026-10-05T14:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?auto=format&fit=crop&q=80'
    ],
    description: 'Japanese automatic mechanical wristwatch featuring a sunburst dial inspired by classic cocktail lounges, exhibition caseback, and 41-hour power reserve.',
    details: 'Movement: Seiko Caliber 4R35 Automatic\nCase Diameter: 40.5mm Stainless Steel\nCrystal: Box-Shaped Hardlex\nWater Resistance: 50m / 5 Bar\nStrap: Polished Multi-Link Stainless Steel',
    reviews: 275,
    rating: 4.8,
    soldCount: 540,
    freeShipping: true,
    brand: 'Seiko',
    tags: ['watch', 'automatic', 'seiko', 'luxury'],
    variants: {
      colors: ['Ice Blue Sunburst', 'Midnight Espresso'],
      sizes: ['40.5mm']
    },
    seller: {
      name: 'TimeKeepers Official',
      rating: 4.9,
      followers: '78k',
      chatResponse: '96%'
    }
  },
  {
    id: '55',
    name: 'Sony Alpha a7 IV Full-Frame Mirrorless Camera with 28-70mm Kit Lens',
    price: 268000,
    originalPrice: 289000,
    category: 'Cameras & Photography',
    stock: 9,
    status: 'approved',
    createdAt: '2026-10-06T09:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&q=80'
    ],
    description: '33MP Exmor R full-frame CMOS sensor paired with BIONZ XR processing for cinema-grade 4K 60p 10-bit 4:2:2 video and real-time Eye AF.',
    details: 'Sensor: 33MP Full-Frame Exmor R CMOS\nVideo: 4K 60p 10-bit 4:2:2 S-Cinetone\nAutofocus: 759-point Hybrid Phase-Detection\nStabilization: 5-Axis In-Body Optical Stabilization\nLens Included: FE 28-70mm F3.5-5.6 OSS',
    reviews: 310,
    rating: 5.0,
    soldCount: 410,
    freeShipping: true,
    brand: 'Sony',
    tags: ['camera', 'mirrorless', 'sony', 'photography'],
    variants: {
      colors: ['Matte Black Body + 28-70mm'],
      sizes: ['Kit Bundle']
    },
    seller: {
      name: 'Sony Official Imaging Store',
      rating: 4.9,
      followers: '195k',
      chatResponse: '98%'
    }
  },
  {
    id: '56',
    name: 'DJI Mini 4 Pro 4K HDR Folding Camera Drone with RC 2 Screen Controller',
    price: 112000,
    originalPrice: 124000,
    category: 'Cameras & Photography',
    stock: 14,
    status: 'approved',
    createdAt: '2026-10-06T12:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1508614589041-895b88991e3e?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1508614589041-895b88991e3e?auto=format&fit=crop&q=80'
    ],
    description: 'Sub-249g foldable aerial camera featuring omnidirectional obstacle sensing, True Vertical 4K/60fps HDR shooting, and 20km O4 HD video transmission.',
    details: 'Weight: Under 249g Ultra-Light Folding\nCamera: 1/1.3" CMOS f/1.7 4K/60fps HDR\nFlight Time: 34 Minutes Intelligent Flight Battery\nSensing: Omnidirectional ActiveTrack 360°\nController: Built-in 5.5" FHD DJI RC 2 Display',
    reviews: 240,
    rating: 4.9,
    soldCount: 520,
    freeShipping: true,
    brand: 'DJI',
    tags: ['drone', 'camera', 'dji', '4k'],
    variants: {
      colors: ['Light Grey'],
      sizes: ['Standard RC 2 Kit']
    },
    seller: {
      name: 'DJI Official Store BD',
      rating: 4.9,
      followers: '140k',
      chatResponse: '97%'
    }
  },
  {
    id: '57',
    name: 'Sony PlayStation 5 Slim Console (1TB SSD Disc Edition) + DualSense',
    price: 68500,
    originalPrice: 74000,
    category: 'Gaming & Consoles',
    stock: 20,
    status: 'approved',
    createdAt: '2026-10-07T10:30:00.000Z',
    image: 'https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?auto=format&fit=crop&q=80'
    ],
    description: 'Next-gen 4K 120Hz ray-traced console gaming in a sleeker PS5 Slim chassis with 1TB ultra-high-speed SSD and DualSense haptic wireless controller.',
    details: 'Storage: 1TB Custom NVMe SSD\nOutput: Up to 4K 120Hz / 8K Support with HDR\nOptical Drive: Ultra HD Blu-ray Disc Drive\nAudio: Tempest 3D AudioTech\nIncludes: 1x DualSense Wireless Controller & HDMI 2.1 Cable',
    reviews: 760,
    rating: 4.9,
    soldCount: 1950,
    freeShipping: true,
    brand: 'Sony PlayStation',
    tags: ['gaming', 'ps5', 'console', 'sony'],
    variants: {
      colors: ['Glacier White Slim'],
      sizes: ['1TB Disc Edition']
    },
    seller: {
      name: 'PlayZone Official Gaming',
      rating: 4.9,
      followers: '210k',
      chatResponse: '98%'
    }
  },
  {
    id: '58',
    name: 'Keychron K2 Pro QMK/VIA Wireless Mechanical Gaming Keyboard (Hot-Swappable)',
    price: 11800,
    originalPrice: 13500,
    category: 'Gaming & Consoles',
    stock: 42,
    status: 'approved',
    createdAt: '2026-10-07T15:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&q=80'
    ],
    description: '75% compact custom wireless mechanical keyboard with double-shot PBT keycaps, sound-absorbing foam, RGB backlight, and Mac/Windows support.',
    details: 'Layout: 75% Compact (84 Keys)\nSwitches: Hot-swappable Tactile / Linear Switches\nKeycaps: OSA Profile Double-Shot PBT\nConnectivity: Bluetooth 5.1 (3 Devices) + USB-C Wired\nBattery: 4000mAh Long-Lasting Li-Polymer',
    reviews: 390,
    rating: 4.8,
    soldCount: 1120,
    freeShipping: true,
    brand: 'Keychron',
    tags: ['gaming', 'keyboard', 'mechanical', 'wireless'],
    variants: {
      colors: ['Carbon Black Aluminum RGB'],
      sizes: ['Red Switch', 'Brown Switch']
    },
    seller: {
      name: 'PlayZone Official Gaming',
      rating: 4.9,
      followers: '210k',
      chatResponse: '98%'
    }
  },
  {
    id: '59',
    name: 'Anker Prime 100W GaN 3-Port Fast Wall Charger with Foldable Plug',
    price: 6490,
    originalPrice: 7800,
    category: 'Electronic Accessories',
    stock: 65,
    status: 'approved',
    createdAt: '2026-10-08T09:30:00.000Z',
    image: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&q=80'
    ],
    description: 'Ultra-compact 100W Gallium Nitride PD charger powers MacBooks, iPhones, and tablets simultaneously with ActiveShield 2.0 thermal protection.',
    details: 'Total Output: 100W Max Power Delivery\nPorts: 2x USB-C PD 3.0 + 1x USB-A Fast Charge\nTechnology: GaN II Compact Architecture\nSafety: ActiveShield 2.0 Real-Time Temp Monitoring\nCompatibility: Laptops, Smartphones, Steam Deck, Tablets',
    reviews: 520,
    rating: 4.9,
    soldCount: 2300,
    freeShipping: true,
    brand: 'Anker',
    tags: ['charger', 'gan', 'usb-c', 'accessories'],
    variants: {
      colors: ['Space Grey Metallic'],
      sizes: ['100W 3-Port']
    },
    seller: {
      name: 'Anker Authorized Store BD',
      rating: 4.9,
      followers: '165k',
      chatResponse: '98%'
    }
  },
  {
    id: '60',
    name: 'Samsung T7 Shield 1TB Portable Rugged NVMe SSD (IP65 Water & Drop Proof)',
    price: 13900,
    originalPrice: 15800,
    category: 'Electronic Accessories',
    stock: 38,
    status: 'approved',
    createdAt: '2026-10-08T13:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&q=80'
    ],
    description: 'External solid state drive delivering up to 1,050 MB/s read/write speeds over USB 3.2 Gen 2 inside a rubberized IP65 dust/water-resistant enclosure.',
    details: 'Capacity: 1TB NVMe Flash\nTransfer Speed: Up to 1,050 MB/s Read / 1,000 MB/s Write\nDurability: IP65 Rated + 3-Meter Drop Resistant\nSecurity: AES 256-Bit Hardware Encryption\nIncludes: USB-C to C & USB-C to A Cables',
    reviews: 440,
    rating: 4.9,
    soldCount: 1480,
    freeShipping: true,
    brand: 'Samsung',
    tags: ['ssd', 'storage', 'usb-c', 'accessories'],
    variants: {
      colors: ['Stealth Black', 'Navy Blue'],
      sizes: ['1TB', '2TB']
    },
    seller: {
      name: 'Smart Gadget Hub',
      rating: 4.7,
      followers: '34k',
      chatResponse: '96%'
    }
  },
  {
    id: '61',
    name: 'Peak Design Everyday Tech & Laptop Travel Backpack (20L Weatherproof)',
    price: 8900,
    originalPrice: 11200,
    category: 'Bags & Luggage',
    stock: 28,
    status: 'approved',
    createdAt: '2026-10-09T10:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1581605405669-fcdf81165afa?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1581605405669-fcdf81165afa?auto=format&fit=crop&q=80'
    ],
    description: 'Modular commuter backpack crafted from 400D recycled weatherproof nylon canvas with suspended 16-inch laptop sleeve and quick dual side access.',
    details: 'Volume: 20 Liters Expandable\nShell: 100% Recycled 400D Weatherproof Canvas\nLaptop Sleeve: Padded 16" MacBook + Tablet Pocket\nZippers: Weather-sealed UltraZip Hardware\nStraps: Luggage Pass-Through & Magnetic Sternum Strap',
    reviews: 315,
    rating: 4.8,
    soldCount: 840,
    freeShipping: true,
    brand: 'Peak Design',
    tags: ['backpack', 'bag', 'laptop bag', 'travel'],
    variants: {
      colors: ['Charcoal Ash', 'Midnight Black'],
      sizes: ['20L Everyday']
    },
    seller: {
      name: 'LeatherCraft & Travel',
      rating: 4.8,
      followers: '52k',
      chatResponse: '95%'
    }
  },
  {
    id: '62',
    name: 'AeroLite Hard-Shell Polycarbonate Cabin Spinner Suitcase (20" TSA Lock)',
    price: 7450,
    originalPrice: 9500,
    category: 'Bags & Luggage',
    stock: 24,
    status: 'approved',
    createdAt: '2026-10-09T14:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1565026057447-bc90a3dceb87?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1565026057447-bc90a3dceb87?auto=format&fit=crop&q=80'
    ],
    description: 'Featherweight German Makrolon polycarbonate carry-on suitcase with whisper-quiet 360° Hinomoto spinner wheels and flush-mounted TSA combination lock.',
    details: 'Size: 20-Inch Cabin Approved (55 x 38 x 23 cm)\nShell: Scratch-Resistant 100% Polycarbonate\nWheels: 4x Dual 360° Silent Hinomoto Spinners\nSecurity: Built-in TSA Approved 3-Digit Lock\nInterior: Dual Zippered Compression Dividers',
    reviews: 210,
    rating: 4.7,
    soldCount: 620,
    freeShipping: true,
    brand: 'AeroLite Travel',
    tags: ['luggage', 'suitcase', 'travel', 'cabin'],
    variants: {
      colors: ['Matte Obsidian', 'Champagne Sand'],
      sizes: ['20" Carry-On', '24" Check-In']
    },
    seller: {
      name: 'LeatherCraft & Travel',
      rating: 4.8,
      followers: '52k',
      chatResponse: '95%'
    }
  },
  {
    id: '63',
    name: 'Nike Air Max 270 React Breathable Running & Lifestyle Sneakers',
    price: 9800,
    originalPrice: 12500,
    category: 'Footwear & Shoes',
    stock: 48,
    status: 'approved',
    createdAt: '2026-10-10T10:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=80'
    ],
    description: 'Engineered with Nike’s tallest Max Air heel unit paired with soft, springy React foam midsole for effortless all-day walking and urban running.',
    details: 'Upper: Seamless Breathable Engineered Mesh\nCushioning: 270-Degree Max Air Heel + React Foam\nOutsole: High-Traction Rubber Tread\nWeight: Lightweight 305g\nFit: True-to-size Athletic Comfort',
    reviews: 890,
    rating: 4.9,
    soldCount: 2850,
    freeShipping: true,
    brand: 'Nike',
    tags: ['shoes', 'sneakers', 'nike', 'running'],
    variants: {
      colors: ['Crimson Red/White', 'Triple Black'],
      sizes: ['40', '41', '42', '43', '44']
    },
    seller: {
      name: 'Nike Flagship Store',
      rating: 4.9,
      followers: '420k',
      chatResponse: '98%'
    }
  },
  {
    id: '64',
    name: 'Clarks Craftmaster Handcrafted Full-Grain Leather Oxford Formal Shoes',
    price: 6950,
    originalPrice: 8800,
    category: 'Footwear & Shoes',
    stock: 32,
    status: 'approved',
    createdAt: '2026-10-10T14:30:00.000Z',
    image: 'https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&q=80'
    ],
    description: 'Timeless cap-toe Oxford dress shoes crafted from burnished full-grain calfskin leather with cushioned OrthoLite footbeds for executive comfort.',
    details: 'Upper: 100% Full-Grain Burnished Calfskin Leather\nInsole: Breathable OrthoLite Cushioning\nSole: Blake-Stitched Flexible Rubberized Leather\nOccasion: Corporate, Weddings, Black-Tie\nIncludes: Dust Bags & Extra Waxed Laces',
    reviews: 340,
    rating: 4.8,
    soldCount: 910,
    freeShipping: true,
    brand: 'Clarks',
    tags: ['shoes', 'formal', 'leather', 'oxford'],
    variants: {
      colors: ['Mahogany Brown', 'Classic Black'],
      sizes: ['40', '41', '42', '43', '44']
    },
    seller: {
      name: 'Digital Shop Official Store',
      rating: 4.9,
      followers: '124k',
      chatResponse: '98%'
    }
  },
  {
    id: '65',
    name: 'Moleskine Classic Hardcover Ruled A5 Executive Notebook + Metal Pen Set',
    price: 1650,
    originalPrice: 2150,
    category: 'Books & Stationery',
    stock: 90,
    status: 'approved',
    createdAt: '2026-10-11T09:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1544716278-e513176f20b5?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1544716278-e513176f20b5?auto=format&fit=crop&q=80'
    ],
    description: 'Iconic thread-bound A5 notebook with 240 acid-free ivory pages, expandable back pocket, elastic closure band, and precision brass rollerball pen.',
    details: 'Size: A5 Medium (13 x 21 cm)\nPages: 240 Acid-Free 100gsm Ivory Paper\nCover: Rounded-Corner Hardcover with Ribbon Bookmark\nExtras: Matte Black Brass Rollerball Pen\nIdeal For: Journaling, Sketching, Executive Notes',
    reviews: 470,
    rating: 4.9,
    soldCount: 1680,
    freeShipping: true,
    brand: 'Moleskine',
    tags: ['stationery', 'notebook', 'pen', 'books'],
    variants: {
      colors: ['Obsidian Black', 'Sapphire Blue'],
      sizes: ['A5 Hardcover Set']
    },
    seller: {
      name: 'Paper & Ink Bookstore',
      rating: 4.9,
      followers: '49k',
      chatResponse: '97%'
    }
  },
  {
    id: '66',
    name: 'Atomic Habits & Deep Work Bestselling Hardcover Mastery Bundle (2 Books)',
    price: 1190,
    originalPrice: 1600,
    category: 'Books & Stationery',
    stock: 75,
    status: 'approved',
    createdAt: '2026-10-11T12:30:00.000Z',
    image: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&q=80'
    ],
    description: 'Two globally acclaimed productivity and self-improvement classics by James Clear and Cal Newport in crisp collector print editions.',
    details: 'Titles: Atomic Habits + Deep Work\nFormat: High-Quality Matte Print Edition\nLanguage: English (Unabridged Original Text)\nPages: 320 + 296 Pages\nBonus: 2 Magnetic Quotes Bookmarks Included',
    reviews: 820,
    rating: 4.9,
    soldCount: 3400,
    freeShipping: true,
    brand: 'Penguin Random House',
    tags: ['books', 'bestseller', 'reading', 'productivity'],
    variants: {
      colors: ['Collector 2-Book Bundle'],
      sizes: ['Standard Print']
    },
    seller: {
      name: 'Paper & Ink Bookstore',
      rating: 4.9,
      followers: '49k',
      chatResponse: '97%'
    }
  },
  {
    id: '67',
    name: 'LEGO Technic Super Sports Car 1:14 Scale Building Block Set (1,120 Pieces)',
    price: 5890,
    originalPrice: 7200,
    category: 'Toys & Kids',
    stock: 30,
    status: 'approved',
    createdAt: '2026-10-12T10:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1587654780291-39c9404d746b?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1587654780291-39c9404d746b?auto=format&fit=crop&q=80'
    ],
    description: 'Detailed STEM mechanical building kit featuring working V8 moving pistons, functional steering gear, butterfly doors, and independent suspension.',
    details: 'Piece Count: 1,120 Precision Interlocking Blocks\nFeatures: Working Steering, Moving Pistons, Opening Scissor Doors\nAge Group: 8+ Years & Adult Collectors\nMaterial: Safe Non-Toxic BPA-Free ABS Plastic\nManual: Full-Color Step-by-Step Illustrated Guide',
    reviews: 360,
    rating: 4.9,
    soldCount: 1050,
    freeShipping: true,
    brand: 'LEGO',
    tags: ['toys', 'lego', 'kids', 'stem'],
    variants: {
      colors: ['Racing Orange/Black'],
      sizes: ['1,120 Pieces']
    },
    seller: {
      name: 'WonderKids Toy Emporium',
      rating: 4.8,
      followers: '64k',
      chatResponse: '97%'
    }
  },
  {
    id: '68',
    name: 'Montessori Wooden Rainbow & Magnetic Geometry STEM Learning Set',
    price: 1450,
    originalPrice: 1950,
    category: 'Toys & Kids',
    stock: 55,
    status: 'approved',
    createdAt: '2026-10-12T15:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?auto=format&fit=crop&q=80'
    ],
    description: 'Smooth natural beechwood educational puzzle and magnetic building blocks painted with child-safe water-based colors to spark spatial creativity.',
    details: 'Material: Smooth Polished Natural Beechwood\nFinish: Non-Toxic Water-Based Child-Safe Paint\nSkill Focus: Fine Motor Skills, Color Recognition, Geometry\nAge Recommendation: 3 to 8 Years\nIncludes: Canvas Storage Bag',
    reviews: 285,
    rating: 4.8,
    soldCount: 890,
    freeShipping: true,
    brand: 'TinyMinds Montessori',
    tags: ['toys', 'kids', 'montessori', 'wooden'],
    variants: {
      colors: ['Natural Pastel Rainbow'],
      sizes: ['48-Piece Set']
    },
    seller: {
      name: 'WonderKids Toy Emporium',
      rating: 4.8,
      followers: '64k',
      chatResponse: '97%'
    }
  },
  {
    id: '69',
    name: 'PetSafe Smart Automatic Timed Dry Food Dispenser for Cats & Dogs (4L)',
    price: 4950,
    originalPrice: 6200,
    category: 'Pet Supplies',
    stock: 26,
    status: 'approved',
    createdAt: '2026-10-13T11:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?auto=format&fit=crop&q=80'
    ],
    description: 'Programmable 4-liter pet feeder schedules up to 6 portion-controlled meals daily with desiccant freshness seal, stainless bowl, and backup battery.',
    details: 'Capacity: 4 Liters Dry Kibble Hopper\nSchedule: Up to 6 Automated Meals Per Day\nBowl: Food-Grade 304 Stainless Steel Tray\nPower: USB Adapter + Backup D-Cell Battery Support\nVoice Call: 10-Second Custom Mealtime Voice Recording',
    reviews: 295,
    rating: 4.8,
    soldCount: 740,
    freeShipping: true,
    brand: 'PetSafe Care',
    tags: ['pet', 'cat', 'dog', 'feeder'],
    variants: {
      colors: ['Pearl White & Stainless'],
      sizes: ['4L Smart Feeder']
    },
    seller: {
      name: 'Paws & Claws Pet Hub',
      rating: 4.9,
      followers: '38k',
      chatResponse: '96%'
    }
  },
  {
    id: '70',
    name: 'CozyPaws Orthopedic Plush Donut Calming Pet Bed with Washable Cover',
    price: 1890,
    originalPrice: 2500,
    category: 'Pet Supplies',
    stock: 44,
    status: 'approved',
    createdAt: '2026-10-13T16:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?auto=format&fit=crop&q=80'
    ],
    description: 'Ultra-soft raised-rim calming pet bed filled with high-loft recycled PP cotton for joint relief and cozy winter naps for cats and small-to-medium dogs.',
    details: 'Fabric: Luxury Long-Pile Faux Fur Plush\nBase: Waterproof Non-Slip Dotted Oxford Bottom\nDiameter: 70cm Outer Cushion (Supports up to 15kg pets)\nCleaning: Zippered Removable Machine-Washable Cover',
    reviews: 410,
    rating: 4.9,
    soldCount: 1320,
    freeShipping: true,
    brand: 'CozyPaws',
    tags: ['pet', 'bed', 'cat', 'dog'],
    variants: {
      colors: ['Warm Taupe', 'Frost Grey'],
      sizes: ['Medium 70cm', 'Large 90cm']
    },
    seller: {
      name: 'Paws & Claws Pet Hub',
      rating: 4.9,
      followers: '38k',
      chatResponse: '96%'
    }
  }
];

export const DEFAULT_PRODUCTS: ProductItem[] = [
  {
    id: '1',
    name: 'Digital Shop Premium Comfort Fit Solid Crew Neck T-Shirt for Men',
    price: 5635,
    originalPrice: 11385,
    category: 'Fashions',
    stock: 120,
    status: 'approved',
    createdAt: '2026-09-08T10:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&q=80'
    ],
    description: 'A premium quality crew neck t-shirt made from 100% pure cotton. Perfect for daily wear and layering.',
    details: 'Material: 100% Organic Cotton\nFit: Slim Fit\nNeck: Crew Neck\nSleeve: Short Sleeve\nCare: Machine Wash cold',
    reviews: 1240,
    rating: 4.8,
    soldCount: 5400,
    freeShipping: true,
    brand: 'Digital Shop Originals',
    variants: {
      colors: ['Charcoal Black', 'Heather Grey', 'Navy Blue', 'Pure White'],
      sizes: ['S', 'M', 'L', 'XL', 'XXL']
    },
    seller: {
      name: 'Digital Shop Official Store',
      rating: 4.9,
      followers: '124k',
      chatResponse: '98%'
    }
  },
  {
    id: '2',
    name: 'Casual Streetwear Over-sized Graphic Print Hoodie - Winter Collection',
    price: 10235,
    originalPrice: 18285,
    category: 'Fashions',
    stock: 65,
    status: 'approved',
    isSponsored: true,
    adBudget: 1000,
    adStatus: 'active',
    adImpressions: 148,
    adClicks: 12,
    createdAt: '2026-09-07T14:30:00.000Z',
    image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1578932750294-f5df3b2346c1?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1509967419530-da38b4704bc6?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&q=80'
    ],
    description: 'Stay warm and stylish with our oversized hoodie. Featuring high-quality graphic print and fleece lining.',
    details: 'Material: Heavyweight Fleece\nFit: Oversized Streetwear\nStyle: Urban Graphic\nElasticated cuffs and hem\nCare: Machine wash cold, tumble dry low',
    reviews: 850,
    rating: 4.7,
    soldCount: 1200,
    brand: 'Urban Trends',
    variants: {
      colors: ['Onyx Black', 'Stone Grey', 'Forest Green', 'Sand Beige'],
      sizes: ['M', 'L', 'XL', 'XXL']
    },
    seller: {
      name: 'Urban Trends',
      rating: 4.7,
      followers: '45k',
      chatResponse: '95%'
    }
  },
  {
    id: '3',
    name: 'Women High-Waist Slim Fit Denim Jeans - Classic Blue',
    price: 8625,
    originalPrice: 14375,
    category: 'Fashions',
    stock: 85,
    status: 'pending',
    createdAt: '2026-09-09T09:15:00.000Z',
    image: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1582418702059-97ebafb35d09?auto=format&fit=crop&q=80'
    ],
    description: 'Premium stretch denim for the perfect fit. Our high-waist jeans are designed to flatter every silhouette.',
    details: 'Material: 98% Cotton, 2% Elastane\nRise: High Waist\nStretch: Medium Stretch\nFive-pocket styling\nCare: Machine wash inside out',
    reviews: 2100,
    rating: 4.9,
    soldCount: 8900,
    freeShipping: true,
    brand: 'Denim Co.',
    variants: {
      colors: ['Classic Blue', 'Vintage Indigo', 'Faded Charcoal'],
      sizes: ['28', '30', '32', '34']
    },
    seller: {
      name: 'Denim Co.',
      rating: 4.8,
      followers: '320k',
      chatResponse: '99%'
    }
  },
  {
    id: '4',
    name: 'Modern Minimalist Leather Watch with Mesh Strap - Unisex',
    price: 13800,
    originalPrice: 22885,
    category: 'Fashions',
    stock: 40,
    status: 'approved',
    createdAt: '2026-09-06T11:20:00.000Z',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1533139502658-0198f920d8e8?auto=format&fit=crop&q=80'
    ],
    description: 'A timeless accessory for every occasion. This minimalist watch features a scratch-resistant glass and premium mesh strap.',
    details: 'Movement: Japanese Quartz Precision\nCase Material: Stainless Steel\nStrap: Stainless Steel Mesh / Genuine Leather\nWater Resistance: 3ATM / 30m',
    reviews: 560,
    rating: 4.6,
    soldCount: 450,
    brand: 'TimeKeepers',
    variants: {
      colors: ['Rose Gold', 'Midnight Silver', 'Matte Black'],
      sizes: ['Standard 40mm']
    },
    seller: {
      name: 'TimeKeepers',
      rating: 4.5,
      followers: '12k',
      chatResponse: '88%'
    }
  },
  {
    id: '5',
    name: 'Summer Breeze Floral Print Maxi Dress for Women',
    price: 7475,
    originalPrice: 12650,
    category: 'Fashions',
    stock: 95,
    status: 'pending',
    createdAt: '2026-09-08T16:45:00.000Z',
    image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&q=80'
    ],
    description: 'Lightweight and breathable fabric perfect for summer outings. Elegant floral print with adjustable waist tie.',
    details: 'Material: Rayon Blend Breathable\nLength: Maxi\nSleeve: Sleeveless\nFully lined for comfort',
    reviews: 1400,
    rating: 4.8,
    soldCount: 3200,
    freeShipping: true,
    brand: 'Digital Shop Official Store',
    variants: {
      colors: ['Pastel Floral', 'Blush Coral', 'Sky Azure'],
      sizes: ['S', 'M', 'L', 'XL']
    },
    seller: {
      name: 'Digital Shop Official Store',
      rating: 4.9,
      followers: '124k',
      chatResponse: '98%'
    }
  },
  {
    id: '6',
    name: 'Vintage Style Leather Messenger Bag - Dark Brown',
    price: 17250,
    originalPrice: 32200,
    category: 'Fashions',
    stock: 35,
    status: 'approved',
    createdAt: '2026-09-05T08:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1553062407-98eeb94c6a62?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1622560480605-d83c853bc5c3?auto=format&fit=crop&q=80'
    ],
    description: 'Handcrafted from premium full-grain leather. This messenger bag develops a unique patina over time.',
    details: 'Material: Full-grain Hide Leather\nDimensions: 15" x 11" x 3"\nCompartments: Padded Laptop Sleeve + 3 Pockets\nHardware: Antique Brass Finish',
    reviews: 340,
    rating: 4.5,
    soldCount: 150,
    brand: 'LeatherCraft',
    variants: {
      colors: ['Dark Cognac', 'Espresso Brown', 'Obsidian Black'],
      sizes: ['15-inch Laptop Fit']
    },
    seller: {
      name: 'LeatherCraft',
      rating: 4.6,
      followers: '8k',
      chatResponse: '92%'
    }
  },
  {
    id: '7',
    name: 'Digital Shop Premium Pure Cotton Summer Face Mask & Bandana Band',
    price: 5635,
    originalPrice: 11385,
    category: 'Fashions',
    stock: 180,
    status: 'pending',
    createdAt: '2026-09-10T12:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&q=80'
    ],
    description: 'A versatile, breathable headband and face bandana made from pure organic cotton to shield you in warm conditions.',
    details: 'Material: 100% Organic Cotton\nStretchable: Multi-directional Stretch\nFit: Unisex Comfort Fit\nCare: Washable & Reusable',
    reviews: 420,
    rating: 4.9,
    soldCount: 1800,
    freeShipping: true,
    brand: 'Digital Shop Official Store',
    variants: {
      colors: ['Stealth Black', 'Navy Blue', 'Olive Green'],
      sizes: ['Universal Stretch']
    },
    seller: {
      name: 'Digital Shop Official Store',
      rating: 4.9,
      followers: '124k',
      chatResponse: '98%'
    }
  },
  {
    id: '8',
    name: 'Classic Unisex Winter Knit Beanie Hat - Heat Retention Tech',
    price: 7475,
    originalPrice: 13800,
    category: 'Fashions',
    stock: 110,
    status: 'pending',
    createdAt: '2026-09-10T15:30:00.000Z',
    image: 'https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&q=80'
    ],
    description: 'Ultra-warm knitted casual beanie hat, providing thermal defense and dynamic style pairing for winter.',
    details: 'Material: Hypoallergenic Thermal Acrylic Yarn\nSize: Flexible One Size\nFit: Snug Thermal Comfort\nWash: Hand wash cold',
    reviews: 310,
    rating: 4.8,
    soldCount: 950,
    brand: 'Urban Trends',
    variants: {
      colors: ['Heather Charcoal', 'Deep Mustard', 'Burgundy Wine'],
      sizes: ['Free Size']
    },
    seller: {
      name: 'Urban Trends',
      rating: 4.7,
      followers: '45k',
      chatResponse: '95%'
    }
  },
  {
    id: '9',
    name: 'Minimalist Ultra-Thin Aluminum Cardholder & Wallet - RFID Shielded',
    price: 9775,
    originalPrice: 17250,
    category: 'Fashions',
    stock: 75,
    status: 'rejected',
    rejectionReason: 'Image clarity does not meet platform standards. Please upload high-resolution product photography with a clear solid background.',
    createdAt: '2026-09-09T18:00:00.000Z',
    image: 'https://images.unsplash.com/photo-1627124762836-0d8dbdc759c3?auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1627124762836-0d8dbdc759c3?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&q=80'
    ],
    description: 'Secure, lightweight aluminum card sleeve with RFID block feature to keep digital cards safe.',
    details: 'Material: Aerospace-Grade Aluminum Alloy\nCapacity: Holds up to 7 Cards + Cash Clip\nWeight: 45g Ultra-light\nRFID Blocking: Yes (13.56 MHz frequency)',
    reviews: 180,
    rating: 4.6,
    soldCount: 340,
    freeShipping: true,
    brand: 'Smart Gadget Hub',
    variants: {
      colors: ['Gunmetal Grey', 'Carbon Matte', 'Royal Navy'],
      sizes: ['Slim Pocket Fit']
    },
    seller: {
      name: 'Smart Gadget Hub',
      rating: 4.5,
      followers: '21k',
      chatResponse: '90%'
    }
  },
  ...ADDITIONAL_20_PRODUCTS
];
