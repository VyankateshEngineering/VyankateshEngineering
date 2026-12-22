export interface SiteSettings {
  companyName: string;
  contactEmail: string;
  address: string;
  mapEmbedUrl: string;
  globalSeoDesc: string;
  socialLinks: {
    linkedin?: string;
    facebook?: string;
    twitter?: string;
  };
}

export const settings: SiteSettings = {
  companyName: "Vyankatesh Engineering",
  contactEmail: "sales.vyankateshengg@gmail.com",
  address: "C-Sector, Near More Chowk,\nWaluj MIDC, Chhatrapati Sambhajinagar,\nMaharashtra – 431136, India.",
  mapEmbedUrl: "https://maps.google.com/maps?q=19.837878,75.246699&z=15&output=embed",
  globalSeoDesc: "Precision DIN 1.2344 H-13 core pins, jet cool pins, HPDC/GDC/LPDC dies, inserts, and shot sleeves manufactured in-house across India.",
  socialLinks: {
    linkedin: "https://linkedin.com/company/vyankatesh-engineering",
  }
};

