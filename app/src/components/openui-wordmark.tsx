import Image from "next/image";
type OpenUIWordmarkProps = { mode: "light" | "dark" };

// "OpenUI" wordmark on its own, no mascot. Used in the expanded sidebar.
export function OpenUIWordmark({ mode }: OpenUIWordmarkProps) {
  return (
    <div className="openui-agent-sidebar-header__agent-name">
      <Image unoptimized width={364} height={165}
        src={mode === "dark" ? "/openui-wordmark-dark.svg" : "/openui-wordmark.svg"}
        alt="OpenUI"
      />
    </div>
  );
}
