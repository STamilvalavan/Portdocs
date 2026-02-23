import React, { useState, useEffect } from "react";
import Loader from "react-js-loader"; // keep your existing loader

const Loading = ({ loading = true, onFinish }) => {
  const [percentage, setPercentage] = useState(0);

  // Smoothly increase percentage up to 90%
  useEffect(() => {
    if (!loading) return;

    let percent = 0;
    const interval = setInterval(() => {
      percent += 20; // adjust speed
      if (percent > 90) percent = 90;
      setPercentage(percent);
    }, 100);

    return () => clearInterval(interval);
  }, [loading]);

  // When loading becomes false externally, jump to 100%
  useEffect(() => {
    if (!loading) {
      setPercentage(100);
      const timer = setTimeout(() => {
        if (onFinish) onFinish();
      }, 200); // delay before hiding
      return () => clearTimeout(timer);
    }
  }, [loading, onFinish]);

  if (!loading) return null;

  return (
    <div className="loading-popup">
      <div className="loading-popup-content">
        <Loader type="box-up" bgColor={"#000b58"} color={"#000b58"} size={100} />
        <p>{percentage}% Loading...</p>
      </div>
    </div>
  );
};

export default Loading;
