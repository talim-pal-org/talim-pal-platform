export const NEPAL: Record<string, Record<string, string[]>> = {
  "Koshi": { "Morang": ["Biratnagar", "Urlabari"], "Sunsari": ["Itahari", "Dharan"], "Jhapa": ["Birtamod", "Damak"] },
  "Madhesh": { "Parsa": ["Birgunj"], "Dhanusha": ["Janakpur"], "Bara": ["Kalaiya", "Simara"] },
  "Bagmati": { "Kathmandu": ["Kathmandu", "Kirtipur"], "Lalitpur": ["Lalitpur", "Godawari"], "Bhaktapur": ["Bhaktapur"], "Chitwan": ["Bharatpur", "Ratnanagar"], "Makwanpur": ["Hetauda"] },
  "Gandaki": { "Kaski": ["Pokhara"], "Tanahun": ["Damauli"], "Syangja": ["Waling"] },
  "Lumbini": { "Rupandehi": ["Butwal", "Bhairahawa"], "Dang": ["Ghorahi", "Tulsipur"], "Banke": ["Nepalgunj"] },
  "Karnali": { "Surkhet": ["Birendranagar"], "Jumla": ["Chandannath"] },
  "Sudurpashchim": { "Kailali": ["Dhangadhi", "Tikapur"], "Kanchanpur": ["Bhimdatta"] },
};
export const EQUIPMENT_TYPES = ["excavator", "backhoe", "crane", "tipper", "loader", "roller", "18_wheeler", "4_wheeler", "2_wheeler", "other"];
export const label = (s: string) => s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
export const npr = (n: number | null | undefined) => (n == null ? "—" : "NPR " + Number(n).toLocaleString("en-IN"));
