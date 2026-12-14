/** Opt in to the shared portfolio pointer handler without a client component. */
export default function Magnetic({
  children,
  strength = 12,
}: {
  children: React.ReactNode;
  strength?: number;
}) {
  return (
    <span className="magnetic" data-magnetic={strength}>
      {children}
    </span>
  );
}
