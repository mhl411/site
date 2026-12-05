import { forwardRef, useEffect, useId, useRef, useState } from "react";

// Text field with a floating label.
//
//   <Input label="Email" type="email" value={v} onChange={e => setV(e.target.value)} error={err} hint="We never share it." />
//
// - label floats up when the field has focus or a value (transform only)
// - prefix / suffix: elements inside the field (icons, units, buttons)
// - error: red ring, message under the field, and a 6 px shake each time a new error appears
// - hint: quiet helper text under the field
// - size: md (52 px) | lg (60 px, display font for amounts)
// Everything else is passed to the <input>, so it works controlled or uncontrolled.
const Input = forwardRef(function Input(
  { label, prefix, suffix, error, hint, size = "md", className = "", inputClassName = "", id: idProp, value, defaultValue, onFocus, onBlur, onChange, ...rest },
  ref,
) {
  const auto = useId();
  const id = idProp || `in-${auto.replace(/[^a-zA-Z0-9]/g, "")}`;
  const [focus, setFocus] = useState(false);
  const [filledLocal, setFilledLocal] = useState(!!defaultValue);
  const filled = value != null ? String(value).length > 0 : filledLocal;
  const floated = focus || filled || !!rest.placeholder;

  // Shake once per new error message.
  const box = useRef(null), lastError = useRef(null);
  useEffect(() => {
    if (error && error !== lastError.current && box.current) {
      box.current.animate(
        [{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(-4px)" }, { transform: "translateX(0)" }],
        { duration: 360, easing: "cubic-bezier(.65,0,.35,1)" },
      );
    }
    lastError.current = error || null;
  }, [error]);

  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  const h = size === "lg" ? "h-[60px]" : "h-[52px]";

  return (
    <div className={className}>
      <div ref={box}
        className={`group relative flex items-center gap-2 rounded-field border bg-bg-2/70 px-3.5 shadow-hairline transition-[border-color,box-shadow] duration-hover ease-out
          ${h}
          ${error ? "border-danger/60 shadow-[0_0_0_3px_rgb(var(--danger)/.15)]"
            : focus ? "border-brand/60 shadow-[inset_0_1px_0_rgb(255_255_255/.06),0_0_0_3px_rgb(var(--brand)/.14)]"
            : "border-line hover:border-line-strong"}`}>
        {prefix && <span className="flex shrink-0 items-center text-fg-3 [&>svg]:h-5 [&>svg]:w-5">{prefix}</span>}
        <div className="relative h-full min-w-0 flex-1">
          {label && (
            <label htmlFor={id}
              className={`pointer-events-none absolute left-0 top-1/2 origin-left truncate text-[0.9375rem] transition-transform duration-hover ease-out
                ${error ? "text-danger" : focus ? "text-brand" : "text-fg-3"}`}
              style={{ transform: floated ? "translateY(-118%) scale(.78)" : "translateY(-50%)", maxWidth: floated ? "128%" : "100%" }}>
              {label}
            </label>
          )}
          <input
            ref={ref}
            id={id}
            value={value}
            defaultValue={defaultValue}
            aria-invalid={!!error || undefined}
            aria-describedby={describedBy}
            onFocus={e => { setFocus(true); onFocus?.(e); }}
            onBlur={e => { setFocus(false); onBlur?.(e); }}
            onChange={e => { setFilledLocal(e.target.value.length > 0); onChange?.(e); }}
            className={`num h-full w-full bg-transparent text-fg-1 outline-none placeholder:text-fg-3/70 focus-visible:shadow-none
              ${label ? "pt-4" : ""} ${size === "lg" ? "font-display text-[1.5rem] font-bold" : "text-[0.9375rem]"} ${inputClassName}`}
            {...rest}
          />
        </div>
        {suffix && <span className="flex shrink-0 items-center text-fg-3">{suffix}</span>}
      </div>
      {error ? (
        <p id={`${id}-err`} role="alert" className="mt-1.5 text-small text-danger">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-small text-fg-3">{hint}</p>
      ) : null}
    </div>
  );
});

export default Input;
