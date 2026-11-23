import { DEFAULT_PRODUCTS, ProductItem } from "./catalog.js";

export { DEFAULT_PRODUCTS };
export type { ProductItem };

export interface CouponItem {
  id: string;
  code: string;
  discountType: "percentage" | "fixed";
  discount: number;
  minSpend?: number;
  maxDiscount?: number;
  usageLimit?: number;
  perCustomerLimit?: number;
  usage?: number;
  validFrom?: string;
  validUntil?: string;
  status: "active" | "disabled" | "expired" | "scheduled";
  isSecret?: boolean;
  applicableTo?: string;
  applicableCategories?: string[];
  applicableProductIds?: string[];
  totalDiscountGiven?: number;
  createdAt?: string;
  updatedAt?: string;
}

export const DEFAULT_COUPONS: CouponItem[] = [
  {
    id: "WELCOME50",
    code: "WELCOME50",
    discountType: "fixed",
    discount: 50,
    minSpend: 500,
    usageLimit: 500,
    perCustomerLimit: 1,
    usage: 142,
    validFrom: "2026-01-01",
    validUntil: "2027-12-31",
    status: "active",
    applicableTo: "all",
    totalDiscountGiven: 7100,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-02-15T12:00:00Z"
  },
  {
    id: "LUXURY10",
    code: "LUXURY10",
    discountType: "percentage",
    discount: 10,
    minSpend: 1000,
    maxDiscount: 500,
    usageLimit: 300,
    perCustomerLimit: 1,
    usage: 89,
    validFrom: "2026-01-15",
    validUntil: "2027-12-31",
    status: "active",
    applicableTo: "all",
    totalDiscountGiven: 22450,
    createdAt: "2026-01-15T00:00:00Z",
    updatedAt: "2026-03-01T10:00:00Z"
  },
  {
    id: "SAVE150",
    code: "SAVE150",
    discountType: "fixed",
    discount: 150,
    minSpend: 1200,
    usageLimit: 500,
    perCustomerLimit: 1,
    usage: 24,
    validFrom: "2026-01-01",
    validUntil: "2027-12-31",
    status: "active",
    applicableTo: "all",
    totalDiscountGiven: 3600,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-03-01T10:00:00Z"
  },
  {
    id: "SAVE200",
    code: "SAVE200",
    discountType: "fixed",
    discount: 200,
    minSpend: 2000,
    usageLimit: 100,
    perCustomerLimit: 1,
    usage: 47,
    validFrom: "2026-02-01",
    validUntil: "2027-12-31",
    status: "active",
    applicableTo: "all",
    totalDiscountGiven: 9400,
    createdAt: "2026-02-01T00:00:00Z",
    updatedAt: "2026-02-28T18:00:00Z"
  },
  {
    id: "EID2026",
    code: "EID2026",
    discountType: "percentage",
    discount: 15,
    minSpend: 1500,
    maxDiscount: 800,
    usageLimit: 250,
    perCustomerLimit: 1,
    usage: 12,
    validFrom: "2026-03-10",
    validUntil: "2027-12-31",
    status: "active",
    applicableTo: "all",
    totalDiscountGiven: 3600,
    createdAt: "2026-03-05T00:00:00Z",
    updatedAt: "2026-03-10T08:00:00Z"
  },
  {
    id: "FLASH25",
    code: "FLASH25",
    discountType: "percentage",
    discount: 25,
    minSpend: 3000,
    maxDiscount: 1000,
    usageLimit: 50,
    perCustomerLimit: 1,
    usage: 50,
    validFrom: "2026-02-10",
    validUntil: "2026-02-12",
    status: "expired",
    applicableTo: "all",
    totalDiscountGiven: 28500
  }
];

export const DEFAULT_CATEGORIES = [
  "All",
  "Smartphones & Mobiles",
  "Laptops & Computers",
  "Headphones & Audio",
  "Fashions",
  "Health & Beauty",
  "Home & Lifestyle",
  "Home Appliances",
  "Sports & Outdoors",
  "Groceries",
  "Automotive",
  "Watches & Wearables",
  "Cameras & Photography",
  "Gaming & Consoles",
  "Electronic Accessories",
  "Bags & Luggage",
  "Footwear & Shoes",
  "Books & Stationery",
  "Toys & Kids",
  "Pet Supplies"
];

export const DEFAULT_SITE_CONFIG = {
  siteName: "Digital Shop T.M",
  siteTagline: "Digital Shop T.M — Your Trusted Digital Marketplace",
  siteLogo: "",
  currencySymbol: "৳",
  currencyCode: "BDT",
  hotlinePhone: "+880 9612-880000",
  whatsappNumber: "+880 1885-195658",
  supportEmail: "support@digitalshop.com.bd",
  officeAddress: "Suite 6B, Navana Tower, 45 Gulshan Avenue, Gulshan 1, Dhaka-1212, Bangladesh",
  operatingHours: "Daily 9:00 AM - 11:00 PM (BST)",
  deliveryFeeDhaka: 60,
  deliveryFeeSubDhaka: 100,
  deliveryFeeOutside: 120,
  freeShippingThreshold: 1500,
  deliveryDaysDhaka: "1 - 2 Days",
  deliveryDaysSubDhaka: "2 - 3 Days",
  deliveryDaysOutside: "2 - 4 Days",
  enableCOD: true,
  enableBkashNagad: true,
  enableCard: true,
  codHandlingFee: 0,
  lowStockThreshold: 5,
  bkashNumber: "01700-112233",
  nagadNumber: "01700-112233",
  rocketNumber: "01700-112233",
  announcementActive: true,
  announcementText: "🔥 মেগা ডিলস চলছে! ঢাকার মধ্যে ২৪ ঘণ্টায় সুপারফাস্ট ডেলিভারি | কোড: SAVE150",
  announcementBg: "orange",
  refundGuaranteeDays: 7,
  maintenanceMode: false,
  allowNewRegistrations: true,
  showCouponCode: false
};
