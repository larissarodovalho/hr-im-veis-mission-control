import * as React from "react";
import { Input } from "@/components/ui/input";
import { formatarNumeroBr, parseNumeroBr } from "@/lib/numeroBr";

interface DecimalInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> {
  /** Texto no padrão brasileiro, como digitado ("1.718,30"). */
  value: string;
  onChange: (value: string) => void;
}

/** Campo numérico no padrão brasileiro: aceita ponto de milhar e vírgula decimal e formata ao sair do campo. */
export const DecimalInput = React.forwardRef<HTMLInputElement, DecimalInputProps>(
  ({ value, onChange, onBlur, ...props }, ref) => (
    <Input
      {...props}
      ref={ref}
      type="text"
      inputMode="decimal"
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ""))}
      onBlur={(e) => {
        const n = parseNumeroBr(value);
        if (n !== null) onChange(formatarNumeroBr(n));
        onBlur?.(e);
      }}
    />
  ),
);
DecimalInput.displayName = "DecimalInput";
