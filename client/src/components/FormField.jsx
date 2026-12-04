import { useState } from "react";

// Reusable labelled input with an error line and (for passwords) a Show/Hide button.
export default function FormField({ id, label, type = "text", value, onChange, onBlur, error, placeholder, autoComplete, inputMode, prefix }) {
  const [show, setShow] = useState(false);
  const isPass = type === "password";
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input-wrap">
        {prefix && <span className="prefix">{prefix}</span>}
        <input
          id={id}
          name={id}
          type={isPass && show ? "text" : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={autoComplete}
          inputMode={inputMode}
          className={error ? "invalid" : ""}
          aria-invalid={!!error}
        />
        {isPass && (
          <button type="button" className="toggle-pass" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}>
            {show ? "Hide" : "Show"}
          </button>
        )}
      </div>
      {error && <p className="error-text">{error}</p>}
    </div>
  );
}
