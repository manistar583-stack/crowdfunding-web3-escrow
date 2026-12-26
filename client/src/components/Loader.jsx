import React from "react";
import { loader } from "../assets";

const Loader = ({ message = "Transaction is in progress\nPlease wait..." }) => {
  return (
    <div className="fixed inset-0 z-50 h-screen bg-[rgba(0,0,0,0.75)] flex items-center justify-center flex-col px-4">
      <img src={loader} alt="loader" className="w-[100px] h-[100px] object-contain" />
      <p className="mt-[20px] font-epilogue font-bold text-[20px] text-white text-center whitespace-pre-line">
        {message}
      </p>
    </div>
  );
};

export default Loader;
