import Image from "next/image";
import { withBasePath } from "@/data/site";

export default function DukePreview() {
  return (
    <span className="duke-preview">
      <Image
        src={withBasePath("/shots/duke-connected.png")}
        alt="Duke Memory in dark mode. The app corrected a simulated jump from step 13 back to step 4."
        width={369}
        height={820}
      />
      <Image
        src={withBasePath("/shots/duke-idle.png")}
        alt="Duke Memory in light mode. The phone is at step 5 of 15. The disconnected headset has a starting target of 1."
        width={369}
        height={820}
      />
    </span>
  );
}
