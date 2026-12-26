import React from "react";

const CustomButton = ({ btnType = "button", title, handleClick, styles = "", disabled = false }) => {
  return (
    <button
      type={btnType}
      disabled={disabled}
      className={`font-semibold text-[14.5px] leading-[22px] text-[#0c1511] min-h-[48px] px-5 rounded-full transition ${
        disabled ? "opacity-50 cursor-not-allowed" : "hover:opacity-92"
      } ${styles}`}
      onClick={handleClick}
    >
      {title}
    </button>
  );
};

export default CustomButton;
