import React from "react";

const CountBox = ({ title, value }) => {
  return (
    <div className="flex flex-col items-center w-[155px] rounded-[16px] overflow-hidden border border-[rgba(226,239,226,0.09)] bg-[#121e18]">
      <h4
        className="font-display font-bold text-[21px] text-[#f3f5ef] px-3 py-3.5 w-full text-center truncate"
        title={String(value)}
      >
        {value}
      </h4>
      <p
        className="font-medium text-[12px] text-[#91a096] bg-[#17241d] px-3 py-2 w-full text-center truncate border-t border-[rgba(226,239,226,0.06)]"
        title={title}
      >
        {title}
      </p>
    </div>
  );
};

export default CountBox;
