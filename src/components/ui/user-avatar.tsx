import Image from "next/image";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

interface UserAvatarProps {
  src?: string | null;
  name: string;
  /** Pixel size for both width and height. Defaults to 32. */
  size?: number;
  className?: string;
}

/**
 * Shows a next/Image when src is provided, otherwise falls back to initials.
 * Drop-in wherever you have an avatar_url from the DB.
 */
export function UserAvatar({ src, name, size = 32, className }: UserAvatarProps) {
  const initials = getInitials(name || "?");

  return (
    <Avatar
      className={className}
      style={{ width: size, height: size, minWidth: size }}
    >
      {src ? (
        <Image
          src={src}
          alt={name}
          width={size}
          height={size}
          className="rounded-full object-cover"
          unoptimized={false}
        />
      ) : (
        <AvatarFallback
          className="bg-secondary text-foreground text-xs font-semibold"
          style={{ fontSize: Math.max(10, Math.round(size * 0.35)) }}
        >
          {initials}
        </AvatarFallback>
      )}
    </Avatar>
  );
}
