import Image from "next/image";
import { duke } from "@/data/duke";
import { withBasePath } from "@/data/site";

export default function DukePreview({ gallery = false }: { gallery?: boolean }) {
  return (
    <span className={gallery ? "duke-preview duke-preview--gallery" : "duke-preview"}>
      {(gallery ? duke.screens : duke.screens.slice(0, 2)).map(({ src, alt }) => {
        const path = withBasePath(src);
        const shot = <Image key={src} src={path} alt={alt} width={369} height={820} />;
        return gallery ? (
          <a key={src} href={path} aria-label={`Open full screenshot. ${alt}`}>
            {shot}
          </a>
        ) : shot;
      })}
    </span>
  );
}
