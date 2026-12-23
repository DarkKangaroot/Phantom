import { Navigate } from "react-router-dom";

type Props = {
    user: any;
    allowedRoles: string[];
    children: React.ReactNode;
};

export default function ProtectedRoute({
    user,
    allowedRoles,
    children,
}: Props) {
    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (!allowedRoles.includes(user.role)) {
        return <Navigate to="/unauthorized" replace />;
    }

    return <>{children}</>;
}