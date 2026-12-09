import Link from "next/link";
import { Plus } from "lucide-react";

interface ProductCardProps {
  id: string;
  name: string;
  description: string;
  price: number | null;
  soLuong?: number;
  imageUrl?: string | null;
}

export default function ProductCard({ id, name, description, price, soLuong, imageUrl }: ProductCardProps) {
  return (
    <Link href={`/product/${id}`} className="block group">
      <div
        style={{ backgroundColor: "var(--color-paper-2)" }}
        className="rounded-2xl overflow-hidden shadow-sm border hover:shadow-md transition-shadow cursor-pointer"
      >
        {/* Image placeholder or real image */}
        {imageUrl ? (
          <img
            src={`http://localhost:3001${imageUrl}`}
            alt={name}
            className="h-48 w-full object-cover photo-loom"
          />
        ) : (
          <div
            style={{ backgroundColor: "var(--color-paper-2)" }}
            className="h-40 w-full flex items-center justify-center"
          >
            <span className="text-ink-2 opacity-50 text-sm">No image</span>
          </div>
        )}

        {/* Info */}
        <div className="bg-paper-hi p-4">
          <p className="font-medium text-sm" style={{ color: "var(--color-ink-2)" }}>{name}</p>
          <p className="text-xs mt-1 line-clamp-1" style={{ color: "var(--color-ink-3)" }}>{description}</p>
          {soLuong !== undefined && (
            <span
              className="inline-block text-[10px] px-2 py-0.5 rounded-none mt-1.5"
              style={{ backgroundColor: soLuong > 0 ? "#e6f4ea" : "#fce8e6", color: soLuong > 0 ? "#137333" : "#c5221f" }}
            >
              {soLuong > 0 ? `Còn hàng (${soLuong})` : "Hết hàng"}
            </span>
          )}

          <div className="flex items-center justify-between mt-2">
            {price !== null ? (
              <p className="text-sm font-medium" style={{ color: "var(--color-ink-2)" }}>
                Từ {price.toLocaleString("vi-VN")} ₫
              </p>
            ) : <span />}
            <span
              style={{ backgroundColor: "var(--color-signal)", color: "var(--color-signal-ink)" }}
              className="w-8 h-8 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <Plus className="size-4" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}