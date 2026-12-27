import heroFeastImg from "../assets/images/hero_indian_feast_1798374978511.jpg";
import southIndianImg from "../assets/images/cuisine_south_indian_1798374979304.jpg";
import biryaniImg from "../assets/images/cuisine_biryani_bowl_1798374979302.jpg";
import streetChaatImg from "../assets/images/cuisine_street_chaat_1798374979410.jpg";
import northIndianImg from "../assets/images/cuisine_north_indian_1798376802656.jpg";
import chineseImg from "../assets/images/cuisine_chinese_1798376803247.jpg";
import healthyImg from "../assets/images/cuisine_healthy_1798376802804.jpg";
import dessertsImg from "../assets/images/cuisine_desserts_1798376802690.jpg";
import seafoodImg from "../assets/images/cuisine_seafood_1798376802663.jpg";

export const HERO_IMAGE = heroFeastImg;

export const CUISINE_IMAGES = {
  "South Indian": southIndianImg,
  "Biryani": biryaniImg,
  "Street Food": streetChaatImg,
  "North Indian": northIndianImg,
  "Chinese": chineseImg,
  "Healthy": healthyImg,
  "Desserts": dessertsImg,
  "Seafood": seafoodImg
};

export const CUISINE_SPOTLIGHTS = [
  {
    cuisine: "North Indian",
    caption: "Rich curries, naan & tandoor",
    image: northIndianImg
  },
  {
    cuisine: "Biryani",
    caption: "Saffron pots & regional spices",
    image: biryaniImg
  },
  {
    cuisine: "South Indian",
    caption: "Crisp dosas, idlis & chutneys",
    image: southIndianImg
  },
  {
    cuisine: "Street Food",
    caption: "Artisanal chaat & quick bites",
    image: streetChaatImg
  }
];

export function getCuisineImage(cuisine) {
  if (!cuisine) return heroFeastImg;
  const exact = CUISINE_IMAGES[cuisine];
  if (exact) return exact;
  const lower = String(cuisine).toLowerCase();
  if (lower.includes("south")) return southIndianImg;
  if (lower.includes("biryani")) return biryaniImg;
  if (lower.includes("street") || lower.includes("chaat")) return streetChaatImg;
  if (lower.includes("north") || lower.includes("punjabi") || lower.includes("mughlai")) return northIndianImg;
  if (lower.includes("chinese") || lower.includes("asian") || lower.includes("noodle")) return chineseImg;
  if (lower.includes("healthy") || lower.includes("salad") || lower.includes("bowl")) return healthyImg;
  if (lower.includes("dessert") || lower.includes("sweet") || lower.includes("bakery")) return dessertsImg;
  if (lower.includes("sea") || lower.includes("fish") || lower.includes("coastal")) return seafoodImg;
  return heroFeastImg;
}

export function getDishThumbnail(dishName = "", cuisine = "") {
  const name = String(dishName).toLowerCase();
  if (/dosa|idli|uttapam|sambar|vada|appam|pongal/.test(name)) return southIndianImg;
  if (/biryani|pulao|hyderabadi/.test(name)) return biryaniImg;
  if (/chaat|pani puri|sev|bhel|samosa|pakora|tikki|pav bhaji/.test(name)) return streetChaatImg;
  if (/noodle|fried rice|manchurian|hakka|momos|dim sum|chilli|tofu|wonton/.test(name)) return chineseImg;
  if (/prawn|fish|crab|squid|shrimp|calamari|seafood|malabar/.test(name)) return seafoodImg;
  if (/gulab|kulfi|halwa|brownie|cake|ice cream|kheer|jalebi|rasmalai|pastry|sweet/.test(name)) return dessertsImg;
  if (/salad|quinoa|avocado|bowl|smoothie|soup|sprouts|grilled|oats/.test(name)) return healthyImg;
  if (/paneer|naan|roti|dal|butter|tikka|masala|curry|kulcha|paratha|korma/.test(name)) return northIndianImg;
  return getCuisineImage(cuisine);
}
