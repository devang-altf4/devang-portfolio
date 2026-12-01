"use client";

import { useEffect, useState } from "react";
import { copy } from "@/content/site";

const format = new Intl.DateTimeFormat("en-GB", {
  timeZone: copy.location.timezone,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export default function MumbaiClock() {
  const [time, setTime] = useState("");

  useEffect(() => {
    let timer: number;
    const update = () => {
      window.clearTimeout(timer);
      const now = new Date();
      setTime(format.format(now));
      timer = window.setTimeout(update, 60_000 - (now.getTime() % 60_000));
    };
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return (
    <span className="local-time" aria-label={copy.location.timeLabel}>
      {copy.location.city} <time dateTime={time || undefined}>{time || "––:––"}</time>
    </span>
  );
}
