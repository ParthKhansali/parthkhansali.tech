import type { ComponentPropsWithRef } from "react";
import Link from "next/link";
import { BASE_PATH, withBasePath } from "@/data/site";

type Props = ComponentPropsWithRef<"a"> & { href: string };

export default function PortfolioLink({ href, ...props }: Props) {
  // Next strips the slash before a home fragment on subpath exports. Pages
  // then redirects to the directory, reloading the page and losing UI state.
  if (BASE_PATH && href.startsWith("/#")) {
    return <a href={withBasePath(href)} {...props} />;
  }
  return <Link href={href} {...props} />;
}
