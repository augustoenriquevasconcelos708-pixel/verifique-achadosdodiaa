import { currency } from "@/data/products";
import type { useProductModel } from "./product-model";

type Model = ReturnType<typeof useProductModel>;

/** Seletor na própria página para produtos cujas opções são modelos diferentes. */
export function ModelPicker({ model }: { model: Model }) {
  const { product, variation, selectColor } = model;
  const selected = product.variations[variation];
  return (
    <section className="px-4 pb-3 pt-1" data-testid="model-picker">
      <p className="text-[13px] font-bold">
        {product.mainOptionLabel ?? "Modelo"}:{" "}
        <span className="font-normal text-muted-foreground">{selected?.name}</span>
      </p>
      <div role="radiogroup" aria-label={product.mainOptionLabel ?? "Modelo"} className="mt-2 grid grid-cols-3 gap-2">
        {product.variations.map((option, index) => {
          const [size, code] = option.name.split(" · ");
          const active = index === variation;
          return (
            <button
              key={option.name}
              type="button"
              role="radio"
              aria-checked={active}
              data-testid={`model-option-${index}`}
              onClick={() => selectColor(index)}
              className={`flex min-w-0 flex-col items-center gap-1 rounded-lg border p-2 text-center ${active ? "border-2 border-brand bg-brand/5" : "border-border"}`}
            >
              <img src={option.image} alt="" loading="lazy" decoding="async" className="h-12 w-full rounded bg-background object-contain" />
              <span className={`text-[13px] font-bold leading-tight ${active ? "text-brand" : ""}`}>{size}</span>
              {code && <span className="text-[11px] leading-tight text-muted-foreground">{code}</span>}
              <span className="text-[12px] font-semibold leading-tight">{currency(option.price ?? product.price)}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
