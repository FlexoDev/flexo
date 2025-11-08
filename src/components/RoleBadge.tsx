interface RoleBadgeProps {
  role: string;
  className?: string;
}

export default function RoleBadge({ role, className = "" }: RoleBadgeProps) {
  if (role === "NORMAL") {
    return null;
  }

  const getRoleDisplay = (role: string) => {
    switch (role) {
      case "OWNER":
        return { text: "Owner", color: "bg-purple-600 text-white" };
      case "ADMIN":
        return { text: "Admin", color: "bg-red-600 text-white" };
      case "SENIOR_DEVELOPER":
        return { text: "Senior Developer", color: "bg-indigo-600 text-white" };
      case "DEVELOPER":
        return { text: "Developer", color: "bg-cyan-500 text-white" };
      case "CERTIFIED_ARTIST":
        return { text: "Certified Artist", color: "bg-blue-600 text-white" };
      case "ARTIST":
        return { text: "Artist", color: "bg-green-600 text-white" };
      case "PLUS":
        return { text: "Plus", color: "bg-yellow-600 text-white" };
      default:
        return null;
    }
  };

  const roleInfo = getRoleDisplay(role);
  if (!roleInfo) return null;

  return (
    <span
      className={`inline-flex items-center justify-center px-2 py-0.5 rounded text-xs font-semibold ${roleInfo.color} ${className}`}
    >
      {roleInfo.text}
    </span>
  );
}
