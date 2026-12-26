import React from "react";

const FormField = ({
  labelName,
  placeholder,
  inputType = "text",
  isTextArea = false,
  value,
  handleChange,
  required = true,
  step,
  min,
}) => {
  return (
    <label className="flex-1 w-full flex flex-col">
      {labelName && (
        <span className="font-medium text-[13px] leading-[20px] text-[#91a096] mb-2">
          {labelName}
        </span>
      )}
      {isTextArea ? (
        <textarea
          required={required}
          value={value}
          onChange={handleChange}
          rows={7}
          placeholder={placeholder}
          className="py-3.5 px-4 outline-none border border-[rgba(226,239,226,0.1)] bg-[#0c1511]/80 text-[#f3f5ef] text-[14px] placeholder:text-[#64746a] rounded-[12px] sm:min-w-[280px] focus:border-[#b7f36b]/60 transition"
        />
      ) : (
        <input
          required={required}
          value={value}
          onChange={handleChange}
          type={inputType}
          step={step}
          min={min}
          placeholder={placeholder}
          className="py-3.5 px-4 outline-none border border-[rgba(226,239,226,0.1)] bg-[#0c1511]/80 text-[#f3f5ef] text-[14px] placeholder:text-[#64746a] rounded-[12px] sm:min-w-[260px] focus:border-[#b7f36b]/60 transition"
        />
      )}
    </label>
  );
};

export default FormField;
