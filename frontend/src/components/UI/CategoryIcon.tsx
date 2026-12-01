import {
  Briefcase,
  Brush,
  Car,
  Hammer,
  Home,
  Package,
  Shield,
  ShoppingBag,
  Sprout,
  Truck,
  Utensils,
  Wrench,
  Zap,
} from "lucide-react";

export function CategoryIcon({ category, className = "w-5 h-5" }: { category: string; className?: string }) {
  switch (category) {
    case "construction":
      return <Hammer className={className} aria-hidden="true" />;
    case "electrician":
      return <Zap className={className} aria-hidden="true" />;
    case "plumber":
      return <Wrench className={className} aria-hidden="true" />;
    case "carpenter":
      return <Hammer className={className} aria-hidden="true" />;
    case "domestic_help":
      return <Home className={className} aria-hidden="true" />;
    case "delivery":
      return <Truck className={className} aria-hidden="true" />;
    case "warehouse":
      return <Package className={className} aria-hidden="true" />;
    case "driver":
      return <Car className={className} aria-hidden="true" />;
    case "security_guard":
      return <Shield className={className} aria-hidden="true" />;
    case "shop_assistant":
      return <ShoppingBag className={className} aria-hidden="true" />;
    case "agriculture":
      return <Sprout className={className} aria-hidden="true" />;
    case "painter":
      return <Brush className={className} aria-hidden="true" />;
    case "cook":
      return <Utensils className={className} aria-hidden="true" />;
    default:
      return <Briefcase className={className} aria-hidden="true" />;
  }
}
