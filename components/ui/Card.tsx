import { cn } from "@/lib/utils";

export function Card({
  className,
  children,
  as: Tag = "div",
}: {
  className?: string;
  children: React.ReactNode;
  as?: "div" | "section" | "article" | "li";
}) {
  return <Tag className={cn("border border-rsc-line bg-rsc-surface", className)}>{children}</Tag>;
}

export function CardHeader({
  title,
  action,
  className,
}: {
  title: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 border-b border-rsc-line px-5 py-4",
        className,
      )}
    >
      <h2 className="text-xl">{title}</h2>
      {action}
    </div>
  );
}
